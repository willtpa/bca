import Big from 'big.js';
import * as _ from 'lodash';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import crypto from 'crypto';

import { Config } from '../../../config';
import { Logger } from 'pino';
import {
  ELLIPTIC_PROVIDER_ERROR,
  EllipticProviderError,
  ellipticScreenPayloadBaseSubject,
  ellipticScreenPayloadTrxSubject,
  ellipticScreenPayloadWalletSubject,
  ellipticScreenTrxPayload,
  ellipticScreenWalletPayload,
  ELLIPTIC_SCREEN_TRX_DIRECTION,
  ellipticScreenTrxResPayload,
  ellipticContribution,
  ellipticEvaluationDetail,
} from '../../../utils/elliptic/interface';
import {
  ELLIPTIC_ENTITY_CATEGORIES,
  ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
  ELLIPTIC_SCREEN_TRX_ENDPOINT,
  ELLIPTIC_SUBJECT,
  ELLIPTIC_CONFIGURED_RULE_NAMES,
  ELLIPTIC_REGEX,
} from '../../../utils/elliptic/constants';
import { dummyEllipticAxiosInstance } from '../../../utils/elliptic/dummy-request';
import {
  ScoringProviders,
  scxParams,
  scxRisk,
  scxStats,
  scxStatsTop,
  TrxScreeningDirection,
  addressScoringParams,
} from '../../../types/services/score';
import { SUPPORTED_ASSETS } from '../../../utils/asset';
import { SlackNotifier } from '../../../utils/slack';
import { retryPromiseFunctionByInterval } from '../../../utils/promises/retry-promises';

export {
  ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
  ELLIPTIC_SCREEN_TRX_ENDPOINT,
  ellipticScreenPayloadBaseSubject,
  ellipticScreenPayloadWalletSubject,
  ellipticScreenWalletPayload,
};

interface GetSignatureArgs {
  timeInMs: number;
  method: string;
  path: string;
  payload: Record<string, any>;
}

export class EllipticProviderV1 {
  #logger: Logger;
  #SlackDev: SlackNotifier;
  #SlackOps: SlackNotifier;
  readonly #EllipticKey: string;
  readonly #EllipticSecret: string;
  #EllipticInstance: AxiosInstance;

  #RetryIntervals = [30, 60, 300, 600, 600];

  constructor(
    config: Config,
    logger: Logger,
    slack: { devAlert: SlackNotifier; opsAlert: SlackNotifier }
  ) {
    this.#logger = logger;
    this.#EllipticKey = config.elliptic.key;
    this.#EllipticSecret = config.elliptic.secret;
    this.#SlackDev = slack.devAlert;
    this.#SlackOps = slack.opsAlert;

    // To enable mocking Elliptic response for unit testing
    const isTest = process.env.NODE_ENV === 'test';
    const axiosInstance = isTest
      ? dummyEllipticAxiosInstance
      : axios.create({
          baseURL: config.elliptic.baseUrl,
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'x-access-key': this.#EllipticKey,
          },
          timeout: 40000,
        });

    // interceptor to generate signature and append request headers
    axiosInstance.interceptors.request.use(
      (requestConfig: AxiosRequestConfig) => {
        const timeInMs = this.getTime();
        const signature = this.getSignature({
          payload: requestConfig.data,
          method: requestConfig.method || 'post',
          path: requestConfig.url || '',
          timeInMs,
        });

        // set request headers
        _.set(requestConfig, ['headers', 'x-access-sign'], signature);
        _.set(requestConfig, ['headers', 'x-access-timestamp'], timeInMs);

        return requestConfig;
      }
    );

