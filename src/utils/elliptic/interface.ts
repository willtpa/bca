// -------------- EllipticProvider.screenSingleSubject()
import { TrxScreeningDirection } from '../../types/services/score';
import { ELLIPTIC_ENTITY_CATEGORIES } from './constants';

export interface ellipticScreenPayloadBaseSubject {
  asset: string;
  blockchain: string;
  type: string;
  hash: string;
}

// Optional key token for ERC20 tokens (other than native ETH)
export type ellipticScreenPayloadWalletSubject = ellipticScreenPayloadBaseSubject & {
  token?: string;
};

export interface ellipticScreenWalletPayload {
  subject: ellipticScreenPayloadWalletSubject;
  type: string;
  customer_reference: string;
}

export type ellipticScreenPayloadTrxSubject = ellipticScreenPayloadBaseSubject & {
  output_type?: string;
  output_address?: string;
};

export interface ellipticScreenTrxPayload {
  subject: ellipticScreenPayloadTrxSubject;
  type: string;
  customer_reference: string;
}

export enum ELLIPTIC_PROVIDER_ERROR {
  ASSET_UNSUPPORTED_FOR_SCREENING = 'ASSET_UNSUPPORTED_FOR_SCREENING',
  BLOCKCHAIN_UNSUPPORTED_FOR_SCREENING = 'BLOCKCHAIN_UNSUPPORTED_FOR_SCREENING',
  TRX_SCREENING_INCOMPLETE = 'TRX_SCREENING_INCOMPLETE',
  UNEXPECTED_PAYLOAD = 'UNEXPECTED_PAYLOAD',
  UNEXPECTED_PROCESS_STATUS = 'UNEXPECTED_PROCESS_STATUS',
  TX_NOT_FOUND_ON_BLOCKCHAIN = 'TX_NOT_FOUND_ON_BLOCKCHAIN',
}

export class EllipticProviderError extends Error {
  constructor(name: ELLIPTIC_PROVIDER_ERROR, message: string) {
    super(message);
    this.name = name;
  }
}

export const ELLIPTIC_SCREEN_TRX_DIRECTION: Record<
  TrxScreeningDirection,
  string
> = {
  [TrxScreeningDirection.INCOMING]: 'source_of_funds',
  [TrxScreeningDirection.OUTGOING]: 'destination_of_funds',
};

export interface ellipticContribution {
  entities: Array<{
    name: string;
    category: ELLIPTIC_ENTITY_CATEGORIES;
    actor_id: number;
    is_primary_entity: boolean;
    is_vasp: boolean;
  }>;
  contribution_percentage: number;
  contribution_value: {
    native: number;
    native_major: number;
    usd: number;
  };
}

export interface ellipticEvaluationDetail {
  rule_id: string;
  risk_score: number;
  rule_name: string;
  matched_elements: Array<ellipticMatchedElements>;
}

export interface ellipticMatchedElements {
  category: string;
  contribution_percentage: number;
  contribution_value: {
    native: number;
    native_major: number;
    usd: number;
  };
  contributions: Array<{
    risk_triggers: { is_sanctioned?: boolean };
    contribution_percentage: number;
    entity?: string;
    contribution_value: {
      native: number;
      native_major: number;
      usd: number;
    };
  }>;
}

/**
 * NOTE: INTERFACE IS NOT COMPLETE
 * Only consist of things we care about for EllipticProvider.getScxStatsFromTrxScreeningResponse()
 * Refer to: https://app.elliptic.co/developers/explorer inside Response Schema for complete interface
 */
export interface ellipticScreenTrxResPayload {
  risk_score: number;
  evaluation_detail: Array<ellipticEvaluationDetail>;
  contributions: Array<ellipticContribution>;
  [key: string]: any;
}

/**
 * NOTE: INTERFACE IS NOT COMPLETE
 * Refer to: https://app.elliptic.co/developers/explorer inside Response Schema for complete interface
 */
export interface ellipticScreenAddressResPayload {
  risk_score: number;
  evaluation_detail: {
    source: Array<ellipticEvaluationDetail>;
    destination: Array<ellipticEvaluationDetail>;
  };
  contributions: {
    source: Array<ellipticContribution>;
    destination: Array<ellipticContribution>;
  };
  [key: string]: any;
}
