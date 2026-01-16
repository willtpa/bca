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

    /** [BEGIN-1] can be ignored for auberun for now. More like improvement plan. */
    const {
      address,
      reference,
      merchantName,
      baseAmount,
      transactionType,
    } = subject;
    const logPrefix = `ScoreSrvc.scoreTransaction.walletAddress:${address}.reference:${reference}`;
    const existingWallet = await this.#walletRepository.getWallet(address);   // you can think of this later as improvement plan if needed. e.g. existing wallet if last scan a week ago, skip, etc.
    /** [END-1] */
    
    let formattedScreeningRes;
    if (
      existingWallet &&
      existingWallet.whitelisted &&
      existingWallet.screenings
    ) {
      /** [BEGIN-2] improvement plan, can be ignored for auberun for beginning */
      this.logger.info(
        `Resuse the cached screening result for wallet: ${address}`
      );
      const cachedScreening = existingWallet.screenings[0].value;
      formattedScreeningRes = this.#Elliptic.convertRawScreeningToScxData(
        cachedScreening
      );
      /** [END-2] */
    } else {
      /** [BEGIN-3] TODO: MUST implement in auberun */
      this.#logger.info(`${logPrefix}.performAddressScreening`);
      formattedScreeningRes = await this.#Elliptic.performAddressScreening({
        address,
        merchantName,
      });
      /** [END-3] */
    }

    let scoringStatistics: scxStats | scxStatsV2 | ScxStatsV3 | null = null;
    let scoringStatus = ScoringStatus.NO_SCORE;  // TODO: probably it is good to clarify again with Compliance (for new stack) definition of NO_SCORE. We might not need it.
    let scoringType = ScoringType.NONE;          // TODO: scoring type is always wallet currently. Not sure what other value is needed here.
    let scoring = 0;
    let badTransactionReason;
    const proximityRiskScoring = this.#Elliptic.getDefaultProximityRiskScoring();

    if (!formattedScreeningRes) {
      this.logger.warn(`${logPrefix}.address_screening_incomplete`);

      this.#SlackOps.warn(
        `Incomplete scoring for transaction of merchant: ${merchantName}\n\reference: \`${reference}\`\nwallet address: \`${address}\`\n`
      ); // TODO: remove this

      scoringStatistics = {
        criticalRiskPercentage: 0,        // TODO: remove. No need for auberun. Old rules response
        criticalRiskBaseAmount: 0,        // TODO: remove. No need for auberun. Old rules response
        criticalRiskScore: 0,        // TODO: remove. No need for auberun. Old rules response
        criticalHighRiskPercentage: 0,        // TODO: remove. No need for auberun. Old rules response
        criticalHighRiskBaseAmount: 0,        // TODO: remove. No need for auberun. Old rules response
        criticalHighRiskScore: 0,        // TODO: remove. No need for auberun. Old rules response
        top: {        // TODO: remove. No need for auberun. Old rules response
          type: '',        // TODO: remove. No need for auberun. Old rules response
          name: '',        // TODO: remove. No need for auberun. Old rules response
          percentage: 0,        // TODO: remove. No need for auberun. Old rules response
          baseAmount: 0,        // TODO: remove. No need for auberun. Old rules response
          riskScore: 0,        // TODO: remove. No need for auberun. Old rules response
        },
        proximityRisk: this.#Elliptic.getDefaultProximityRisk(),          // TODO: MUST implement in auberun
        topProximityRisk: this.#Elliptic.getDefaultTopProximityRisk(),    // TODO: MUST implement in auberun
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
      /** [BEGIN-4] validation plan, implement in the beginning if needed for auberun */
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
      /** [END-4] */
      

      // TODO: the only thing important here in this function `assessTrxRiskBasedWalletScreening` is proximityRisk, topProximityRisk
      scoringStatistics = this.#Elliptic.assessTrxRiskBasedWalletScreening(
        formattedScreeningRes,
        baseAmount,
        transactionType
      );

      const { top, topProximityRisk } = scoringStatistics as ScxStatsV3;
       /** [BEGIN-5] I think can remove this. It is old rules. No need for auberun */
      scoringStatus = this.#Elliptic.amlPolicy(top)
        ? ScoringStatus.BAD
        : ScoringStatus.GOOD;
      scoring = Math.round(top.riskScore);
      if (scoringStatus === ScoringStatus.BAD) {
        badTransactionReason = top.type;
      }
       /** [END-5] */

       /** [BEGIN-6] TODO: you need this. THis is new rules */
      const riskHit = this.#Elliptic.getRiskExceedingThreshold(
        topProximityRisk,
        baseAmount
      );

      proximityRiskScoring.type = ScoringType.WALLET; // I still put here because it is required in old crypto api, not sure if it is needed in auberun as it is only one type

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
       /** [END-6] */
    }

    return {
      scoreDetails: {
        elliptic: {
          scoringData: formattedScreeningRes,    // it contains raw elliptic payload
          scoringStatistics,                      // the only thing important here is proximityRisk, topProximityRisk
          scoringStatus,                          // I think redundant because already in proximityRiskScoring.status
          scoringType: ScoringType.WALLET,        // probably unnecessary value for auberun
          scoring,                                // I think redundatn because already in proximityRiskScoring.score
          version: 'v2',                          // unnecessary value?
          badTransactionReason,                   // I think redundant because same as proximityRiskScoring.badTransactionReason
          proximityRiskScoring,                   // you need this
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
