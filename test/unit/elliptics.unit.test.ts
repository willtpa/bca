import chai from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { describe } from 'mocha';

import { Config, getConfig } from '../../src/config';
import { getLogger } from '../../src/utils/logger';
import { EllipticProviderV1 } from '../../src/v1/utils/elliptic';
import dummySlackInstance from '../../src/utils/slack/dummy-notifier';

import {
  ellipticTrxDestinationScreenSuccessPayloadWithRisksAndMultipleEntities,
  ellipticTrxSourceScreenSuccessPayloadWithOfac,
  ellipticAddressScreenPayloadWithUpdatedRiskRulesHasOfac,
  ellipticAddressScreenPayloadWithUpdatedRiskRulesWithoutOfac,
  // Tag: Fix pipeline
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
} from '../fixtures/elliptic';
import { SUPPORTED_ASSETS } from '../../src/utils/asset';
import {
  ellipticContribution,
  ellipticEvaluationDetail,
} from '../../src/utils/elliptic/interface';
import {
  ellipticUpdatedRiskRulesAddressScreeningWithCriticalRisks,
  ellipticUpdatedRiskRulesTxnScreeningWithoutCriticalRisks,
  // Tag: Fix pipeline
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
} from '../fixtures/elliptic-updated-risk-rules';
import {
  ellipticEvaluationWithProximityRisk,
  ellipticEvaluationWithMultipleHops,
} from '../fixtures/elliptic-proximity-risk';

const { expect } = chai;
chai.use(chaiAsPromised);

describe('EllipticProvider.getSignature() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;
  const configs = getConfig();

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: 'dummy',
      // this is a sample secret provided by Elliptic
      secret: '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...configs?.pino,
    },
  };

  beforeEach(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return correct signature with dummy credentials', () => {
    // Testing against Elliptic documentation example on https://app.elliptic.co/developers/docs#section/Cookbooks/Authentication
    const timeInMs = 1478692862000;
    const method = 'POST';
    const path = '/v2/analyses';
    const payload = [
      {
        customer_reference: '123456',
        subject: {
          asset: 'BTC',
          hash:
            'accf5c09cc027339a3beb2e28104ce9f406ecbbd29775b4a1a17ba213f1e035e',
          output_address: '15Hm2UEPaEuiAmgyNgd5mF3wugqLsYs3Wn',
          output_type: 'address',
          type: 'transaction',
        },
        type: 'source_of_funds',
      },
    ];

    expect(
      ellipticProviderIns.getSignature({
        timeInMs,
        method,
        path,
        payload,
      })
    ).to.deep.equal('65mQHB2o95lL3I+N/bZYwDC9p2YvNwsVDnXr8u72hUk=');
  });
});

describe('EllipticProviderV1.isCriticalRiskFound() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;
  const configs = getConfig();

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: process.env.ELLIPTIC_API_KEY || 'dummy',
      secret:
        process.env.ELLIPTIC_API_SECRET || '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...configs?.pino,
    },
  };

  beforeEach(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should throw when payload does not have process_status, evaluation_detail or contributions', () => {
    // payload.evaluation_detail does not exist
    expect(() =>
      ellipticProviderIns.isCriticalRiskFound({
        process_status: 'hjafbihkad',
        contributions: [],
      })
    ).to.throw('Unexpected payload provided');

    // payload.contributions does not exist
    expect(() =>
      ellipticProviderIns.isCriticalRiskFound({
        process_status: 'completed',
        evaluation_detail: [],
      })
    ).to.throw('Unexpected payload provided');

    // payload.process_status does not exist
    expect(() =>
      ellipticProviderIns.isCriticalRiskFound({
        contributions: [],
        evaluation_detail: [],
      })
    ).to.throw('Unexpected payload provided');
  });

  it('Should throw when payload.process_status !== completed', () => {
    expect(() =>
      ellipticProviderIns.isCriticalRiskFound({
        process_status: 'jaf',
        evaluation_detail: [],
        contributions: [],
      })
    ).to.throw('Payload returns unexpected process_status');
  });

  it('Should return false', () => {
    expect(
      ellipticProviderIns.isCriticalRiskFound(
        ellipticAddressScreenPayloadWithUpdatedRiskRulesWithoutOfac
      )
    ).to.deep.equal(false);
  });

  it('Should return true', () => {
    expect(
      ellipticProviderIns.isCriticalRiskFound(
        ellipticAddressScreenPayloadWithUpdatedRiskRulesHasOfac
      )
    ).to.deep.equal(true);
  });
});

