import MockAdapter from 'axios-mock-adapter';
import chai from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { describe } from 'mocha';

import {
  ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
  ELLIPTIC_SCREEN_TRX_ENDPOINT,
  EllipticProviderV1,
} from '../../src/v1/utils/elliptic';
import { getConfig } from '../../src/config';
import { getLogger } from '../../src/utils/logger';

// Tag: Fix pipeline
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { ellipticTrxDestinationScreenSuccessPayloadWithOfac } from '../fixtures/elliptic';
import {
  ellipticUpdatedRiskRulesAddressScreeningWithCriticalRisks,
  ellipticUpdatedRiskRulesAddressScreeningWithoutCriticalRisks,
  // Tag: Fix pipeline
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
} from '../fixtures/elliptic-updated-risk-rules';
import { SUPPORTED_ASSETS } from '../../src/utils/asset';
import { TrxScreeningDirection } from '../../src/types/services/score';
import { dummyEllipticAxiosInstance } from '../../src/utils/elliptic/dummy-request';
import dummySlackInstance from '../../src/utils/slack/dummy-notifier';

const { expect } = chai;
chai.use(chaiAsPromised);

/**
 * testing against elliptic live api using sandbox credentials
 * skipped for now to remove dependencies to provider API for test pipeline
 *
 * NOTES:
 *   1. Use this to determine for local development when making changes to {@link screenSingleSubject}
 *   2. Must have ELLIPTIC_API_KEY ELLIPTIC_API_SECRET set in .env when this test is being used during development
 */
describe.skip('EllipticProviderV1.screenSingleSubject: testing e2e against elliptic sandbox API', () => {
  let ellipticProviderIns: EllipticProviderV1;

  before(() => {
    process.env.NODE_ENV = 'development';
    ellipticProviderIns = new EllipticProviderV1(
      getConfig(),
      getLogger(getConfig()),
      dummySlackInstance
    );
  });

  after(() => {
    process.env.NODE_ENV = 'test';
  });

  // payload: query GUSD erc20
  it('Should return payload in full from Elliptic APIquerySingle() erc20 screening', async () => {
    const res = await ellipticProviderIns.screenSingleSubject(
      ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
      {
        subject: {
          asset: 'ERC20',
          blockchain: 'ethereum',
          type: 'address',
          hash: '0x7fec4fca822235da8e7ba04d4d354dd3db8c1074',
          token: 'GUSD',
        },
        type: 'wallet_exposure',
        customer_reference: 'string',
      }
    );

    console.log(JSON.stringify(res, null, 2));

    expect(res).to.exist.have.keys([
      'analysed_at',
      'analysed_by',
      'asset_tier',
      'blockchain_info',
      'cluster_entities',
      'contributions',
      'created_at',
      'customer',
      'error',
      'evaluation_detail',
      'id',
      'process_status',
      'process_status_id',
      'risk_score',
      'risk_score_detail',
      'subject',
      'team_id',
      'triggered_rules',
      'type',
      'updated_at',
    ]);
  });

  // payload: query address for sanction across all blockchains
  // provided with wrong payload.type
  it('Should be able to handle errors from Elliptic API', async () => {
    const wrongPayload = {
      subject: {
        asset: 'VAL',
        blockchain: 'validity',
        type: 'address',
        hash: '0x098b716b8aaf21512996dc57eb0615e2383e2f96',
      },
      type: 'wallet_exposur', // this mispelling causes a BAD REQUEST
      customer_reference: 'string',
    };

    await expect(
      ellipticProviderIns.screenSingleSubject(
        ELLIPTIC_SCREEN_ADDRESS_ENDPOINT,
        wrongPayload
      )
    ).to.eventually.be.rejectedWith(
      `EllipticProviderV1.querySingle.${wrongPayload.subject.type}.${wrongPayload.subject.hash}.error`
    );
  });
});