    this.#EllipticInstance = axiosInstance;
  }

  /**
   * Performs address screening to check for critical risk and parses raw results returned from elliptic
   * @param address -> user's wallet address
   * @param merchant
   * @return Promise<object>
   */
  async performAddressScreening({
    address,
    merchantName,
  }: {
    address: string;
    merchantName: string;
  }): Promise<addressScoringParams | null> {
    try {
      let customer_reference = merchantName.replace(ELLIPTIC_REGEX, '');
      if (customer_reference.length < 1) customer_reference = merchantName;

      const rawResults = await this.screenSingleSubject<ellipticScreenWalletPayload>(
        ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
        {
          subject: {
            asset: 'holistic',
            blockchain: 'holistic',
            type: 'address',
            hash: address,
          },
          type: 'wallet_exposure',
          customer_reference,
        }
      );

      this.#logger.info(
        `EllipticProvider.performAddressScreening.${address}.merchant=${customer_reference}.raw_result_from_elliptic:${JSON.stringify(
          rawResults
        )}`
      );

      return {
        scoringResult: rawResults,
        source: {
          scoringRisks: this.getScxRisksFromEllipticContributions(
            rawResults.contributions.source
          ),
          scoringStatistics: this.getScxStatsFromTrxScreeningResponse(
            rawResults.evaluation_detail
              .source as Array<ellipticEvaluationDetail>
          ),
        },
        destination: {
          scoringRisks: this.getScxRisksFromEllipticContributions(
            rawResults.contributions.destination
          ),
          scoringStatistics: this.getScxStatsFromTrxScreeningResponse(
            rawResults.evaluation_detail
              .destination as Array<ellipticEvaluationDetail>
          ),
        },
      };
    } catch (error) {
      console.error(error);
      // It will end up in this block in one of the following scenarios:
      //    1. screenSingleSubject() throws when call to Elliptic returns error
      //    2. isAddressOFACSDNRisk(payload) throw when payload.process_status !== "complete"
      // In this case, we don't want to assign YES/NO, we assign UNKNOWN and allow caller to handle what to do
      this.#logger.warn(
        `EllipticProvider.performAddressScreening.${address}.merchant=${merchantName}:${JSON.stringify(
          error
        )}`
      );
      this.#SlackDev.warn(
        `EllipticProvider.performAddressScreening.${address}.merchant=${merchantName}: Please investigate in logs`
      );

      return null;
    }
  }

  /**
   * Basic validation to make sure that process_status===complete and payload has keys that we expect from Elliptic
   * Keys expected: process_status, evaluation_detail, contributions
   * After this validation method is called, we can safely assert the payload:
   * Related:
   *  - Wallet screening -> {@link isCriticalRiskFound}
   *  - Trx screening -> {@link ellipticScreenTrxResPayload}
   * @param payload
   * @param caller: string, method name that called this validation
   */
  validateEllipticPayload(payload: Record<string, any>, caller: string): void {
    const isExpectedPayload =
      _.has(payload, ['process_status']) &&
      _.has(payload, ['evaluation_detail']) &&
      _.has(payload, ['contributions']);

    if (!isExpectedPayload) {
      // It should never end up here since this  method will only be used in performCriticalRiskScreening
      this.#logger.warn(
        `EllipticProvider.${caller}.unexpectedPayload:${JSON.stringify(
          payload
        )}`
      );
      throw new EllipticProviderError(
        ELLIPTIC_PROVIDER_ERROR.UNEXPECTED_PAYLOAD,
        'Unexpected payload provided'
      );
    }

    if (_.get(payload, ['process_status']) !== 'complete') {
      // In the unlikely scenario where Elliptic returns payload before screen is completed
      // Should never end up here TBH
      this.#logger.warn(
        `EllipticProvider.${caller}.payloadProcessStatusNotComplete:${JSON.stringify(
          payload
        )}`
      );
      throw new EllipticProviderError(
        ELLIPTIC_PROVIDER_ERROR.UNEXPECTED_PROCESS_STATUS,
        'Payload returns unexpected process_status'
      );
    }
  }

  /**
   * This method reads the response from screenSingleSubject<Address>() and returns if the screened subject contains critical risks
   * @param payload
   * @return boolean of whether Address contains Critical Risk
   */
  isCriticalRiskFound(payload: Record<string, any>): boolean {
    this.validateEllipticPayload(payload, 'isCriticalRiskFound');

    const identifiedClusterEntities = _.get(payload, ['cluster_entities'], []);

    console.log(identifiedClusterEntities);

    return identifiedClusterEntities.some(
      (entity: Record<string, string>) =>
        entity.category === ELLIPTIC_ENTITY_CATEGORIES.OFAC
    );
  }

  /**
   * Performs trx screening on receiving wallet address and txHash to screen source and destination of funds
   * @param asset
   * @param txHash
   * @param user
   * @param sendingWalletAddress -> user's walletAddress
   * @param direction
   * @param receivingWalletAddress -> tripleA's walletAddress
   */
  async performTrxScreening({
    asset,
    txHash,
    user,
    sendingWalletAddress,
    direction,
    receivingWalletAddress,
  }: {
    asset: SUPPORTED_ASSETS;
    txHash: string;
    user: string;
    sendingWalletAddress: string;
    direction: TrxScreeningDirection;
    receivingWalletAddress: string;
  }): Promise<scxParams | null> {
    const logPrefix = `EllipticProvider.performTrxScreening.walletAddress:${sendingWalletAddress}.txHash:${txHash}.direction:${direction}`;

    try {
      // To screen trx, we need to pair txHash with receiving wallet address
      // hence, trx screening makes use of our opsp_addrs / address_subscribe
      const subject = this.getTrxScreeningSubject({
        assetLabel: asset,
        txHash,
        receivingWalletAddress,
      });

      let customer_reference = user.replace(ELLIPTIC_REGEX, '');
      if (customer_reference.length < 1) customer_reference = user;

      const payload = await retryPromiseFunctionByInterval({
        attempt: 0,
        func: async () =>
          await this.screenSingleSubject<ellipticScreenTrxPayload>(
            ELLIPTIC_SCREEN_TRX_ENDPOINT,
            {
              subject,
              type: ELLIPTIC_SCREEN_TRX_DIRECTION[direction],
              customer_reference,
            }
          ),
        getInterval: (attempt, error) => {
          const isRetryableError =
            error instanceof EllipticProviderError &&
            error.name === ELLIPTIC_PROVIDER_ERROR.TX_NOT_FOUND_ON_BLOCKCHAIN;
          const isWithinRetryAttempts = attempt <= this.#RetryIntervals.length;

          return isRetryableError && isWithinRetryAttempts
            ? this.#RetryIntervals[attempt - 1]
            : false;
        },
      });

      this.#logger.info(
        `${logPrefix}.status=completed.${JSON.stringify(payload)}`
      );

      return this.getScxParamsFromTrxScreeningResponse(payload);
    } catch (error) {
      this.#logger.error(`${logPrefix}.status=incomplete`);

      return null;
    }
  }

  /*
   * Generate a signature for use when signing a request to the API
   */
  getSignature(args: GetSignatureArgs): string {
    const { method, path, payload, timeInMs } = args;

    // create a SHA256 HMAC using the supplied secret, decoded from base64
    const hmac = crypto.createHmac(
      'sha256',
      Buffer.from(this.#EllipticSecret, 'base64')
    );

    // concatenate the request text to be signed
    const request_text =
      timeInMs +
      method.toUpperCase() +
      path.toLowerCase() +
      JSON.stringify(payload);

    // update the HMAC with the text to be signed
    hmac.update(request_text);

    // output the signature as a base64 encoded string
    return hmac.digest('base64');
  }

  /**
   * get current time in ms, used by instance interceptor
   */
  getTime() {
    return Date.now();
  }

  /**
   * Base method that interacts with Elliptic screening endpoint
   * Capable of performing both wallet and trx screening
   * @param endpoint
   * @param payload -> depending on the subject of screening, you can pass in the expected interface to enforce typechecking
   *
   * Notes:
   *   - When making changes to the behaviour of this method, please develop against this integration test
   *   - titled: "EllipticProvider.screenSingleSubject: testing e2e against elliptic sandbox API"
   *   - location: test/integration-test/utils/elliptic.integration.test.ts
   */
  async screenSingleSubject<PayloadForSubject>(
    endpoint: string,
    payload: PayloadForSubject
  ): Promise<Record<string, any>> {
    const subjectType = _.get(payload, ['subject', 'type']);
    const subject = _.get(payload, ['subject', 'hash']);

    try {
      this.#logger.info(
        `EllipticProvider.querySingle.${subjectType}.${subject}.payload: ${JSON.stringify(
          payload
        )}`
      );

      const res: AxiosResponse = await this.#EllipticInstance.post(
        endpoint,
        payload
      );

      this.#logger.debug(JSON.stringify(res.data));

      return res.data;
    } catch (error) {
      // TODO: Improve error logging to parse response.statusCode for 429, 400, 401
      if (axios.isAxiosError(error)) {
        console.error(error.response);
        this.#logger.warn(
          `EllipticProvider.querySingle.${subjectType}.${subject}.error:${JSON.stringify(
            error.response?.data
          )}`
        );
        this.#SlackDev.error(
          `EllipticProvider.querySingle.${subjectType}.${subject}: ${error.response?.data.name}: ${error?.response?.data.message}`
        );
        throw new EllipticProviderError(
          ELLIPTIC_PROVIDER_ERROR.TX_NOT_FOUND_ON_BLOCKCHAIN,
          error?.response?.data.message
        );
      } else {
        this.#logger.warn(
          `EllipticProvider.querySingle.${subjectType}.${subject}.error:${JSON.stringify(
            error
          )}`
        );
        this.#SlackDev.error(
          `EllipticProvider.querySingle.${subjectType}.${subject}.failed: Please check logs`
        );
      }

      throw new Error(
        `EllipticProvider.querySingle.${subjectType}.${subject}.error`
      );
    }
  }

  convertEllipticRiskScoreToCommonRiskScore(score: number | null): number {
    // Elliptic: 0/null safest, 10 riskiest
    // TripleA: 100 safest, 1 riskiest, 200: no-score
    switch (score) {
      case null:
      case 0: {
        return 100;
      }
      case 10: {
        // based on configured risk rules
        // risk_score of 10 normally flags critical risk
        // ie. OFAC SDN
        return 1;
      }
      default: {
        // I need to -1 after conversion bcos ScoreSrvc.getScoringStatus()
        // uses scx < 30 to evaluate scx_stats for 'bad' scx_status
        return new Big((10 - score) * 10 - 1).abs().toNumber();
      }
    }
  }

  getScxStatsFromTrxScreeningResponse(
    evaluation_detail: Array<ellipticEvaluationDetail>
  ): scxStats {
    const stats = {
      nonTolerantRiskPercentage: 0,
      nonTolerantRiskBaseAmount: 0,
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      highRiskPercentage: 0,
      highRiskBaseAmount: 0,
      mixerPercentage: 0,
      mixerBaseAmount: 0,
      top: { type: '', name: '', percentage: 0, baseAmount: 0 },
    };

    //entity percentages being calculated based on the risk rules
    evaluation_detail.forEach((risk) => {
      const { rule_name, matched_elements } = risk;

      switch (rule_name) {
        // mixer
        case ELLIPTIC_CONFIGURED_RULE_NAMES.MIXING_ENTITIES_INC_TORNADO: {
          const percentage = _.sumBy(
            matched_elements,
            'contribution_percentage'
          );
          const baseAmount = _.sumBy(
            matched_elements,
            'contribution_value.usd'
          );

          stats.mixerPercentage =
            percentage > stats.mixerPercentage
              ? percentage
              : stats.mixerPercentage;
          stats.mixerBaseAmount =
            baseAmount > stats.mixerBaseAmount
              ? baseAmount
              : stats.mixerBaseAmount;

          this.processStats(stats, percentage, baseAmount, 'mixer', rule_name);
          break;
        }

        // critical risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.SANCTIONED_ENTITIES_INC_OFAC:
        case ELLIPTIC_CONFIGURED_RULE_NAMES.CRITICAL_RISK_EXC_OFAC:
        case ELLIPTIC_CONFIGURED_RULE_NAMES.TERRORISM: {
          const percentage = _.sumBy(
            matched_elements,
            'contribution_percentage'
          );
          const value = _.sumBy(matched_elements, 'contribution_value.usd');

          stats.criticalRiskPercentage =
            percentage > stats.criticalRiskPercentage
              ? percentage
              : stats.criticalRiskPercentage;
          stats.criticalRiskBaseAmount =
            value > stats.criticalRiskBaseAmount
              ? value
              : stats.criticalRiskBaseAmount;

          this.processStats(
            stats,
            percentage,
            value,
            'critical_risk',
            rule_name
          );
          break;
        }

        //non-tolerated risk
        /* DIABALING DUE TO PENDING APPROVAL FROM COMPLIANCE
        case ELLIPTIC_CONFIGURED_RULE_NAMES.CRITICAL_RISK_EXC_OFAC: 
        case ELLIPTIC_CONFIGURED_RULE_NAMES.TERRORISM: {
          const percentage = _.sumBy(matched_elements, 'contribution_percentage');
          const value = _.sumBy(matched_elements, 'contribution_value.usd');
          
          stats.nonTolerantRiskPercentage = percentage > stats.nonTolerantRiskPercentage ? percentage : stats.nonTolerantRiskPercentage;
          stats.nonTolerantRiskBaseAmount = value > stats.nonTolerantRiskBaseAmount ? value : stats.nonTolerantRiskBaseAmount;

          this.processStats(stats, percentage, value, 'non_tolerant_risk', rule_name);
          break;
        }
        */

        // high risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.HIGH_RISK_ACTIVITIES_PERCENTAGE: {
          const percentage = _.sumBy(
            matched_elements,
            'contribution_percentage'
          );
          const value = _.sumBy(matched_elements, 'contribution_value.usd');

          stats.highRiskPercentage =
            percentage > stats.highRiskPercentage
              ? percentage
              : stats.highRiskPercentage;
          stats.highRiskBaseAmount =
            value > stats.highRiskBaseAmount ? value : stats.highRiskBaseAmount;

          this.processStats(stats, percentage, value, 'high_risk', rule_name);
          break;
        }

        default: {
          // do nothing
          break;
        }
      }
    });

    return stats;
  }

  getScxParamsFromTrxScreeningResponse(
    payload: Record<string, any>
  ): scxParams {
    // valid payload as an expected Elliptic payload
    this.validateEllipticPayload(payload, 'processTrxScreeningResults');

    // assert payload as ellipticScreenTrxResPayload since it passed validation
    return {
      scx_data: {
        ...payload,
        scx: this.convertEllipticRiskScoreToCommonRiskScore(payload.risk_score),
      },
      scx_stats: this.getScxStatsFromTrxScreeningResponse(
        payload.evaluation_detail as Array<ellipticEvaluationDetail>
      ),
      scx_risks: this.getScxRisksFromEllipticContributions(
        payload.contributions
      ),
      scx_provider: ScoringProviders.ELLIPTIC,
    };
  }

  getTrxScreeningSubject({
    assetLabel,
    txHash,
    receivingWalletAddress,
  }: {
    assetLabel: SUPPORTED_ASSETS;
    txHash: string;
    // This has to be tripleA's receiving wallet address
    receivingWalletAddress: string;
  }): ellipticScreenPayloadTrxSubject {
    const ellipticSubject = ELLIPTIC_SUBJECT[assetLabel];

    if (!ellipticSubject) {
      // This is a safeguard, it should not get here
      throw new EllipticProviderError(
        ELLIPTIC_PROVIDER_ERROR.ASSET_UNSUPPORTED_FOR_SCREENING,
        'Asset provided is not supported by Elliptic'
      );
    }

    // if (!internalAsset.isEligibleForEllipticScreening) {
    //   // This is a safeguard, it should not get here
    //   throw new EllipticProviderError(
    //     ELLIPTIC_PROVIDER_ERROR.BLOCKCHAIN_UNSUPPORTED_FOR_SCREENING,
    //     "Blockchain provided is not supported by Elliptic"
    //   );
    // }

    const subject: ellipticScreenPayloadTrxSubject = {
      asset: ellipticSubject.asset,
      blockchain: ellipticSubject.blockchain,
      type: 'transaction',
      hash: txHash,
    };

    /**
     * TAG: introduce-new-blockchain-screening: Introduce blockchain mapping to enable asset screening
     * Note to future dev:
     *   - Check if the new network requires these 2 optional fields
     *   - "output_type", "output_address"
     * Documentation ref: https://app.elliptic.co/developers/docs#operation/analysisSync
     */
    if (ellipticSubject.requiresOutput) {
      subject['output_type'] = 'address';
      subject['output_address'] = receivingWalletAddress;
    }

    return subject;
  }

  /**
   * get scxRisks when provided contributions
   * can be used by both address and transaction screening result payload
   * Note: includes both Critical and Other types of risks
   */
  getScxRisksFromEllipticContributions(
    contributions: Array<ellipticContribution>
  ): Array<scxRisk> {
    const scx_risks: Array<scxRisk> = [];

    contributions.forEach((contributor) => {
      const { entities, contribution_percentage } = contributor;

      // find the primary entity
      const primaryEntity = _.find(
        entities,
        (entity) => entity.is_primary_entity
      );

      if (primaryEntity) {
        scx_risks.push({
          // following the same behaviour as in Schain.js L388
          // SchainLib.getRisks()
          riskIndicator: primaryEntity.category.toLowerCase().split(' ')[0],
          riskPercent: contribution_percentage,
        });
      }
    });

    return scx_risks;
  }

  /**
   * if there's no transaction screening, then do the wallet screening and assess the transaction risks based on the wallet screening results.
   * gets the highest top scx_stats of both source and destination
   * calculate the risk base amount
   * @param addressScreening
   * @returns
   */

  assessTrxRiskBasedWalletScreening(
    addressScreening: addressScoringParams,
    baseAmount: number,
    transactionType: string
  ): scxStats {
    let { source, destination } = addressScreening;
    let scxStats = source.scoringStatistics as scxStats;
    const destScxStats = destination.scoringStatistics as scxStats;

    //if the transactionType is payout then the risk should be the highest regardless of the incoming or outgoing.
    //if its payment, then the trx assessment must be based on the source of funds only, not the destination
    if (transactionType === 'payout')
      scxStats = this.riskTreatment(scxStats, destScxStats);

    return {
      ...scxStats,
      nonTolerantRiskBaseAmount:
        (scxStats.nonTolerantRiskPercentage / 100) * baseAmount,
      criticalRiskBaseAmount:
        (scxStats.criticalRiskPercentage / 100) * baseAmount,
      highRiskBaseAmount: (scxStats.highRiskPercentage / 100) * baseAmount,
      mixerBaseAmount: (scxStats.mixerPercentage / 100) * baseAmount,
      top: {
        ...scxStats.top,
        baseAmount: (scxStats.top.percentage / 100) * baseAmount,
      },
    };
  }

  /**
   * follows the AML Policy as per 202212 AML monitoring procedure v.1.0.docx > High Risk Activities treatment table
   * @param stats
   * @param percentage
   * @param baseAmount
   * @param type
   * @param name
   * @returns
   */
  processStats(
    stats: scxStats,
    percentage: number,
    baseAmount: number,
    type: string,
    name: string
  ): scxStats {
    const destination = {
      ...stats,
      top: {
        percentage,
        baseAmount,
        type,
        name,
      },
    };

    const { top } = this.riskTreatment(stats, destination);
    stats.top = top;

    return stats;
  }

  /**
   * gets the highest top scx_stats of both source and destination and compares accordingly based on the AML Policy as per 202212 AML monitoring procedure v.1.0.docx > High Risk Activities treatment table
   * non_tolerant_risk being the dominant
   * @param source
   * @param destination
   * @returns
   */
  riskTreatment(source: scxStats, destination: scxStats): scxStats {
    // determine if this is the top contributing entity
    if (
      !(
        source.top.type === 'non_tolerant_risk' ||
        (source.top.type === 'critical_risk' &&
          source.top.percentage > destination.top.percentage &&
          this.amlPolicy(source.top))
      ) &&
      destination.top.percentage > source.top.percentage
    ) {
      return destination;
    }

    return source;
  }

  /**
   * AML Policy rules
   */
  amlPolicy(scxStatsTop: scxStatsTop): boolean {
    const { percentage, baseAmount, type } = scxStatsTop;

    return (
      type === 'non_tolerant_risk' ||
      Big(percentage).gt(5) ||
      Big(baseAmount).gt(500) ||
      (Big(percentage).gte(1) && Big(baseAmount).gt(100))
    );
  }
}
