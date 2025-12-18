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
  ellipticScreenPayloadWalletSubject,
  ellipticScreenWalletPayload,
  ellipticScreenTrxResPayload,
  ellipticContribution,
  ellipticEvaluationDetail,
  ellipticMatchedElements,
} from '../../../utils/elliptic/interface';
import {
  ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
  ELLIPTIC_SCREEN_TRX_ENDPOINT,
  ELLIPTIC_CONFIGURED_RULE_NAMES,
  ELLIPTIC_REGEX,
} from '../../../utils/elliptic/constants';
import { dummyEllipticAxiosInstance } from '../../../utils/elliptic/dummy-request';
import {
  scxRisk,
  scxStats,
  scxStatsV2,
  scxStatsTop,
  addressScoringParams,
  RuleType,
  ScxStatsV3,
  RiskStats,
  RiskStatsWithMetadata,
  RiskStatsWithHops,
  ScoringStatus,
  ScoringType,
  ProximityRiskScoring,
  TopProximityRisk,
} from '../../../types/services/score';
import { SlackNotifier } from '../../../utils/slack';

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

export class EllipticProviderV2 {
  #logger: Logger;
  #SlackDev: SlackNotifier;
  readonly #EllipticKey: string;
  readonly #EllipticSecret: string;
  #EllipticInstance: AxiosInstance;
  #riskThreshold: Record<RuleType, RiskStatsWithHops>;

  constructor(
    config: Config,
    logger: Logger,
    slack: { devAlert: SlackNotifier; opsAlert: SlackNotifier }
  ) {
    this.#logger = logger;
    this.#EllipticKey = config.elliptic.key;
    this.#EllipticSecret = config.elliptic.secret;
    this.#SlackDev = slack.devAlert;
    this.#riskThreshold = config.elliptic.riskThreshold;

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
      const screenWalletPayload = this.buildScreenWalletPayload(
        address,
        merchantName
      );

      const rawResults = await this.screenSingleSubject<ellipticScreenWalletPayload>(
        ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
        screenWalletPayload
      );

      this.#logger.info(
        `EllipticProvider.performAddressScreening.${address}.merchant=${
          screenWalletPayload.customer_reference
        }.raw_result_from_elliptic:${JSON.stringify(rawResults)}`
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

  getDefaultProximityRisk(): Record<RuleType, RiskStatsWithMetadata> {
    const risk: Partial<Record<RuleType, RiskStatsWithMetadata>> = {};
    const rules = Object.keys(RuleType).map(
      (key) => RuleType[key as keyof typeof RuleType]
    );

    for (const rule of rules) {
      risk[rule] = {
        hop0: { percentage: 0, baseAmount: 0 },
        hop1: { percentage: 0, baseAmount: 0 },
        hop2: { percentage: 0, baseAmount: 0 },
        categories: [],
        type: '',
        name: '',
        score: 0,
      };
    }

    return risk as Record<RuleType, RiskStatsWithMetadata>;
  }

  getDefaultTopProximityRisk(): TopProximityRisk {
    return {};
  }

  getDefaultProximityRiskScoring(): ProximityRiskScoring {
    return {
      hop0: { percentage: 0, baseAmount: 0 },
      hop1: { percentage: 0, baseAmount: 0 },
      hop2: { percentage: 0, baseAmount: 0 },
      status: ScoringStatus.NO_SCORE,
      type: ScoringType.NONE,
      score: 0,
      badTransactionReason: '',
      categories: [],
    };
  }

  getRiskPercentageByHops(
    matchElements: Array<ellipticMatchedElements>
  ): RiskStatsWithHops {
    const contributionPercentage = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      'contribution_percentage'
    );
    const contributionValue = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      (contribution) => contribution.contribution_value.usd
    );

