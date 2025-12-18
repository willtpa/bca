import { SUPPORTED_ASSETS } from '../../utils/asset';

export enum TrxScreeningDirection {
  INCOMING = 'incoming', // incoming = source_of_fund
  OUTGOING = 'outgoing', // outgoing = destination_of_fund
}

/**
 * value: maps directly to id on provider table in DB
 */
export enum ScoringProviders {
  SCORECHAIN = 4,
  ELLIPTIC = 5,
}

/**
 * enum list of the scoring status
 */
export enum ScoringStatus {
  NO_SCORE = 'no-score',
  GOOD = 'good',
  BAD = 'bad',
}

/**
 * enum list of the scoring type
 */
export enum ScoringType {
  NONE = 'none',
  MEMPOOL = 'mempool',
  BLOCK = 'block',
  STATUS = 'status',
  WALLET = 'wallet',
}

/**
 * enum list of the transactions
 */
export enum TransactionType {
  PAYMENT = 'payment',
  PAYOUT = 'payout',
}

/**
 * risk rules type: short version of rule names from elliptic (for easy mapping)
 */
export enum RuleType {
  SevereRisk = 'severeRisk',
  HighRisk = 'highRisk',
  ElevatedRisk = 'elevatedRisk',
  MediumRisk = 'mediumRisk',
}

export interface scxRisk {
  riskIndicator: string;
  riskPercent: number;
}

export interface scxStats {
  nonTolerantRiskPercentage: number;
  nonTolerantRiskBaseAmount: number;
  criticalRiskPercentage: number;
  criticalRiskBaseAmount: number;
  highRiskPercentage: number;
  highRiskBaseAmount: number;
  mixerPercentage: number;
  mixerBaseAmount: number;
  top: scxStatsTop;
}

export interface scxStatsV2 {
  criticalRiskPercentage: number;
  criticalRiskBaseAmount: number;
  criticalRiskScore: number;
  criticalHighRiskPercentage: number;
  criticalHighRiskBaseAmount: number;
  criticalHighRiskScore: number;
  top: scxStatsTopWithRiskScore;
}

export type RiskStats = {
  percentage: number;
  baseAmount: number;
};

export type RiskStatsWithMetadata = RiskStatsWithHops & {
  categories: string[]; // risk categories
  type: string; // rule type
  name: string; // rule name
  score: number; // risk score
};

export type RiskStatsWithHops = {
  hop0: RiskStats;
  hop1: RiskStats;
  hop2: RiskStats;
};

export type ProximityRisk = {
  proximityRisk: Record<RuleType, RiskStatsWithMetadata>;
};

export type TopProximityRisk = Partial<Record<RuleType, RiskStatsWithMetadata>>;

export type ScxStatsV3 = scxStatsV2 &
  ProximityRisk & { topProximityRisk: TopProximityRisk };

/**
 * Subset of the scx_stats which stores the top percentage amount values only based on the AML Policy Risk Table
 */
export interface scxStatsTop {
  type: string;
  name: string;
  percentage: number;
  baseAmount: number;
}

// Define the modified scxStatsTopWithRiskScore interface
export interface scxStatsTopWithRiskScore extends scxStatsTop {
  riskScore: number;
}

/**
 * This is an subset of columns in opsp_addrs and address_subscribe tables
 * which records all scoring related data
 * Note on current implementation:
 *   - Spelling convention follows database column name
 *   - Changes here will be passed to `triplea-api` prior to being written to DB
 */
export interface scxParamsFromProvider {
  scx_data: Record<string, any>;
  scx_risks: Array<scxRisk>;
  scx_stats: scxStats | scxStatsV2;
}

export type scxParams = scxParamsFromProvider & {
  scx_provider: ScoringProviders;
};

export interface addressScoringParams {
  scoringResult: Record<string, any>;
  source: {
    scoringRisks: Array<scxRisk>;
    scoringStatistics: scxStats | scxStatsV2 | ScxStatsV3;
  };
  destination: {
    scoringRisks: Array<scxRisk>;
    scoringStatistics: scxStats | scxStatsV2 | ScxStatsV3;
  };
}

export interface addressScreeningDataFromProvider {
  scoringData: addressScoringParams | null;
  scoringStatistics: scxStats | scxStatsV2 | ScxStatsV3 | null;
  scoringStatus: ScoringStatus;
  scoringType: ScoringType;
  scoring: number | 0;
  version: string | 'v0';
  badTransactionReason?: string; // Optional field for bad transactions
}

/**
 * payout request params
 */
export interface payoutScreeningRequest {
  merchantName: string;
  receivingWalletAddress: string;
  payoutReferenceNumber: string;
  payoutBaseAmount: number;
}

/**
 * payment request params
 */
export interface paymentScreeningRequest {
  merchantName: string;
  sendingWalletAddress: string;
  paymentReferenceNumber: string;
  paymentBaseAmount: number;
}

/**
 * wallet address screening request
 */
export interface addressScreeningRequest {
  merchantName: string;
  address: string;
  reference: string;
  baseAmount: number;
  transactionType: TransactionType;
}

export interface scoreSrvcPerformFullScreening {
  scoreDetails: { elliptic: addressScreeningDataFromProvider };
}

export type ProximityRiskScoring = RiskStatsWithHops & {
  status: ScoringStatus;
  type: ScoringType;
  score: number | 0;
  badTransactionReason: string;
  categories: string[];
};

export type FullScreeningResult = {
  scoreDetails: {
    elliptic: addressScreeningDataFromProvider & {
      proximityRiskScoring: ProximityRiskScoring;
    };
  };
};

export type ScreeeningResponse =
  | scoreSrvcPerformFullScreening
  | FullScreeningResult;