describe('EllipticProviderV1.getTrxScreeningSubject() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: process.env.ELLIPTIC_API_KEY || 'dummy',
      secret:
        process.env.ELLIPTIC_API_SECRET || '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...getConfig()?.pino,
    },
  };

  before(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  /**
   * using ZIL as example
   * asset: ZIL blockchain: zilliqa
   */
  it('Should throw when provided with an unsupported asset and unsupported network', () => {
    const unsupportedAssetInput = {
      receivingWalletAddress: 'zil1mjyffauhqkzqlkpm4k29fmqp49d666uquyf5vr',
      assetLabel: 'ZIL' as SUPPORTED_ASSETS,
      txHash:
        '0x0b8a54077bad8aecb2a0c40ccd27806baf3cd5fcaefb95f63e70715b9671ec1e',
    };

    expect(() =>
      ellipticProviderIns.getTrxScreeningSubject(unsupportedAssetInput)
    ).to.throw('Asset provided is not supported by Elliptic');
  });

  it('Should return correct elliptic trx screening payload for USDT on TRON network', async () => {
    const input = {
      receivingWalletAddress: 'THwa8pHMDRBKubnYy4UJEx6ky2Nf9AGdcV',
      assetLabel: SUPPORTED_ASSETS.USDT_TRC20,
      txHash:
        '3f95e0c6b211fb8f58d946e9e44ce27fd5ed022e1689170f7ea2b2abc8322a34',
    };

    expect(ellipticProviderIns.getTrxScreeningSubject(input)).to.deep.equal({
      asset: 'USDT',
      blockchain: 'tron',
      type: 'transaction',
      hash: '3f95e0c6b211fb8f58d946e9e44ce27fd5ed022e1689170f7ea2b2abc8322a34',
      output_type: 'address',
      output_address: 'THwa8pHMDRBKubnYy4UJEx6ky2Nf9AGdcV',
    });
  });

  it('Should return correct elliptic trx screening payload for BTC on BTC network', async () => {
    const input = {
      receivingWalletAddress: '15Hm2UEPaEuiAmgyNgd5mF3wugqLsYs3Wn',
      assetLabel: SUPPORTED_ASSETS.BTC,
      txHash:
        'accf5c09cc027339a3beb2e28104ce9f406ecbbd29775b4a1a17ba213f1e035e',
    };

    expect(ellipticProviderIns.getTrxScreeningSubject(input)).to.deep.equal({
      asset: 'BTC',
      blockchain: 'bitcoin',
      type: 'transaction',
      hash: 'accf5c09cc027339a3beb2e28104ce9f406ecbbd29775b4a1a17ba213f1e035e',
      output_type: 'address',
      output_address: '15Hm2UEPaEuiAmgyNgd5mF3wugqLsYs3Wn',
    });
  });

  it('Should return correct elliptic trx screening payload for ETH on ERC20 network', async () => {
    const input = {
      receivingWalletAddress: '0xb8272B0eAe5B5Ea681AcB33401b33A273D6db351',
      assetLabel: SUPPORTED_ASSETS.ETH,
      txHash:
        '0x5f488cde0463ed584c438ab2b7d6c7e1d82d891037bd291aea28e785d08e6e2b',
    };

    expect(ellipticProviderIns.getTrxScreeningSubject(input)).to.deep.equal({
      asset: 'ETH',
      blockchain: 'ethereum',
      type: 'transaction',
      hash:
        '0x5f488cde0463ed584c438ab2b7d6c7e1d82d891037bd291aea28e785d08e6e2b',
    });
  });

  /**
   * Ie. USDT, USDC
   */
  it('Should return correct elliptic trx screening payload for all other ETH-based asset on ERC20 network', async () => {
    const input = {
      receivingWalletAddress: '0xb8272B0eAe5B5Ea681AcB33401b33A273D6db351',
      assetLabel: SUPPORTED_ASSETS.USDT,
      txHash:
        '0x5f488cde0463ed584c438ab2b7d6c7e1d82d891037bd291aea28e785d08e6e2b',
    };

    expect(ellipticProviderIns.getTrxScreeningSubject(input)).to.deep.equal({
      asset: 'ERC20',
      blockchain: 'ethereum',
      hash:
        '0x5f488cde0463ed584c438ab2b7d6c7e1d82d891037bd291aea28e785d08e6e2b',
      type: 'transaction',
    });
  });
});

