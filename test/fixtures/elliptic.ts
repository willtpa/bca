export const ellipticAddressScreenPayloadWithUpdatedRiskRulesHasOfac = {
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  cluster_entities: [
    {
      name: "Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations",
      category: "OFAC Sanctioned Entity",
      actor_id: 24042,
      is_primary_entity: true,
      is_vasp: false,
    },
  ],
  id: "6eade13e-23d7-40b1-a6f9-091920fc9047",
  subject: {
    asset: "VAL",
    hash: "0xFD8610d20aA15b7B2E3Be39B396a1bC3516c7144",
    type: "address",
    blockchain: "validity",
  },
  type: "wallet_exposure",
  customer: {
    reference: "aeotytafd74ds3f",
  },
  created_at: "2022-12-15T07:28:46.371Z",
  updated_at: "2022-12-15T07:28:46.371Z",
  analysed_at: "2022-12-15T07:28:46.480Z",
  process_status: "complete",
  process_status_id: 2,
  error: null,
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  asset_tier: "sanctions",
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
        rule_id: "ce5ca96b-69cd-4fd1-989d-e71722c3274b",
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
                  "Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations",
                contribution_value: {
                  native: 0,
                  native_major: 0,
                  usd: 0,
                },
              },
            ],
            category: "OFAC Sanctioned Entity",
            contribution_percentage: 100,
            contribution_value: {
              native: 0,
              native_major: 0,
              usd: 0,
            },
          },
        ],
        rule_name: "Sanctioned entities - including OFAC",
      },
    ],
    destination: [
      {
        rule_id: "ce5ca96b-69cd-4fd1-989d-e71722c3274b",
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
                  "Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations",
                contribution_value: {
                  native: 0,
                  native_major: 0,
                  usd: 0,
                },
              },
            ],
            category: "OFAC Sanctioned Entity",
            contribution_percentage: 100,
            contribution_value: {
              native: 0,
              native_major: 0,
              usd: 0,
            },
          },
        ],
        rule_name: "Sanctioned entities - including OFAC",
      },
    ],
  },
  contributions: {
    source: [
      {
        entities: [
          {
            name: "Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations",
            category: "OFAC Sanctioned Entity",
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
            name: "Tornado Cash - OFAC SDN - 8 Aug / 8 Nov 2022 designations",
            category: "OFAC Sanctioned Entity",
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
};

export const ellipticAddressScreenPayloadWithUpdatedRiskRulesWithoutOfac = {
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  cluster_entities: [
    {
      name: "Unknown",
      category: "Unknown",
      actor_id: -4,
      is_primary_entity: true,
      is_vasp: null,
    },
  ],
  id: "264f00e9-826d-450c-bccb-6519d20cb88c",
  subject: {
    asset: "VAL",
    hash: "TRu37cQD1hv1Gub7qPPQdbL71FwUKZtkUy",
    type: "address",
    blockchain: "validity",
  },
  type: "wallet_exposure",
  customer: {
    reference: "aeotytafd74ds3f",
  },
  created_at: "2022-12-15T07:42:18.129Z",
  updated_at: "2022-12-15T07:42:18.129Z",
  analysed_at: "2022-12-15T07:42:18.288Z",
  process_status: "complete",
  process_status_id: 2,
  error: null,
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  asset_tier: "sanctions",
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
            name: "Unknown",
            category: "Unknown",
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
            name: "Unknown",
            category: "Unknown",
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
};

export const ellipticTrxSourceScreenSuccessPayload = {
  id: "4bd3d91a-7703-4a73-8272-2a3645282fb9",
  created_at: "2022-11-25T07:07:07.077Z",
  risk_score: null,
  analysed_at: "2022-11-25T07:07:07.225Z",
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  updated_at: "2022-11-25T07:07:07.077Z",
  evaluation_detail: [],
  error: null,
  subject: {
    blockchain: "ethereum",
    asset: "USDC",
    protocol: "ERC20",
    hash: "0xbb0a0f83abfdeba2ac8d0bdf3799a0c4a5c615228d62783f8c33ebf759b5981d",
    type: "transaction",
  },
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  blockchain_info: {
    token: {
      name: "USDC",
    },
    address: {
      has_sent: false,
      has_received: true,
    },
    transaction: {
      time: "2022-11-25T03:47:23Z",
      inputs: [
        {
          index: 152,
          labels: [
            {
              name: "Unknown",
              primary: true,
              category: "Unknown",
            },
          ],
          hash: "0x9037a94a262ef49c3c04d50102e492d5ed49680f",
          amount: {
            native: 439032200,
            native_major: 439.0322,
            usd: 438.988297,
          },
        },
      ],
      outputs: [
        {
          index: 152,
          labels: [
            {
              name: "Unknown",
              primary: true,
              category: "Unknown",
            },
          ],
          hash: "0x8634280ddfc63426c3ddcd7ae6ad2f8d36e9f2c1",
          amount: {
            native: 439032200,
            native_major: 439.0322,
            usd: 438.988297,
          },
        },
      ],
      value: {
        native: "439032200",
        native_major: "439.0322",
        usd: 438.988297,
      },
    },
    value: "439032200",
  },
  customer: {
    id: "1043ccc8-ab50-49cc-8d20-be29ca9f6988",
    reference: "cookies1",
  },
  type: "source_of_funds",
  workflow_status: "active",
  predictive: false,
  contributions: [
    {
      entities: [
        {
          name: "Uniswap V3",
          category: "Decentralised Exchange",
          actor_id: 44919,
          is_primary_entity: true,
          is_vasp: false,
        },
      ],
      contribution_percentage: 100,
      contribution_value: {
        native: 439032200,
        native_major: 439.0322,
        usd: 438.988297,
      },
    },
  ],
  analysis_meta: null,
  comments: [
    {
      body: null,
    },
  ],
  process_status: "complete",
};

export const ellipticTrxDestinationScreenSuccessPayload = {
  ...ellipticTrxSourceScreenSuccessPayload,
  type: "destination_of_funds",
};

export const ellipticTrxSourceScreenSuccessPayloadWithOfac = {
  id: "2d5433f5-ad8e-4fe6-b32d-763759a38416",
  created_at: "2022-11-25T07:55:55.362Z",
  risk_score: 10,
  analysed_at: "2022-11-25T07:55:55.485Z",
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  updated_at: "2022-11-25T07:55:55.362Z",
  evaluation_detail: [
    {
      rule_id: "fbc2a070-facc-4b8c-a76f-aef109b564eb",
      risk_score: 10,
      matched_elements: [
        {
          contributions: [
            {
              risk_triggers: {
                is_sanctioned: true,
              },
              contribution_percentage: 100,
              entity: "Yevgeniy Igorevich Polyanin - OFAC SDN - 8 Nov 2021",
              contribution_value: {
                native: 120001500000,
                native_major: 120001.5,
                usd: 120001.5,
              },
            },
          ],
          category: "OFAC Sanctioned Entity",
          contribution_percentage: 100,
          contribution_value: {
            native: 120001500000,
            native_major: 120001.5,
            usd: 120001.5,
          },
        },
      ],
      rule_name: "Sanctioned entities - Including OFAC",
      rule_history_id: "fbc2a070-facc-4b8c-a76f-aef109b564eb",
    },
    {
      rule_id: "376fa1e4-7e20-45fe-a60c-3ea6b6b2a06f",
      risk_score: 10,
      matched_elements: [
        {
          contributions: [
            {
              risk_triggers: {
                category_id: "8d39eacf-a5c0-4b38-a101-6b3120b84bf9",
                category: "OFAC Sanctioned Entity",
                is_sanctioned: true,
              },
              contribution_percentage: 100,
              entity: "Yevgeniy Igorevich Polyanin - OFAC SDN - 8 Nov 2021",
              contribution_value: {
                native: 120007500000,
                native_major: 120007.5,
                usd: 120001.5,
              },
            },
          ],
          category: "OFAC Sanctioned Entity",
          contribution_percentage: 100,
          contribution_value: {
            native: 120007500000,
            native_major: 120007.5,
            usd: 120001.5,
          },
        },
      ],
      rule_name: "Sanctioned, TF & CSAM",
      rule_history_id: "ba0f636b-7960-4712-a28c-07861ea14879",
    },
  ],
  error: null,
  subject: {
    blockchain: "ethereum",
    asset: "USDC",
    protocol: "ERC20",
    hash: "0x878f141fc0d5a42f8e153222c1e5894a858dfbcb049ce5e908c275a224c8232d",
    type: "transaction",
  },
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  blockchain_info: {
    token: {
      name: "USDC",
    },
    address: {
      has_sent: true,
      has_received: true,
    },
    transaction: {
      time: "2021-08-21T01:37:33Z",
      inputs: [
        {
          index: 151,
          labels: [
            {
              name: "Yevgeniy Igorevich Polyanin - OFAC SDN - 8 Nov 2021",
              primary: true,
              category: "OFAC Sanctioned Entity",
            },
          ],
          hash: "0xfec8a60023265364d066a1212fde3930f6ae8da7",
          amount: {
            native: 120007500000,
            native_major: 120007.5,
            usd: 120001.5,
          },
        },
      ],
      outputs: [
        {
          index: 151,
          labels: [
            {
              name: "Binance",
              primary: true,
              category: "Exchange",
            },
          ],
          hash: "0x28c6c06298d514db089934071355e5743bf21d60",
          amount: {
            native: 120001500000,
            native_major: 120001.5,
            usd: 120001.5,
          },
        },
      ],
      value: {
        native: "120001500000",
        native_major: "120001.5",
        usd: 120001.5,
      },
    },
    value: "120007500000",
  },
  customer: {
    id: "1043ccc8-ab50-49cc-8d20-be29ca9f6988",
    reference: "pop2",
  },
  type: "source_of_funds",
  workflow_status: "active",
  predictive: false,
  contributions: [
    {
      entities: [
        {
          name: "Yevgeniy Igorevich Polyanin - OFAC SDN - 8 Nov 2021",
          category: "OFAC Sanctioned Entity",
          actor_id: 40460,
          is_primary_entity: true,
          is_vasp: false,
        },
      ],
      contribution_percentage: 100,
      contribution_value: {
        native: 120001500000,
        native_major: 120001.5,
        usd: 120001.5,
      },
    },
  ],
  analysis_meta: null,
  comments: [
    {
      body: null,
    },
  ],
  process_status: "complete",
};

export const ellipticTrxDestinationScreenSuccessPayloadWithOfac = {
  id: "f0d901fd-fd0e-4407-bc08-682c83314db4",
  created_at: "2022-11-25T07:57:05.190Z",
  risk_score: null,
  analysed_at: "2022-11-25T07:57:05.317Z",
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  updated_at: "2022-11-25T07:57:05.190Z",
  evaluation_detail: [],
  error: null,
  subject: {
    blockchain: "ethereum",
    asset: "USDC",
    protocol: "ERC20",
    hash: "0x878f141fc0d5a42f8e153222c1e5894a858dfbcb049ce5e908c275a224c8232d",
    type: "transaction",
  },
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  blockchain_info: {
    token: {
      name: "USDC",
    },
    address: {
      has_sent: true,
      has_received: true,
    },
    transaction: {
      time: "2021-08-21T01:37:33Z",
      inputs: [
        {
          index: 151,
          labels: [
            {
              name: "Yevgeniy Igorevich Polyanin - OFAC SDN - 8 Nov 2021",
              primary: true,
              category: "OFAC Sanctioned Entity",
            },
          ],
          hash: "0xfec8a60023265364d066a1212fde3930f6ae8da7",
          amount: {
            native: 120007500000,
            native_major: 120007.5,
            usd: 120001.5,
          },
        },
      ],
      outputs: [
        {
          index: 151,
          labels: [
            {
              name: "Binance",
              primary: true,
              category: "Exchange",
            },
          ],
          hash: "0x28c6c06298d514db089934071355e5743bf21d60",
          amount: {
            native: 120007500000,
            native_major: 120007.5,
            usd: 120001.5,
          },
        },
      ],
      value: {
        native: "120007500000",
        native_major: "120007.5",
        usd: 120001.5,
      },
    },
    value: "120007500000",
  },
  customer: {
    id: "1043ccc8-ab50-49cc-8d20-be29ca9f6988",
    reference: "pop2",
  },
  type: "destination_of_funds",
  workflow_status: "active",
  predictive: false,
  contributions: [
    {
      entities: [
        {
          name: "Binance",
          category: "Exchange",
          actor_id: 3153,
          is_primary_entity: true,
          is_vasp: true,
        },
      ],
      contribution_percentage: 100,
      contribution_value: {
        native: 120007500000,
        native_major: 120007.5,
        usd: 120001.5,
      },
    },
  ],
  analysis_meta: null,
  comments: [
    {
      body: null,
    },
  ],
  process_status: "complete",
};

export const ellipticTrxDestinationScreenSuccessPayloadWithRisksAndMultipleEntities = {
  id: "f48198ef-970e-4fd3-9fa3-91cf550cc04c",
  created_at: "2022-11-29T02:32:58.167Z",
  risk_score: 9.92239265751612,
  analysed_at: "2022-11-29T02:32:58.305Z",
  analysed_by: {
    id: "90a8f52b-6f65-4e1d-97ea-ae573d05d8a2",
    type: "api_key",
  },
  updated_at: "2022-11-29T02:32:58.167Z",
  evaluation_detail: [
    {
      rule_id: "f2bb1f34-ec7b-4c8f-9cd0-3aed56419dc9",
      risk_score: 9.92239265751612,
      matched_elements: [
        {
          contributions: [
            {
              risk_triggers: {
                category_id: "b1488950-6c5c-4a39-b598-563c74cd832a",
                category: "Mixer",
              },
              contribution_percentage: 99.22392657516119,
              entity: "Tornado Cash - Pre-sanction - OFAC SDN - 8 Aug 2022",
              contribution_value: {
                native: 386626052842959300,
                native_major: 0.38662605284295926,
                usd: 722.0454181844585,
              },
            },
          ],
          category: "Mixer",
          contribution_percentage: 99.22392657516119,
          contribution_value: {
            native: 386626052842959300,
            native_major: 0.38662605284295926,
            usd: 722.0454181844585,
          },
        },
      ],
      rule_name: "Mixing entities - Including Tornado Cash",
      rule_history_id: "f2bb1f34-ec7b-4c8f-9cd0-3aed56419dc9",
    },
  ],
  error: null,
  subject: {
    blockchain: "ethereum",
    asset: "ETH",
    protocol: "ETH",
    hash: "0x6da320549b56ed75abbf5f927b56bfd9e0ff9b52021187be3610b5fcadeff2b3",
    type: "transaction",
  },
  team_id: "8848c662-a61b-4584-bda2-60a3ca3a3090",
  blockchain_info: {
    token: {
      name: "ETH",
    },
    address: {
      has_sent: true,
      has_received: true,
    },
    transaction: {
      time: "2022-08-11T06:08:49Z",
      inputs: [
        {
          index: 0,
          labels: [
            {
              name: "Unknown",
              primary: true,
              category: "Unknown",
            },
          ],
          hash: "0xc140fae4b644d5163b96c3b37e31656c21782c1e",
          amount: {
            native: 389650023122289660,
            native_major: 0.38965002312228963,
            usd: 727.692849,
          },
        },
      ],
      outputs: [
        {
          index: 0,
          labels: [
            {
              name: "Unknown",
              primary: true,
              category: "Unknown",
            },
          ],
          hash: "0xc7c3d5cca53a1149fd623f6e2c1ed3c71dc3a14d",
          amount: {
            native: 389650023122289660,
            native_major: 0.38965002312228963,
            usd: 727.692849,
          },
        },
      ],
      value: {
        native: "389650023122289660",
        native_major: "0.38965002312228963",
        usd: 727.692849,
      },
    },
    value: "389650023122289660",
  },
  customer: {
    id: "1043ccc8-ab50-49cc-8d20-be29ca9f6988",
    reference: "pop2",
  },
  type: "source_of_funds",
  workflow_status: "active",
  predictive: false,
  contributions: [
    {
      entities: [
        {
          name: "Tornado Cash - Pre-sanction - OFAC SDN - 8 Aug 2022",
          category: "Mixer",
          actor_id: 24042,
          is_primary_entity: true,
          is_vasp: false,
        },
      ],
      contribution_percentage: 99.22392657516119,
      contribution_value: {
        native: 386626052842959300,
        native_major: 0.38662605284295926,
        usd: 722.0454181844585,
      },
    },
    {
      entities: [
        {
          name: "Unknown",
          category: "Unknown",
          actor_id: -4,
          is_primary_entity: true,
          is_vasp: null,
        },
      ],
      contribution_percentage: 0.5291,
      contribution_value: {
        native: 2061638272340034.5,
        native_major: 0.0020616382723400344,
        usd: 3.850222864059,
      },
    },
    {
      entities: [
        {
          name: "Binance",
          category: "Exchange",
          actor_id: 3153,
          is_primary_entity: true,
          is_vasp: true,
        },
        {
          name: "Binance.sg",
          category: "Exchange",
          actor_id: 39663,
          is_primary_entity: false,
          is_vasp: true,
        },
      ],
      contribution_percentage: 0.1983469422051346,
      contribution_value: {
        native: 772858906164661.5,
        native_major: 0.0007728589061646614,
        usd: 1.4433565146369274,
      },
    },
    {
      entities: [
        {
          name: "Kraken",
          category: "Exchange",
          actor_id: 23,
          is_primary_entity: true,
          is_vasp: true,
        },
        {
          name: "Shapeshift",
          category: "Exchange",
          actor_id: 109,
          is_primary_entity: false,
          is_vasp: true,
        },
      ],
      contribution_percentage: 0.04861902527714712,
      contribution_value: {
        native: 189444043234235.6,
        native_major: 0.00018944404323423562,
        usd: 0.35379717019530205,
      },
    },
  ],
  analysis_meta: null,
  comments: [
    {
      body: null,
    },
  ],
  process_status: "complete",
};