describe('EllipticProviderV1.performAddressScreening() using mocked response taken from Elliptic', () => {
  let moxios: MockAdapter;
  let ellipticProviderIns: EllipticProviderV1;

  beforeEach(() => {
    moxios = new MockAdapter(dummyEllipticAxiosInstance);
    ellipticProviderIns = new EllipticProviderV1(
      getConfig(),
      getLogger(getConfig()),
      dummySlackInstance
    );
  });

  afterEach(() => {
    moxios.restore();
  });

  it('Should return empty arrays as scxRisks for both source and destination when elliptic API throws', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_ADDRESS_ENDPOINT)
      .reply(400, { some_error: {} });

    const result = await ellipticProviderIns.performAddressScreening({
      address: 'xxx',
      merchantName: 'poppy-cat',
    });

    expect(result).to.deep.equal(null);
  });

  it('Should return scxRisks for both source and destination when elliptic returns an address screening payload with no critical risk', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_ADDRESS_ENDPOINT)
      .reply(200, ellipticUpdatedRiskRulesAddressScreeningWithoutCriticalRisks);

    const result = await ellipticProviderIns.performAddressScreening({
      address: 'xxx',
      merchantName: 'poppy-cat',
    });

    expect(result).to.deep.equal({
      scoringResult: {
        analysed_by: {
          id: '90a8f52b-6f65-4e1d-97ea-ae573d05d8a2',
          type: 'api_key',
        },
        cluster_entities: [
          {
            name: 'Unknown',
            category: 'Unknown',
            actor_id: -4,
            is_primary_entity: true,
            is_vasp: null,
          },
        ],
        id: '264f00e9-826d-450c-bccb-6519d20cb88c',
        subject: {
          asset: 'VAL',
          hash: 'TRu37cQD1hv1Gub7qPPQdbL71FwUKZtkUy',
          type: 'address',
          blockchain: 'validity',
        },
        type: 'wallet_exposure',
        customer: {
          reference: 'aeotytafd74ds3f',
        },
        created_at: '2022-12-15T07:42:18.129Z',
        updated_at: '2022-12-16T02:58:34.369Z',
        analysed_at: '2022-12-16T02:58:34.457Z',
        process_status: 'complete',
        process_status_id: 2,
        error: null,
        team_id: '8848c662-a61b-4584-bda2-60a3ca3a3090',
        asset_tier: 'sanctions',
        risk_score: null,
        blockchain_info: {
          cluster: {
            inflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
            outflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
          },
        },
        risk_score_detail: {
          destination: null,
          source: null,
        },
        evaluation_detail: {
          source: [],
          destination: [],
        },
        contributions: {
          source: [
            {
              entities: [
                {
                  name: 'Unknown',
                  category: 'Unknown',
                  actor_id: -4,
                  is_primary_entity: true,
                  is_vasp: null,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
          destination: [
            {
              entities: [
                {
                  name: 'Unknown',
                  category: 'Unknown',
                  actor_id: -4,
                  is_primary_entity: true,
                  is_vasp: null,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
        },
        triggered_rules: [],
      },
      source: {
        scoringRisks: [
          {
            riskIndicator: 'unknown',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
      destination: {
        scoringRisks: [
          {
            riskIndicator: 'unknown',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
    });
  });

  it('Should return scxRisks for both source and destination  elliptic returns an address screening payload with critical risk', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_ADDRESS_ENDPOINT)
      .reply(200, ellipticUpdatedRiskRulesAddressScreeningWithCriticalRisks);

    const result = await ellipticProviderIns.performAddressScreening({
      address: 'xxx',
      merchantName: 'poppy-cat',
    });

    expect(result).to.deep.equal({
      scoringResult: {
        analysed_by: {
          id: '90a8f52b-6f65-4e1d-97ea-ae573d05d8a2',
          type: 'api_key',
        },
        cluster_entities: [
          {
            name: 'Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations',
            category: 'OFAC Sanctioned Entity',
            actor_id: 24042,
            is_primary_entity: true,
            is_vasp: false,
          },
        ],
        id: '6eade13e-23d7-40b1-a6f9-091920fc9047',
        subject: {
          asset: 'VAL',
          hash: '0xFD8610d20aA15b7B2E3Be39B396a1bC3516c7144',
          type: 'address',
          blockchain: 'validity',
        },
        type: 'wallet_exposure',
        customer: {
          reference: 'aeotytafd74ds3f',
        },
        created_at: '2022-12-15T07:28:46.371Z',
        updated_at: '2022-12-16T03:02:20.808Z',
        analysed_at: '2022-12-16T03:02:20.924Z',
        process_status: 'complete',
        process_status_id: 2,
        error: null,
        team_id: '8848c662-a61b-4584-bda2-60a3ca3a3090',
        asset_tier: 'sanctions',
        risk_score: 10,
        blockchain_info: {
          cluster: {
            inflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
            outflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
          },
        },
        risk_score_detail: {
          destination: 10,
          source: 10,
        },
        evaluation_detail: {
          source: [
            {
              rule_id: 'ce5ca96b-69cd-4fd1-989d-e71722c3274b',
              risk_score: 10,
              matched_elements: [
                {
                  contributions: [
                    {
                      risk_triggers: {
                        is_sanctioned: true,
                      },
                      contribution_percentage: 100,
                      entity:
                        'Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations',
                      contribution_value: {
                        native: 0,
                        native_major: 0,
                        usd: 0,
                      },
                    },
                  ],
                  category: 'OFAC Sanctioned Entity',
                  contribution_percentage: 100,
                  contribution_value: {
                    native: 0,
                    native_major: 0,
                    usd: 0,
                  },
                },
              ],
              rule_name: 'Sanctioned entities - including OFAC',
            },
          ],
          destination: [
            {
              rule_id: 'ce5ca96b-69cd-4fd1-989d-e71722c3274b',
              risk_score: 10,
              matched_elements: [
                {
                  contributions: [
                    {
                      risk_triggers: {
                        is_sanctioned: true,
                      },
                      contribution_percentage: 100,
                      entity:
                        'Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations',
                      contribution_value: {
                        native: 0,
                        native_major: 0,
                        usd: 0,
                      },
                    },
                  ],
                  category: 'OFAC Sanctioned Entity',
                  contribution_percentage: 100,
                  contribution_value: {
                    native: 0,
                    native_major: 0,
                    usd: 0,
                  },
                },
              ],
              rule_name: 'Sanctioned entities - including OFAC',
            },
          ],
        },
        contributions: {
          source: [
            {
              entities: [
                {
                  name:
                    'Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations',
                  category: 'OFAC Sanctioned Entity',
                  actor_id: 24042,
                  is_primary_entity: true,
                  is_vasp: false,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
          destination: [
            {
              entities: [
                {
                  name:
                    'Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations',
                  category: 'OFAC Sanctioned Entity',
                  actor_id: 24042,
                  is_primary_entity: true,
                  is_vasp: false,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
        },
        triggered_rules: [],
      },
      source: {
        scoringRisks: [
          {
            riskIndicator: 'ofac',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
      destination: {
        scoringRisks: [
          {
            riskIndicator: 'ofac',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
    });
  });

  it('Should return valid response when merchant has ()', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_ADDRESS_ENDPOINT)
      .reply(200, ellipticUpdatedRiskRulesAddressScreeningWithoutCriticalRisks);

    const result = await ellipticProviderIns.performAddressScreening({
      address: 'xxx',
      merchantName: 'poppy-cat (Terminal 1)',
    });

    expect(result).to.deep.equal({
      scoringResult: {
        analysed_by: {
          id: '90a8f52b-6f65-4e1d-97ea-ae573d05d8a2',
          type: 'api_key',
        },
        cluster_entities: [
          {
            name: 'Unknown',
            category: 'Unknown',
            actor_id: -4,
            is_primary_entity: true,
            is_vasp: null,
          },
        ],
        id: '264f00e9-826d-450c-bccb-6519d20cb88c',
        subject: {
          asset: 'VAL',
          hash: 'TRu37cQD1hv1Gub7qPPQdbL71FwUKZtkUy',
          type: 'address',
          blockchain: 'validity',
        },
        type: 'wallet_exposure',
        customer: {
          reference: 'aeotytafd74ds3f',
        },
        created_at: '2022-12-15T07:42:18.129Z',
        updated_at: '2022-12-16T02:58:34.369Z',
        analysed_at: '2022-12-16T02:58:34.457Z',
        process_status: 'complete',
        process_status_id: 2,
        error: null,
        team_id: '8848c662-a61b-4584-bda2-60a3ca3a3090',
        asset_tier: 'sanctions',
        risk_score: null,
        blockchain_info: {
          cluster: {
            inflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
            outflow_value: {
              usd: 0,
              native: 0,
              native_major: 0,
            },
          },
        },
        risk_score_detail: {
          destination: null,
          source: null,
        },
        evaluation_detail: {
          source: [],
          destination: [],
        },
        contributions: {
          source: [
            {
              entities: [
                {
                  name: 'Unknown',
                  category: 'Unknown',
                  actor_id: -4,
                  is_primary_entity: true,
                  is_vasp: null,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
          destination: [
            {
              entities: [
                {
                  name: 'Unknown',
                  category: 'Unknown',
                  actor_id: -4,
                  is_primary_entity: true,
                  is_vasp: null,
                },
              ],
              contribution_percentage: 100,
              contribution_value: {
                usd: 0,
                native: 0,
                native_major: 0,
              },
            },
          ],
        },
        triggered_rules: [],
      },
      source: {
        scoringRisks: [
          {
            riskIndicator: 'unknown',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
      destination: {
        scoringRisks: [
          {
            riskIndicator: 'unknown',
            riskPercent: 100,
          },
        ],
        scoringStatistics: {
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
        },
      },
    });
  });
});

describe('EllipticProviderV1.performTrxScreening() using mocked response taking from Elliptics', () => {
  let moxios: MockAdapter;
  let ellipticProviderIns: EllipticProviderV1;

  beforeEach(() => {
    moxios = new MockAdapter(dummyEllipticAxiosInstance);
    ellipticProviderIns = new EllipticProviderV1(
      getConfig(),
      getLogger(getConfig()),
      dummySlackInstance
    );
  });

  afterEach(() => {
    moxios.restore();
  });

  /**
   * Only checking that this method returns the 3 scx params
   * bcos the contents of each params are unit tested individually
   */
  it('Should return the scx_* params when api call to elliptic returns 200 on first try', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_TRX_ENDPOINT)
      .reply(200, ellipticTrxDestinationScreenSuccessPayloadWithOfac);

    const res = await ellipticProviderIns.performTrxScreening({
      asset: SUPPORTED_ASSETS.USDC,
      txHash:
        '0x878f141fc0d5a42f8e153222c1e5894a858dfbcb049ce5e908c275a224c8232d',
      user: 'bob',
      sendingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
      direction: TrxScreeningDirection.INCOMING,
      receivingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
    });

    console.info(JSON.stringify(res, null, 2));

    expect(res).to.exist.have.keys([
      'scx_data',
      'scx_risks',
      'scx_stats',
      'scx_provider',
    ]);
  });

  it('Should return scx_* params when api call to elliptic returns 200 on second try', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_TRX_ENDPOINT)
      .replyOnce(404, { data: { success: false } })
      .onPost(ELLIPTIC_SCREEN_TRX_ENDPOINT)
      .replyOnce(200, ellipticTrxDestinationScreenSuccessPayloadWithOfac);

    const res = await ellipticProviderIns.performTrxScreening({
      asset: SUPPORTED_ASSETS.USDC,
      txHash:
        '0x878f141fc0d5a42f8e153222c1e5894a858dfbcb049ce5e908c275a224c8232d',
      user: 'bob',
      sendingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
      direction: TrxScreeningDirection.INCOMING,
      receivingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
    });

    console.info(JSON.stringify(res, null, 2));

    expect(res).to.exist.have.keys([
      'scx_data',
      'scx_risks',
      'scx_stats',
      'scx_provider',
    ]);
  });

  it('Should return the scx_* params even when user has ()', async () => {
    moxios
      .onPost(ELLIPTIC_SCREEN_TRX_ENDPOINT)
      .reply(200, ellipticTrxDestinationScreenSuccessPayloadWithOfac);

    const res = await ellipticProviderIns.performTrxScreening({
      asset: SUPPORTED_ASSETS.USDC,
      txHash:
        '0x878f141fc0d5a42f8e153222c1e5894a858dfbcb049ce5e908c275a224c8232d',
      user: 'bob (Terminal 1)',
      sendingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
      direction: TrxScreeningDirection.INCOMING,
      receivingWalletAddress: '0xfec8a60023265364d066a1212fde3930f6ae8da7',
    });

    console.info(JSON.stringify(res, null, 2));

    expect(res).to.exist.have.keys([
      'scx_data',
      'scx_risks',
      'scx_stats',
      'scx_provider',
    ]);
  });
});
