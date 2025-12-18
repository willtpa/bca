import * as _ from 'lodash';

import { BaseService } from '../../services/base';
import { Models } from '../../db/models';
import { Logger } from 'pino';
import { Sequelize } from 'sequelize';
import { Config } from '../../config';
import { EllipticProviderV2 } from '../utils/elliptic';
import {
  payoutScreeningRequest,
  ScreeeningResponse,
  ScoringStatus,
  ScoringType,
  addressScreeningRequest,
  paymentScreeningRequest,
  TransactionType,
  scxStats,
  scxStatsV2,
  ScxStatsV3,
} from '../../types/services/score';
import { SlackNotifier } from '../../utils/slack';
import WalletRepository from '../../db/repos/wallet-repo';

interface screeningProviders {
  elliptic: EllipticProviderV2;
}

interface clusterEntity {
  name: string;
  category: string;
}
export interface AddressScoringResultWithEntity {
  analysed_by: object;
  id: string;
  cluster_entities: clusterEntity[];
}

/**
 * ScoreSrvc is meant to operate as the main handler for scoring based on screening results from providers
 * Clarifications of verbs:
 *    - screening: sending of trx and address data to provider and receiving results from provider
 *    - scoring: determining the future treatment of trx/address based on screening results
 *
 * Separation of concerns:
 * Providers will provide screening results in scoring framework which emulates ScoreSrvc from triplea-api -> handles conversion of elliptic screening payload into scx_risk, scx_data, scx, or any other scx_* params
 * ScoreSrvc act as the scorer which processes screening results from providers -> business/compliance logic should be consolidated here
 *
 * Future considerations:
 * 1. Move assignment of scx (score in number) to ScoreSrvc. This is currently done within elliptic provider lib to adapt to existing scoring mechanism in triplea-api.
 */
export class ScoreV2Service extends BaseService {
  #Elliptic: EllipticProviderV2;
  #SlackDev: SlackNotifier;
  #SlackOps: SlackNotifier;

  #logger: Logger;

  #walletRepository: WalletRepository;

  constructor(
    models: Models,
    logger: Logger,
    db: Sequelize,
    config: Config,
    slack: { devAlert: SlackNotifier; opsAlert: SlackNotifier },
    providers: screeningProviders,
    walletRepository: WalletRepository
  ) {
    super(models, logger, db, config);

    this.#logger = logger;
    this.#Elliptic = providers.elliptic;

    // slack channels
    this.#SlackDev = slack.devAlert;
    this.#SlackOps = slack.opsAlert;

    // initialise screening providers
    this.#Elliptic = providers.elliptic;

    this.#walletRepository = walletRepository;
  }

  scorePayment = async (
    subject: paymentScreeningRequest
  ): Promise<ScreeeningResponse> => {
    const {
      paymentBaseAmount: baseAmount,
      merchantName,
      sendingWalletAddress: address,
      paymentReferenceNumber: reference,
    } = subject;

    return await this.scoreTransaction({
      address,
      reference,
      merchantName,
      baseAmount,
      transactionType: TransactionType.PAYMENT,
    });
  };

  /**
   * Scores payout in Full
   *    1. wallet screening
   *    2. Assessed transaction screening based on the wallet screening and the payout base amount
   * @param subject in {@link payoutScreeningRequest} interface
   */
  scorePayout = async (
    subject: payoutScreeningRequest
  ): Promise<ScreeeningResponse> => {
    const {
      receivingWalletAddress: address,
      payoutReferenceNumber: reference,
      merchantName,
      payoutBaseAmount: baseAmount,
    } = subject;

    return await this.scoreTransaction({
      address,
      reference,
      merchantName,
      baseAmount,
      transactionType: TransactionType.PAYOUT,
    });
  };