// ************* Methods to process trx screening payload to return scxParams
describe('EllipticProviderV1.convertEllipticRiskScoreToCommonRiskScore() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: process.env.ELLIPTIC_API_KEY || 'dummy',
      secret:
        process.env.ELLIPTIC_API_SECRET || '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...getConfig()?.pino,
    },
  };

  before(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should convert to correct risk score when score is null or zero', () => {
    // elliptic returns score as null when there are no risk found
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(null)
    ).to.deep.equal(100);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(0)
    ).to.deep.equal(100);
  });

  // risk_score of 10 flags critical risk based on configured risk rules
  it('Should convert elliptic risk_score of 10 to common risk score of 1', () => {
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(10)
    ).to.deep.equal(1);
  });

  it('Should convert elliptic risk_score < 10 into common risk score', () => {
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(1)
    ).to.deep.equal(89);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(2)
    ).to.deep.equal(79);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(3)
    ).to.deep.equal(69);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(4)
    ).to.deep.equal(59);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(5)
    ).to.deep.equal(49);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(6)
    ).to.deep.equal(39);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(7)
    ).to.deep.equal(29);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(8)
    ).to.deep.equal(19);
    expect(
      ellipticProviderIns.convertEllipticRiskScoreToCommonRiskScore(
        9.92239265751612
      )
    ).to.deep.equal(0.22392657516120096);
  });
});

describe('EllipticProviderV1.getScxStatsFromTrxScreeningResponse() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: process.env.ELLIPTIC_API_KEY || 'dummy',
      secret:
        process.env.ELLIPTIC_API_SECRET || '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...getConfig()?.pino,
    },
  };

  before(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return in expectated proportions for trx responses with risks', async () => {
    expect(
      ellipticProviderIns.getScxStatsFromTrxScreeningResponse(
        ellipticTrxSourceScreenSuccessPayloadWithOfac.evaluation_detail as Array<ellipticEvaluationDetail>
      )
    ).to.deep.equal({
      mixerPercentage: 0,
      mixerBaseAmount: 0,
      nonTolerantRiskPercentage: 0,
      nonTolerantRiskBaseAmount: 0,
      criticalRiskPercentage: 100,
      criticalRiskBaseAmount: 120001.5,
      highRiskPercentage: 0,
      highRiskBaseAmount: 0,
      top: {
        name: 'Sanctioned entities - Including OFAC',
        type: 'critical_risk',
        percentage: 100,
        baseAmount: 120001.5,
      },
    });

    expect(
      ellipticProviderIns.getScxStatsFromTrxScreeningResponse(
        ellipticTrxDestinationScreenSuccessPayloadWithRisksAndMultipleEntities.evaluation_detail as Array<ellipticEvaluationDetail>
      )
    ).to.deep.equal({
      mixerPercentage: 99.22392657516119,
      mixerBaseAmount: 722.0454181844585,
      nonTolerantRiskPercentage: 0,
      nonTolerantRiskBaseAmount: 0,
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      highRiskPercentage: 0,
      highRiskBaseAmount: 0,
      top: {
        name: 'Mixing entities - Including Tornado Cash',
        type: 'mixer',
        percentage: 99.22392657516119,
        baseAmount: 722.0454181844585,
      },
    });
  });
});