    const counterpartyPercentage = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      'counterparty_percentage'
    );
    const counterpartyValue = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      (contribution) => contribution.counterparty_value.usd
    );

    const indirectPercentage = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      'indirect_percentage'
    );
    const indirectValue = _.sumBy(
      _.flatMap(matchElements, 'contributions'),
      (contribution) => contribution.indirect_value.usd
    );

    return {
      hop0: {
        percentage: contributionPercentage,
        baseAmount: contributionValue,
      },
      hop1: {
        percentage: counterpartyPercentage,
        baseAmount: counterpartyValue,
      },
      hop2: { percentage: indirectPercentage, baseAmount: indirectValue },
    };
  }

  getRiskCategories(matchElements: Array<ellipticMatchedElements>): string[] {
    const categories = _.uniq(matchElements.map((el) => el.category));

    return categories;
  }

  getMaxHopStats(existing: RiskStats, incoming: RiskStats): RiskStats {
    return {
      percentage: Math.max(existing.percentage, incoming.percentage),
      baseAmount: Math.max(existing.baseAmount, incoming.baseAmount),
    };
  }

  buildStatsPayload(
    matchElements: ellipticMatchedElements[],
    initialStats: ScxStatsV3,
    riskRuleName: string,
    riskRuleType: RuleType,
    riskScore: number
  ) {
    const calcRiskByHops = this.getRiskPercentageByHops(matchElements);
    const categories = this.getRiskCategories(matchElements);

    const updatedStats = {
      hop0: this.getMaxHopStats(initialStats.proximityRisk[riskRuleType].hop0, {
        ...calcRiskByHops.hop0,
      }),
      hop1: this.getMaxHopStats(initialStats.proximityRisk[riskRuleType].hop1, {
        ...calcRiskByHops.hop1,
      }),
      hop2: this.getMaxHopStats(initialStats.proximityRisk[riskRuleType].hop2, {
        ...calcRiskByHops.hop2,
      }),
      categories,
      type: riskRuleType,
      name: riskRuleName,
      score: riskScore,
    };

    return updatedStats;
  }

  getProximityRisk(
    initialStats: ScxStatsV3,
    evaluationPayload: Array<ellipticEvaluationDetail>
  ): Record<RuleType, RiskStatsWithMetadata> {
    const result = this.getDefaultProximityRisk();

    //entity percentages being calculated based on the risk rules
    evaluationPayload.forEach((risk) => {
      const {
        rule_name: riskRuleName,
        matched_elements: matchElements,
        risk_score: riskScore,
      } = risk;

      switch (riskRuleName) {
        // severe risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.SEVERE_RISK: {
          const payload = this.buildStatsPayload(
            matchElements,
            initialStats,
            riskRuleName,
            RuleType.SevereRisk,
            riskScore
          );

          result[RuleType.SevereRisk] = payload;

          break;
        }
        // high risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.HIGH_RISK: {
          const payload = this.buildStatsPayload(
            matchElements,
            initialStats,
            riskRuleName,
            RuleType.HighRisk,
            riskScore
          );

          result[RuleType.HighRisk] = payload;

          break;
        }
        // elevated risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.ELEVATED_RISK: {
          const payload = this.buildStatsPayload(
            matchElements,
            initialStats,
            riskRuleName,
            RuleType.ElevatedRisk,
            riskScore
          );

          result[RuleType.ElevatedRisk] = payload;

          break;
        }
        // medium risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.MEDIUM_RISK: {
          const payload = this.buildStatsPayload(
            matchElements,
            initialStats,
            riskRuleName,
            RuleType.MediumRisk,
            riskScore
          );

          result[RuleType.MediumRisk] = payload;

          break;
        }
        // default case
        default: {
          this.#logger.warn(`unknown risk rule name: ${riskRuleName}`);
          break;
        }
      }
    });

    return result;
  }

  getScxStatsFromTrxScreeningResponse(
    evaluation_detail: Array<ellipticEvaluationDetail>
  ): ScxStatsV3 {
    const stats = {
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      criticalRiskScore: 0,
      criticalHighRiskPercentage: 0,
      criticalHighRiskBaseAmount: 0,
      criticalHighRiskScore: 0,
      proximityRisk: this.getDefaultProximityRisk(),
      topProximityRisk: this.getDefaultTopProximityRisk(),
      top: {
        type: '',
        name: '',
        percentage: 0,
        baseAmount: 0,
        riskScore: 0,
      },
    };

    //entity percentages being calculated based on the risk rules
    evaluation_detail.forEach((risk) => {
      const { rule_name, matched_elements, risk_score } = risk;

      switch (rule_name) {
        // critical risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.CRITICAL_RISK: {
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
          stats.criticalRiskScore =
            risk_score > stats.criticalRiskScore
              ? risk_score
              : stats.criticalRiskScore;

          this.processStats(
            stats,
            percentage,
            value,
            'critical_risk',
            rule_name,
            risk_score
          );
          break;
        }

        // critical-high risk
        case ELLIPTIC_CONFIGURED_RULE_NAMES.CRITICAL_HIGH_RISK: {
          const percentage = _.sumBy(
            matched_elements,
            'contribution_percentage'
          );
          const value = _.sumBy(matched_elements, 'contribution_value.usd');

          stats.criticalHighRiskPercentage =
            percentage > stats.criticalHighRiskPercentage
              ? percentage
              : stats.criticalHighRiskPercentage;
          stats.criticalHighRiskBaseAmount =
            value > stats.criticalHighRiskBaseAmount
              ? value
              : stats.criticalHighRiskBaseAmount;
          stats.criticalHighRiskScore =
            risk_score > stats.criticalHighRiskScore
              ? risk_score
              : stats.criticalHighRiskScore;

          this.processStats(
            stats,
            percentage,
            value,
            'critical_high_risk',
            rule_name,
            risk_score
          );
          break;
        }

        default: {
          // do nothing
          break;
        }
      }
    });

    const proximityRisk = this.getProximityRisk(stats, evaluation_detail);

    stats.proximityRisk = proximityRisk as Record<
      RuleType,
      RiskStatsWithMetadata
    >;

    return stats;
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
  ): ScxStatsV3 {
    const { source, destination } = addressScreening;
    const sourceScxStats = source.scoringStatistics as ScxStatsV3;
    const destinationScxStats = destination.scoringStatistics as ScxStatsV3;

    //regardless of the transactionType (payout/payment) then the risk should be the highest regardless of the incoming or outgoing.
    const scxStats = this.riskTreatment(sourceScxStats, destinationScxStats);
    const details = this.getRiskStatsByRiskRule(
      baseAmount,
      sourceScxStats,
      destinationScxStats
    );
    const topProximityRisk = this.getTopProximityRisk(details);

    scxStats.proximityRisk = details;
    scxStats.topProximityRisk = topProximityRisk;

    return {
      ...scxStats,
      criticalRiskBaseAmount:
        (scxStats.criticalRiskPercentage / 100) * baseAmount,
      criticalHighRiskBaseAmount:
        (scxStats.criticalHighRiskPercentage / 100) * baseAmount,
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
    stats: ScxStatsV3,
    percentage: number,
    baseAmount: number,
    type: string,
    name: string,
    riskScore: number
  ): scxStatsV2 {
    const destination = {
      ...stats,
      top: {
        percentage,
        baseAmount,
        type,
        name,
        riskScore,
      },
    };

    const { top } = this.riskTreatment(stats, destination);
    stats.top = top;

    return stats;
  }

  /**
   * choose the source or destination if it met the following condition
   * 1. type is critical_risk and the percentage > 15
   * 2. if first not met then the type is critical_high_risk and percentage > 25
   * 3. if both above not met then choose based on the highest percentage
   * @param source
   * @param destination
   * @returns
   */
  riskTreatment(source: ScxStatsV3, destination: ScxStatsV3): ScxStatsV3 {
    const critical =
      source.top.type === 'critical_risk'
        ? source
        : destination.top.type === 'critical_risk'
        ? destination
        : null;
    const criticalHigh =
      source.top.type === 'critical_high_risk'
        ? source
        : destination.top.type === 'critical_high_risk'
        ? destination
        : null;

    if (
      source.top.type === destination.top.type ||
      !critical ||
      !criticalHigh
    ) {
      return Math.max(source.top.percentage, destination.top.percentage) ===
        source.top.percentage
        ? source
        : destination;
    }

    return this.amlPolicy(critical.top)
      ? critical
      : this.amlPolicy(criticalHigh.top)
      ? criticalHigh
      : Math.max(critical.top.percentage, criticalHigh.top.percentage) ===
        critical.top.percentage
      ? critical
      : criticalHigh;
  }

  calcRiskStatsByRuleBaseAmount(
    baseAmount: number,
    riskStatsByRule: RiskStatsWithMetadata
  ): RiskStatsWithMetadata {
    const updatedStats: RiskStatsWithMetadata = {
      ...riskStatsByRule,
      hop0: {
        ...riskStatsByRule.hop0,
        baseAmount: (riskStatsByRule.hop0.percentage / 100) * baseAmount,
      },
      hop1: {
        ...riskStatsByRule.hop1,
        baseAmount: (riskStatsByRule.hop1.percentage / 100) * baseAmount,
      },
      hop2: {
        ...riskStatsByRule.hop2,
        baseAmount: (riskStatsByRule.hop2.percentage / 100) * baseAmount,
      },
    };

    return updatedStats;
  }

  getRiskStatsByRiskRule(
    baseAmount: number,
    source: ScxStatsV3,
    destination: ScxStatsV3
  ): Record<RuleType, RiskStatsWithMetadata> {
    const sourceSevere = source.proximityRisk[RuleType.SevereRisk];
    const sourceHigh = source.proximityRisk[RuleType.HighRisk];
    const sourceElevated = source.proximityRisk[RuleType.ElevatedRisk];
    const sourceMedium = source.proximityRisk[RuleType.MediumRisk];
    const destSevere = destination.proximityRisk[RuleType.SevereRisk];
    const destHigh = destination.proximityRisk[RuleType.HighRisk];
    const destElevated = destination.proximityRisk[RuleType.ElevatedRisk];
    const destMedium = destination.proximityRisk[RuleType.MediumRisk];

    const severe =
      sourceSevere.hop0.percentage >= destSevere.hop0.percentage
        ? sourceSevere
        : destSevere;
    const updatedSevere = this.calcRiskStatsByRuleBaseAmount(
      baseAmount,
      severe
    );

    const high =
      sourceHigh.hop0.percentage >= destHigh.hop0.percentage
        ? sourceHigh
        : destHigh;
    const updatedHigh = this.calcRiskStatsByRuleBaseAmount(baseAmount, high);

    const elevated =
      sourceElevated.hop0.percentage >= destElevated.hop0.percentage
        ? sourceElevated
        : destElevated;
    const updatedElevated = this.calcRiskStatsByRuleBaseAmount(
      baseAmount,
      elevated
    );

    const medium =
      sourceMedium.hop0.percentage >= destMedium.hop0.percentage
        ? sourceMedium
        : destMedium;
    const updatedMedium = this.calcRiskStatsByRuleBaseAmount(
      baseAmount,
      medium
    );

    return {
      [RuleType.SevereRisk]: updatedSevere,
      [RuleType.HighRisk]: updatedHigh,
      [RuleType.ElevatedRisk]: updatedElevated,
      [RuleType.MediumRisk]: updatedMedium,
    };
  }

  getTopProximityRisk(
    proximityRisk: Record<RuleType, RiskStatsWithMetadata>
  ): TopProximityRisk {
    const topProximityRisk: TopProximityRisk = this.getDefaultTopProximityRisk();
    const rules = Object.keys(RuleType).map(
      (key) => RuleType[key as keyof typeof RuleType]
    );

    for (const rule of rules) {
      if (proximityRisk[rule].score > 0) {
        topProximityRisk[rule] = {
          ...proximityRisk[rule],
        };
      }
    }

    const filteredRiskDetails = Object.fromEntries(
      Object.entries(topProximityRisk).filter(
        ([_, topRiskStats]) => topRiskStats.hop0.percentage !== 0
      )
    );

    return filteredRiskDetails;
  }

  /**
   * AML Policy rules
   */
  amlPolicy(scxStatsTop: scxStatsTop): boolean {
    const { percentage, type, baseAmount } = scxStatsTop;

    return (
      (type === 'critical_risk' && Big(percentage).gt(15)) ||
      (type === 'critical_high_risk' &&
        Big(percentage).gt(25) &&
        Big(baseAmount).gte(50))
    );
  }

  getRiskExceedingThreshold(
    topProximityRisk: TopProximityRisk,
    baseAmount: number
  ): RiskStatsWithMetadata | null {
    const rules = Object.keys(RuleType).map(
      (key) => RuleType[key as keyof typeof RuleType]
    );

    for (const rule of rules) {
      const riskStats = topProximityRisk[rule];
      const threshold = this.#riskThreshold[rule];

      if (!riskStats || !threshold) continue;

      const { hop0, hop1, hop2 } = riskStats;
      const hop0Threshold = threshold.hop0;
      const hop1Threshold = threshold.hop1;
      const hop2Threshold = threshold.hop2;

      if (
        hop0.percentage >= hop0Threshold.percentage &&
        baseAmount >= hop0Threshold.baseAmount
      ) {
        return riskStats;
      }

      if (
        hop1.percentage >= hop1Threshold.percentage &&
        baseAmount >= hop1Threshold.baseAmount
      ) {
        return riskStats;
      }

      if (
        hop2.percentage >= hop2Threshold.percentage &&
        baseAmount >= hop2Threshold.baseAmount
      ) {
        return riskStats;
      }
    }

    return null;
  }

  /**
   * Construct Elliptic screen wallet payload based off address
   * @param address
   * @param merchantName
   * @returns ellipticScreenWalletPayload
   */
  buildScreenWalletPayload(
    address: string,
    merchantName: string
  ): ellipticScreenWalletPayload {
    let customer_reference = merchantName.replace(ELLIPTIC_REGEX, '');
    if (customer_reference.length < 1) customer_reference = merchantName;

    const subject = {
      asset: 'holistic',
      blockchain: 'holistic',
      type: 'address',
      hash: address,
    };

    // BTC Lightning invoices starts with lnbc
    if (address.startsWith('lnbc')) {
      subject.asset = 'BTC';
      subject.blockchain = 'lightning';
    }

    return {
      subject,
      type: 'wallet_exposure',
      customer_reference,
    };
  }

  /**
   * Convert raw results from elliptic to SCX data with a structure defined by Triple-A.
   * NOTICE: For now we will only use this method for cached screening result to limit impacted areas
   * @param rawResults Raw results from elliptic
   * @returns
   */
  convertRawScreeningToScxData(rawResults: any) {
    return {
      scoringResult: rawResults,
      source: {
        scoringRisks: this.getScxRisksFromEllipticContributions(
          rawResults.contributions.source
        ),
        scoringStatistics: this.getScxStatsFromTrxScreeningResponse(
          rawResults.evaluation_detail.source as Array<ellipticEvaluationDetail>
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
  }
}
