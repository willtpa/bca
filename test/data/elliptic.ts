const uuid = require("uuid");

export const ellipticScreeningResult = {
  analysed_by: {
    id: "b80d4b09-ab9c-413f-b7f3-13f9c7331115",
    type: "api_key",
  },
  cluster_entities: [
    {
      name: "Unknown",
      category: "Unknown",
      category_id: "00000000-0000-4000-8000-500000000001",
      actor_id: -4,
      entity_id: "00000000-0000-4000-8000-800000000001",
      is_primary_entity: true,
      is_vasp: null,
      is_after_sanction_date: false,
    },
  ],
  id: "4891df5a-9597-4421-bc2c-30e0be43003d",
  screening_id: "d36beba9-36d7-49f1-9151-af881f8efe09",
  subject: {
    asset: "holistic",
    hash: "bc1qk2lx99hhdrhtc3gelew32s3ezy48q57qq4mhve",
    type: "address",
    blockchain: "holistic",
  },
  type: "wallet_exposure",
  customer: {
    id: "b1fe4f52-ca4b-4888-a12c-5ea1a15201dd",
    reference: "Farfetch ROW",
  },
  created_at: "2025-03-24T02:14:50.096Z",
  updated_at: "2025-03-24T02:14:50.096Z",
  analysed_at: "2025-03-24T02:14:50.239Z",
  process_status: "complete",
  process_status_id: 2,
  workflow_status_id: 1,
  workflow_status: "active",
  error: null,
  team_id: "0c71a0c3-3e75-4806-b237-4c99ad9ae764",
  asset_tier: "full",
  risk_score: null,
  blockchain_info: {
    cluster: {
      inflow_value: {
        usd: 6532.695529737734,
      },
      outflow_value: {
        usd: 4575.3099999999995,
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
        contribution_percentage: 77.38375076864735,
        contribution_value: {
          usd: 5055.248286463425,
        },
        counterparty_percentage: 73.26185653219237,
        counterparty_value: {
          usd: 4785.977324304615,
        },
        entities: [
          {
            name: "Square Cash App",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 21071,
            entity_id: "720abdbb-9d21-42b2-889f-66fc49fccbfa",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 4.1218942364549775,
        indirect_value: {
          usd: 269.2709621588101,
        },
        min_number_of_hops: 1,
      },
      {
        contribution_percentage: 20.09873406095489,
        contribution_value: {
          usd: 1312.99,
        },
        counterparty_percentage: 20.09873406095489,
        counterparty_value: {
          usd: 1312.99,
        },
        entities: [
          {
            name: "Itbit",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 8,
            entity_id: "e09deb5c-5df0-4708-b885-37ed8662730b",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 0,
        indirect_value: {
          usd: 0,
        },
        min_number_of_hops: 1,
      },
      {
        contribution_percentage: 2.3396145544721176,
        contribution_value: {
          usd: 152.84000000000003,
        },
        counterparty_percentage: 2.3396145544721176,
        counterparty_value: {
          usd: 152.84000000000003,
        },
        entities: [
          {
            name: "Uphold (Formerly Bitreserve)",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 909,
            entity_id: "39076482-41e9-466b-a793-0077f3ad0e9a",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 0,
        indirect_value: {
          usd: 0,
        },
        min_number_of_hops: 1,
      },
      {
        contribution_percentage: 0.1625,
        contribution_value: {
          usd: 10.6156375,
        },
        counterparty_percentage: 0,
        counterparty_value: {
          usd: 0,
        },
        entities: [
          {
            name: "Unknown",
            category: "Unknown",
            category_id: "00000000-0000-4000-8000-500000000001",
            actor_id: -4,
            entity_id: "00000000-0000-4000-8000-800000000001",
            is_primary_entity: true,
            is_vasp: null,
          },
        ],
        is_screened_address: true,
        indirect_percentage: 0,
        indirect_value: {
          usd: 0,
        },
        min_number_of_hops: 0,
      },
      {
        contribution_percentage: 0.015332186910607852,
        contribution_value: {
          usd: 1.0016057743092792,
        },
        counterparty_percentage: 0,
        counterparty_value: {
          usd: 0,
        },
        entities: [
          {
            name: "Coinbase",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 30,
            entity_id: "3a4b889a-3379-4c8b-a511-8f613b47e1a4",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 0.015332186910607852,
        indirect_value: {
          usd: 1.0016057743092792,
        },
        min_number_of_hops: 6,
      },
    ],
    destination: [
      {
        contribution_percentage: 89.06544037453199,
        contribution_value: {
          usd: 4075.0199999999995,
        },
        counterparty_percentage: 89.06544037453199,
        counterparty_value: {
          usd: 4075.0199999999995,
        },
        entities: [
          {
            name: "Bybit",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 23354,
            entity_id: "bddde8b7-7154-4703-a1b3-502c146e4e67",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 0,
        indirect_value: {
          usd: 0,
        },
        min_number_of_hops: 1,
      },
      {
        contribution_percentage: 10.934559625468,
        contribution_value: {
          usd: 500.28999999999996,
        },
        counterparty_percentage: 10.934559625468001,
        counterparty_value: {
          usd: 500.28999999999996,
        },
        entities: [
          {
            name: "Kucoin",
            category: "Exchange",
            category_id: "0a52f7a2-5da8-4256-b230-df0da6f8449b",
            actor_id: 11620,
            entity_id: "e54292da-2d2c-4c5e-b681-88b24a69d751",
            is_primary_entity: true,
            is_vasp: true,
          },
        ],
        is_screened_address: false,
        indirect_percentage: 0,
        indirect_value: {
          usd: 0,
        },
        min_number_of_hops: 1,
      },
    ],
  },
  triggered_rules: [],
  changes: {},
  screening_source: "sync",
  detected_behaviors: [],
};

/**
 * Generate a new elliptic screening result with the given category and organization.
 * @param category
 * @param organization
 * @returns
 */
export function genEllipticScreeningResult(
  category: string,
  organization: string,
  id?: string
): typeof ellipticScreeningResult {
  return {
    ...ellipticScreeningResult,
    id: id || uuid.v4(),
    cluster_entities: [
      {
        ...ellipticScreeningResult.cluster_entities[0],
        name: organization,
        category,
      },
    ],
  };
}