describe('EllipticProviderV1.getScxRisksFromEllipticContribution() unit test', () => {
  let ellipticProviderIns: EllipticProviderV1;

  const dummyConfig = {
    elliptic: {
      baseUrl: 'https://aml-api.elliptic.co',
      key: process.env.ELLIPTIC_API_KEY || 'dummy',
      secret:
        process.env.ELLIPTIC_API_SECRET || '894f142d667e8cdaca6822ac173937af',
    },
    pino: {
      ...getConfig()?.pino,
    },
  };

  before(() => {
    ellipticProviderIns = new EllipticProviderV1(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return scx_risks when provided contribution without critical ', () => {
    const contributionsWithNoCriticalRisks =
      ellipticUpdatedRiskRulesTxnScreeningWithoutCriticalRisks.contributions;

    expect(
      ellipticProviderIns.getScxRisksFromEllipticContributions(
        contributionsWithNoCriticalRisks as ellipticContribution[]
      )
    ).to.deep.equal([
      {
        riskIndicator: 'mixer',
        riskPercent: 99.22392657516119,
      },
      {
        riskIndicator: 'unknown',
        riskPercent: 0.5291,
      },
      {
        riskIndicator: 'exchange',
        riskPercent: 0.1983469422051346,
      },
      {
        riskIndicator: 'exchange',
        riskPercent: 0.04861902527714712,
      },
    ]);
  });

  it('Should return scx_risks when provided contribution without critical ', () => {
    const contributionsWithCriticalRisks =
      ellipticUpdatedRiskRulesAddressScreeningWithCriticalRisks.contributions
        .source;

    expect(
      ellipticProviderIns.getScxRisksFromEllipticContributions(
        contributionsWithCriticalRisks as ellipticContribution[]
      )
    ).to.deep.equal([
      {
        riskIndicator: 'ofac',
        riskPercent: 100,
      },
    ]);
  });
});

describe('EllipticProviderV2.getProximityRisk() unit test', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ellipticProviderIns: any;

  before(async () => {
    const { EllipticProviderV2 } = await import('../../src/v2/utils/elliptic');
    const config = getConfig();

    const dummyConfig = {
      elliptic: {
        baseUrl: 'https://localhost:3000', // Mock URL to prevent actual API calls
        key: 'mock-key',
        secret: 'mock-secret',
        riskThreshold: config.elliptic.riskThreshold,
      },
      pino: {
        ...config.pino,
      },
    };

    ellipticProviderIns = new EllipticProviderV2(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return default proximity risk when evaluation detail is empty', () => {
    const initialStats = {
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      criticalRiskScore: 0,
      criticalHighRiskPercentage: 0,
      criticalHighRiskBaseAmount: 0,
      criticalHighRiskScore: 0,
      proximityRisk: ellipticProviderIns.getDefaultProximityRisk(),
      topProximityRisk: ellipticProviderIns.getDefaultTopProximityRisk(),
      top: {
        type: '',
        name: '',
        percentage: 0,
        baseAmount: 0,
        riskScore: 0,
      },
    };

    const result = ellipticProviderIns.getProximityRisk(initialStats, []);

    expect(result).to.have.property('severeRisk');
    expect(result).to.have.property('highRisk');
    expect(result).to.have.property('elevatedRisk');
    expect(result).to.have.property('mediumRisk');

    expect(result.severeRisk.score).to.equal(0);
    expect(result.highRisk.score).to.equal(0);
    expect(result.elevatedRisk.score).to.equal(0);
    expect(result.mediumRisk.score).to.equal(0);
  });

  it('Should return proximity risk with proper hop values from evaluation detail', () => {
    const initialStats = {
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      criticalRiskScore: 0,
      criticalHighRiskPercentage: 0,
      criticalHighRiskBaseAmount: 0,
      criticalHighRiskScore: 0,
      proximityRisk: ellipticProviderIns.getDefaultProximityRisk(),
      topProximityRisk: ellipticProviderIns.getDefaultTopProximityRisk(),
      top: {
        type: '',
        name: '',
        percentage: 0,
        baseAmount: 0,
        riskScore: 0,
      },
    };

    const result = ellipticProviderIns.getProximityRisk(
      initialStats,
      ellipticEvaluationWithProximityRisk
    );

    // Check severe risk
    expect(result.severeRisk.score).to.equal(10);
    expect(result.severeRisk.hop0.percentage).to.equal(15);
    expect(result.severeRisk.hop1.percentage).to.equal(8);
    expect(result.severeRisk.hop2.percentage).to.equal(3);
    expect(result.severeRisk.categories).to.include('Terrorism');

    // Check high risk
    expect(result.highRisk.score).to.equal(8);
    expect(result.highRisk.hop0.percentage).to.equal(20);
    expect(result.highRisk.categories).to.include('OFAC Sanctioned Entity');

    // Check medium risk
    expect(result.mediumRisk.score).to.equal(5);
    expect(result.mediumRisk.hop0.percentage).to.equal(25);
    expect(result.mediumRisk.categories).to.include('Coin Swap Service');
  });
});

describe('EllipticProviderV2.getTopProximityRisk() unit test', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ellipticProviderIns: any;

  before(async () => {
    const { EllipticProviderV2 } = await import('../../src/v2/utils/elliptic');
    const config = getConfig();

    const dummyConfig = {
      elliptic: {
        baseUrl: 'https://localhost:3000', // Mock URL to prevent actual API calls
        key: 'mock-key',
        secret: 'mock-secret',
        riskThreshold: config.elliptic.riskThreshold,
      },
      pino: {
        ...config.pino,
      },
    };

    ellipticProviderIns = new EllipticProviderV2(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return empty object when no proximity risk has score > 0', () => {
    const proximityRisk = ellipticProviderIns.getDefaultProximityRisk();

    const result = ellipticProviderIns.getTopProximityRisk(proximityRisk);

    expect(result).to.deep.equal({});
  });

  it('Should return only risk types with score > 0 and percentage > 0', () => {
    const proximityRisk = {
      severeRisk: {
        hop0: { percentage: 10, baseAmount: 100 },
        hop1: { percentage: 5, baseAmount: 50 },
        hop2: { percentage: 0, baseAmount: 0 },
        categories: ['Terrorism'],
        type: 'severeRisk',
        name: 'Severe Risk',
        score: 10,
      },
      highRisk: {
        hop0: { percentage: 0, baseAmount: 0 },
        hop1: { percentage: 0, baseAmount: 0 },
        hop2: { percentage: 0, baseAmount: 0 },
        categories: [],
        type: 'highRisk',
        name: 'High Risk',
        score: 8,
      },
      elevatedRisk: {
        hop0: { percentage: 0, baseAmount: 0 },
        hop1: { percentage: 0, baseAmount: 0 },
        hop2: { percentage: 0, baseAmount: 0 },
        categories: [],
        type: 'elevatedRisk',
        name: 'Elevated Risk',
        score: 0,
      },
      mediumRisk: {
        hop0: { percentage: 25, baseAmount: 250 },
        hop1: { percentage: 0, baseAmount: 0 },
        hop2: { percentage: 0, baseAmount: 0 },
        categories: ['Coin Swap Service'],
        type: 'mediumRisk',
        name: 'Medium Risk',
        score: 5,
      },
    };

    const result = ellipticProviderIns.getTopProximityRisk(proximityRisk);

    expect(result).to.have.property('severeRisk');
    expect(result).to.have.property('mediumRisk');
    expect(result).to.not.have.property('highRisk'); // has score but percentage is 0
    expect(result).to.not.have.property('elevatedRisk'); // score is 0

    expect(result.severeRisk.score).to.equal(10);
    expect(result.mediumRisk.score).to.equal(5);
  });
});

describe('EllipticProviderV2.getDefaultProximityRiskScoring() unit test', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ellipticProviderIns: any;

  before(async () => {
    const { EllipticProviderV2 } = await import('../../src/v2/utils/elliptic');
    const config = getConfig();

    const dummyConfig = {
      elliptic: {
        baseUrl: 'https://localhost:3000', // Mock URL to prevent actual API calls
        key: 'mock-key',
        secret: 'mock-secret',
        riskThreshold: config.elliptic.riskThreshold,
      },
      pino: {
        ...config.pino,
      },
    };

    ellipticProviderIns = new EllipticProviderV2(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return default proximity risk scoring with correct structure', () => {
    const result = ellipticProviderIns.getDefaultProximityRiskScoring();

    expect(result).to.have.property('hop0');
    expect(result).to.have.property('hop1');
    expect(result).to.have.property('hop2');
    expect(result).to.have.property('status');
    expect(result).to.have.property('type');
    expect(result).to.have.property('score');
    expect(result).to.have.property('badTransactionReason');
    expect(result).to.have.property('categories');

    expect(result.hop0).to.deep.equal({ percentage: 0, baseAmount: 0 });
    expect(result.hop1).to.deep.equal({ percentage: 0, baseAmount: 0 });
    expect(result.hop2).to.deep.equal({ percentage: 0, baseAmount: 0 });
    expect(result.status).to.equal('no-score');
    expect(result.type).to.equal('none');
    expect(result.score).to.equal(0);
    expect(result.badTransactionReason).to.equal('');
    expect(result.categories).to.deep.equal([]);
  });
});

describe('EllipticProviderV2.getRiskExceedingThreshold() unit test', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ellipticProviderIns: any;

  before(async () => {
    const { EllipticProviderV2 } = await import('../../src/v2/utils/elliptic');
    const config = getConfig();

    const dummyConfig = {
      elliptic: {
        baseUrl: 'https://localhost:3000', // Mock URL to prevent actual API calls
        key: 'mock-key',
        secret: 'mock-secret',
        riskThreshold: config.elliptic.riskThreshold,
      },
      pino: {
        ...config.pino,
      },
    };

    ellipticProviderIns = new EllipticProviderV2(
      dummyConfig as Config,
      getLogger(dummyConfig as Config),
      dummySlackInstance
    );
  });

  it('Should return null when no risk exceeds threshold', () => {
    const topProximityRisk = {
      mediumRisk: {
        hop0: { percentage: 5, baseAmount: 50 },
        hop1: { percentage: 3, baseAmount: 5 },
        hop2: { percentage: 10, baseAmount: 50 },
        categories: ['Coin Swap Service'],
        type: 'mediumRisk',
        name: 'Medium Risk',
        score: 3,
      },
    };

    const result = ellipticProviderIns.getRiskExceedingThreshold(
      topProximityRisk,
      100
    );

    expect(result).to.be.null;
  });

  it('Should return risk details when hop0 exceeds threshold', () => {
    const topProximityRisk = {
      severeRisk: {
        hop0: { percentage: 100, baseAmount: 5 }, // Exceeds threshold: 100% and 0 baseAmount
        hop1: { percentage: 6, baseAmount: 15 }, // Exceeds threshold: 5% and 10 baseAmount
        hop2: { percentage: 1, baseAmount: 10 },
        categories: ['Terrorism'],
        type: 'severeRisk',
        name: 'Severe Risk',
        score: 10,
      },
      mediumRisk: {
        hop0: { percentage: 30, baseAmount: 300 },
        hop1: { percentage: 60, baseAmount: 150 }, // Exceeds threshold: 50% and 20 baseAmount
        hop2: { percentage: 0, baseAmount: 0 },
        categories: ['Coin Swap Service'],
        type: 'mediumRisk',
        name: 'Medium Risk',
        score: 5,
      },
    };

    const result = ellipticProviderIns.getRiskExceedingThreshold(
      topProximityRisk,
      100
    );

    expect(result).to.not.be.null;
    expect(result.type).to.equal('severeRisk');
    expect(result.score).to.equal(10);
  });

  it('Should return risk details when hop1 exceeds threshold', () => {
    const topProximityRisk = {
      highRisk: {
        hop0: { percentage: 50, baseAmount: 50 },
        hop1: { percentage: 16, baseAmount: 25 }, // Exceeds threshold: 15% and 20 baseAmount
        hop2: { percentage: 3, baseAmount: 10 },
        categories: ['OFAC Sanctioned Entity'],
        type: 'highRisk',
        name: 'High Risk',
        score: 8,
      },
    };

    const result = ellipticProviderIns.getRiskExceedingThreshold(
      topProximityRisk,
      100
    );

    expect(result).to.not.be.null;
    expect(result.type).to.equal('highRisk');
    expect(result.score).to.equal(8);
  });

  it('Should return risk details when hop2 exceeds threshold', () => {
    const topProximityRisk = {
      elevatedRisk: {
        hop0: { percentage: 50, baseAmount: 50 },
        hop1: { percentage: 20, baseAmount: 15 },
        hop2: { percentage: 51, baseAmount: 55 }, // Exceeds threshold: 50% and 50 baseAmount
        categories: ['Dark Service'],
        type: 'elevatedRisk',
        name: 'Elevated Risk',
        score: 7,
      },
    };

    const result = ellipticProviderIns.getRiskExceedingThreshold(
      topProximityRisk,
      100
    );

    expect(result).to.not.be.null;
    expect(result.type).to.equal('elevatedRisk');
    expect(result.score).to.equal(7);
  });

  it('Should handle multiple hops correctly with real evaluation data', () => {
    const initialStats = {
      criticalRiskPercentage: 0,
      criticalRiskBaseAmount: 0,
      criticalRiskScore: 0,
      criticalHighRiskPercentage: 0,
      criticalHighRiskBaseAmount: 0,
      criticalHighRiskScore: 0,
      proximityRisk: ellipticProviderIns.getDefaultProximityRisk(),
      topProximityRisk: ellipticProviderIns.getDefaultTopProximityRisk(),
      top: {
        type: '',
        name: '',
        percentage: 0,
        baseAmount: 0,
        riskScore: 0,
      },
    };

    const result = ellipticProviderIns.getProximityRisk(
      initialStats,
      ellipticEvaluationWithMultipleHops
    );

    // Verify elevated risk has data from multiple hops
    expect(result.elevatedRisk.hop0.percentage).to.equal(5);
    expect(result.elevatedRisk.hop1.percentage).to.equal(18);
    expect(result.elevatedRisk.hop2.percentage).to.equal(12);
    expect(result.elevatedRisk.score).to.equal(7);

    // Now test with getTopProximityRisk to ensure it filters properly
    const topRisks = ellipticProviderIns.getTopProximityRisk(result);
    expect(topRisks).to.have.property('elevatedRisk');
    expect(topRisks.elevatedRisk.hop1.percentage).to.equal(18);
  });

  it('Should prioritize severe risk over other risk types', () => {
    const topProximityRisk = {
      severeRisk: {
        hop0: { percentage: 50, baseAmount: 100 },
        hop1: { percentage: 6, baseAmount: 15 }, // Exceeds threshold
        hop2: { percentage: 1, baseAmount: 10 },
        categories: ['Terrorism'],
        type: 'severeRisk',
        name: 'Severe Risk',
        score: 10,
      },
      mediumRisk: {
        hop0: { percentage: 30, baseAmount: 300 },
        hop1: { percentage: 60, baseAmount: 250 }, // Also exceeds threshold
        hop2: { percentage: 20, baseAmount: 200 },
        categories: ['Coin Swap Service'],
        type: 'mediumRisk',
        name: 'Medium Risk',
        score: 5,
      },
    };

    const result = ellipticProviderIns.getRiskExceedingThreshold(
      topProximityRisk,
      100
    );

    expect(result).to.not.be.null;
    expect(result.type).to.equal('severeRisk');
  });
});
