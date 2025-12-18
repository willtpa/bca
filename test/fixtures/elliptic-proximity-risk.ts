// Fixture data for testing proximity risk functionality

export const ellipticEvaluationWithProximityRisk = [
  {
    rule_id: 'severe-risk-rule-id',
    risk_score: 10,
    matched_elements: [
      {
        contributions: [
          {
            risk_triggers: {
              is_sanctioned: true,
            },
            contribution_percentage: 15,
            contribution_value: {
              native: 150000000,
              native_major: 150,
              usd: 150,
            },
            counterparty_percentage: 8,
            counterparty_value: {
              native: 80000000,
              native_major: 80,
              usd: 80,
            },
            indirect_percentage: 3,
            indirect_value: {
              native: 30000000,
              native_major: 30,
              usd: 30,
            },
            entity: 'Terrorism Group - OFAC SDN',
          },
        ],
        category: 'Terrorism',
        contribution_percentage: 15,
        contribution_value: {
          native: 150000000,
          native_major: 150,
          usd: 150,
        },
      },
    ],
    rule_name: 'Severe Risk',
  },
  {
    rule_id: 'high-risk-rule-id',
    risk_score: 8,
    matched_elements: [
      {
        contributions: [
          {
            risk_triggers: {
              category_id: 'ofac-category-id',
              category: 'OFAC Sanctioned Entity',
              is_sanctioned: true,
            },
            contribution_percentage: 20,
            contribution_value: {
              native: 200000000,
              native_major: 200,
              usd: 200,
            },
            counterparty_percentage: 12,
            counterparty_value: {
              native: 120000000,
              native_major: 120,
              usd: 120,
            },
            indirect_percentage: 5,
            indirect_value: {
              native: 50000000,
              native_major: 50,
              usd: 50,
            },
            entity: 'Sanctioned Entity - OFAC SDN',
          },
        ],
        category: 'OFAC Sanctioned Entity',
        contribution_percentage: 20,
        contribution_value: {
          native: 200000000,
          native_major: 200,
          usd: 200,
        },
      },
    ],
    rule_name: 'High Risk',
  },
  {
    rule_id: 'medium-risk-rule-id',
    risk_score: 5,
    matched_elements: [
      {
        contributions: [
          {
            risk_triggers: {
              category_id: 'mixer-category-id',
              category: 'Mixer',
            },
            contribution_percentage: 25,
            contribution_value: {
              native: 250000000,
              native_major: 250,
              usd: 250,
            },
            counterparty_percentage: 15,
            counterparty_value: {
              native: 150000000,
              native_major: 150,
              usd: 150,
            },
            indirect_percentage: 8,
            indirect_value: {
              native: 80000000,
              native_major: 80,
              usd: 80,
            },
            entity: 'Tornado Cash - Pre-sanction',
          },
        ],
        category: 'Coin Swap Service',
        contribution_percentage: 25,
        contribution_value: {
          native: 250000000,
          native_major: 250,
          usd: 250,
        },
      },
    ],
    rule_name: 'Medium Risk',
  },
];

export const ellipticEvaluationWithMultipleHops = [
  {
    rule_id: 'elevated-risk-rule-id',
    risk_score: 7,
    matched_elements: [
      {
        contributions: [
          {
            risk_triggers: {
              category: 'Dark Service',
            },
            contribution_percentage: 5,
            contribution_value: {
              native: 50000000,
              native_major: 50,
              usd: 50,
            },
            counterparty_percentage: 18,
            counterparty_value: {
              native: 180000000,
              native_major: 180,
              usd: 180,
            },
            indirect_percentage: 12,
            indirect_value: {
              native: 120000000,
              native_major: 120,
              usd: 120,
            },
            entity: 'Dark Market Service',
          },
        ],
        category: 'Dark Service',
        contribution_percentage: 5,
        contribution_value: {
          native: 50000000,
          native_major: 50,
          usd: 50,
        },
      },
    ],
    rule_name: 'Elevated Risk',
  },
];