  // TODO: explain!
  scoreTransaction = async (
    subject: addressScreeningRequest
  ): Promise<ScreeeningResponse> => {
    const {
      address,
      reference,
      merchantName,
      baseAmount,
      transactionType,
    } = subject;
    const logPrefix = `ScoreSrvc.scoreTransaction.walletAddress:${address}.reference:${reference}`;
    const existingWallet = await this.#walletRepository.getWallet(address);

    let formattedScreeningRes;
    if (
      existingWallet &&
      existingWallet.whitelisted &&
      existingWallet.screenings
    ) {
      this.logger.info(
        `Resuse the cached screening result for wallet: ${address}`
      );
      const cachedScreening = existingWallet.screenings[0].value;
      formattedScreeningRes = this.#Elliptic.convertRawScreeningToScxData(
        cachedScreening
      );
    } else {
      this.#logger.info(`${logPrefix}.performAddressScreening`);
      formattedScreeningRes = await this.#Elliptic.performAddressScreening({
        address,
        merchantName,
      });
    }

    let scoringStatistics: scxStats | scxStatsV2 | ScxStatsV3 | null = null;
    let scoringStatus = ScoringStatus.NO_SCORE;
    let scoringType = ScoringType.NONE;
    let scoring = 0;
    let badTransactionReason;
    const proximityRiskScoring = this.#Elliptic.getDefaultProximityRiskScoring();

    if (!formattedScreeningRes) {
      this.logger.warn(`${logPrefix}.address_screening_incomplete`);

      this.#SlackOps.warn(
        `Incomplete scoring for transaction of merchant: ${merchantName}\n\reference: \`${reference}\`\nwallet address: \`${address}\`\n`
      );

      scoringStatistics = {
        criticalRiskPercentage: 0,
        criticalRiskBaseAmount: 0,
        criticalRiskScore: 0,
        criticalHighRiskPercentage: 0,
        criticalHighRiskBaseAmount: 0,
        criticalHighRiskScore: 0,
        top: {
          type: '',
          name: '',
          percentage: 0,
          baseAmount: 0,
          riskScore: 0,
        },
        proximityRisk: this.#Elliptic.getDefaultProximityRisk(),
        topProximityRisk: this.#Elliptic.getDefaultTopProximityRisk(),
      };

      return {
        scoreDetails: {
          elliptic: {
            scoringData: null,
            scoringStatistics,
            scoringStatus,
            scoringType,
            scoring: 0,
            version: 'v2',
            proximityRiskScoring,
          },
        },
      };
    } else {
      const scoringOfAuthorizedAddr = this.isScoringOfAuthorizedAddress(
        formattedScreeningRes.scoringResult as AddressScoringResultWithEntity
      );
      // Not existing wallet or existing wallet without screenings, and the scoring is of a known address
      if (
        (!existingWallet || !existingWallet.screenings) &&
        scoringOfAuthorizedAddr
      ) {
        this.logger.info(`${logPrefix}.cacheScreeningResult`);
        await this.cacheScreeningResult(
          address,
          formattedScreeningRes.scoringResult.cluster_entities[0].name,
          formattedScreeningRes.scoringResult
        );
      }

      scoringStatistics = this.#Elliptic.assessTrxRiskBasedWalletScreening(
        formattedScreeningRes,
        baseAmount,
        transactionType
      );

      const { top, topProximityRisk } = scoringStatistics as ScxStatsV3;
      scoringStatus = this.#Elliptic.amlPolicy(top)
        ? ScoringStatus.BAD
        : ScoringStatus.GOOD;
      scoring = Math.round(top.riskScore);
      if (scoringStatus === ScoringStatus.BAD) {
        badTransactionReason = top.type;
      }

      const riskHit = this.#Elliptic.getRiskExceedingThreshold(
        topProximityRisk,
        baseAmount
      );

      proximityRiskScoring.type = ScoringType.WALLET;

      if (riskHit) {
        proximityRiskScoring.status = ScoringStatus.BAD;
        proximityRiskScoring.score = Math.round(riskHit.score);
        proximityRiskScoring.badTransactionReason = riskHit.type;
        proximityRiskScoring.categories = riskHit.categories;
        proximityRiskScoring.hop0 = riskHit.hop0;
        proximityRiskScoring.hop1 = riskHit.hop1;
        proximityRiskScoring.hop2 = riskHit.hop2;
      } else {
        proximityRiskScoring.status = ScoringStatus.GOOD;
      }
    }

    return {
      scoreDetails: {
        elliptic: {
          scoringData: formattedScreeningRes,
          scoringStatistics,
          scoringStatus,
          scoringType: ScoringType.WALLET,
          scoring,
          version: 'v2',
          badTransactionReason,
          proximityRiskScoring,
        },
      },
    };
  };

  /**
   * @param address
   * @param entityName
   * @param screeningResult
   */
  async cacheScreeningResult(
    address: string,
    entityName: string,
    screeningResult: object
  ) {
    try {
      const newWallet = await this.#walletRepository.saveWallet(
        address,
        entityName,
        true
      );
      await this.#walletRepository.saveScreening(
        newWallet?.id,
        screeningResult
      );
    } catch (error) {
      this.#logger.error(
        `Failed to cache screening result for address: ${address}, error: ${error}`
      );
      return;
    }
  }

  /**
   * Whether the scoring is of an authorized address
   * @param result The raw screening result from elliptic
   * @returns
   */
  isScoringOfAuthorizedAddress(
    result: AddressScoringResultWithEntity
  ): boolean {
    const category = result.cluster_entities[0].category;
    const name = result.cluster_entities[0].name;
    if (
      ![
        'Exchange',
        'Crypto-Exchange',
        'Financial Services',
        'Software Wallet',
        'Payment Services Provider',
      ].includes(category)
    ) {
      return false;
    }
    return this.config.reliable_financial_orgs.includes(name);
  }
}
