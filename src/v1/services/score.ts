import * as _ from 'lodash';

import { BaseService } from '../../services/base';
import { Models } from '../../db/models';
import { Logger } from 'pino';
import { Sequelize } from 'sequelize';
import { Config } from '../../config';
import { EllipticProviderV1 } from '../utils/elliptic';
import {
  payoutScreeningRequest,
  scoreSrvcPerformFullScreening,
  ScoringStatus,
  ScoringType,
  addressScreeningRequest,
  paymentScreeningRequest,
  TransactionType,
} from '../../types/services/score';
import { SlackNotifier } from '../../utils/slack';

interface screeningProviders {
  elliptic: EllipticProviderV1;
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
export class ScoreV1Service extends BaseService {
  #Elliptic: EllipticProviderV1;
  #SlackDev: SlackNotifier;
  #SlackOps: SlackNotifier;

  #logger: Logger;

  constructor(
    models: Models,
    logger: Logger,
    db: Sequelize,
    config: Config,
    slack: { devAlert: SlackNotifier; opsAlert: SlackNotifier },
    providers: screeningProviders
  ) {
    super(models, logger, db, config);
    this.#logger = logger;
    this.#Elliptic = providers.elliptic;

    // slack channels
    this.#SlackDev = slack.devAlert;
    this.#SlackOps = slack.opsAlert;

    // initialise screening providers
    this.#Elliptic = providers.elliptic;
  }

  scorePayment = async (
    subject: paymentScreeningRequest
  ): Promise<scoreSrvcPerformFullScreening> => {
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
  ): Promise<scoreSrvcPerformFullScreening> => {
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

  scoreTransaction = async (
    subject: addressScreeningRequest
  ): Promise<scoreSrvcPerformFullScreening> => {
    const {
      address,
      reference,
      merchantName,
      baseAmount,
      transactionType,
    } = subject;
    const logPrefix = `ScoreSrvc.scoreTransaction.walletAddress:${address}.reference:${reference}`;

    const addressScreening = await this.#Elliptic.performAddressScreening({
      address,
      merchantName,
    });
    let scoringStatistics = null;
    let scoringStatus = ScoringStatus.NO_SCORE;
    let scoringType = ScoringType.NONE;
    let badTransactionReason;

    if (!addressScreening) {
      this.logger.warn(`${logPrefix}.address_screening_incomplete`);

      this.#SlackOps.warn(
        `Incomplete scoring for transaction of merchant: ${merchantName}\n\reference: \`${reference}\`\nwallet address: \`${address}\`\n`
      );

      scoringStatistics = {
        nonTolerantRiskPercentage: 0,
        nonTolerantRiskBaseAmount: 0,
        criticalRiskPercentage: 0,
        criticalRiskBaseAmount: 0,
        highRiskPercentage: 0,
        highRiskBaseAmount: 0,
        mixerPercentage: 0,
        mixerBaseAmount: 0,
        top: {
          type: '',
          name: '',
          percentage: 0,
          baseAmount: 0,
        },
      };

      return {
        scoreDetails: {
          elliptic: {
            scoringData: null,
            scoringStatistics,
            scoringStatus,
            scoringType,
            scoring: 0,
            version: 'v1',
          },
        },
      };
    } else {
      scoringStatistics = this.#Elliptic.assessTrxRiskBasedWalletScreening(
        addressScreening,
        baseAmount,
        transactionType
      );

      const { top } = scoringStatistics;
      scoringStatus = this.#Elliptic.amlPolicy(top)
        ? ScoringStatus.BAD
        : ScoringStatus.GOOD;

      if (scoringStatus === ScoringStatus.BAD) {
        badTransactionReason = top.type;
      }
    }

    return {
      scoreDetails: {
        elliptic: {
          scoringData: addressScreening,
          scoringStatistics,
          scoringStatus,
          scoringType: ScoringType.WALLET,
          scoring: Math.round(addressScreening.scoringResult.risk_score),
          version: 'v1',
          badTransactionReason,
        },
      },
    };
  };
}
