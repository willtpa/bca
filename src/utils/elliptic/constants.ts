import * as _ from 'lodash';

/**
 * This file consists of constants that are derived from Elliptic Documentation and references made from Elliptic user dashboard
 * Do not change unless specifically consulted @Ailin (Dev) and/or @Zhikai (Product)
 *
 * Commonly referenced shorthands:
 *    TF -> Terrorist Funding
 *    CSAM -> Child Sex Abuse Material
 */
import { SUPPORTED_ASSETS } from '../asset';

export const ELLIPTIC_SCREEN_ADDRESS_ENDPOINT = '/v2/wallet/synchronous';
export const ELLIPTIC_SCREEN_TRX_ENDPOINT = '/v2/analyses/synchronous';

//the regular expression matches any character that is not one of the specified characters from the original regular expression
export const ELLIPTIC_REGEX = /[^a-zA-Z0-9\-!=.:@\s+$_£&]/g;

/**
 * Dictionary of configured rules created by Compliance team
 * These rules are visible on elliptic dashboard
 * To update risk rules, please contact Elliptic and update via excel spreadsheet
 * value: Exact rule name configured on Elliptic, which will be returned in Elliptic payload
 */
export enum ELLIPTIC_CONFIGURED_RULE_NAMES {
  CRYPTO_PROHIBITED_COUNTRIES = 'Crypto prohibited countries',
  FATF = 'FATF blacklist',
  HIGH_RISK_ACTIVITIES_PERCENTAGE = 'High Risk Activities - Excluding OFAC - Percentage',
  HIGH_RISK_ACTIVITIES_BY_COMMUNITY = 'High Risk Activities - Reported by Community',
  LOW_RISK_ACTIVITIES_WITHDRAWALS = 'Low risk activities - Withdrawals',
  LOW_RISK_ACTIVITIES_DEPOSITS = 'Lower risk activities - Deposits',
  MEDIUM_RISK_ACTIVITIES = 'Medium risk activities',
  CRITICAL_RISK_EXC_OFAC = 'Critical Risk - Excluding OFAC - Binary',
  SANCTIONED_ENTITIES_INC_OFAC = 'Sanctioned entities - Including OFAC',
  TERRORISM = 'Terrorism',
  WHOLLY_SANCTIONED_ENTITIES = 'Wholly sanctioned countries',
  MIXING_ENTITIES_INC_TORNADO = 'Mixing entities - Including Tornado Cash',
  CRITICAL_HIGH_RISK = 'Critical and High Risk',
  CRITICAL_RISK = 'Critical Risk',
  SEVERE_RISK = 'Severe Risk',
  HIGH_RISK = 'High Risk',
  ELEVATED_RISK = 'Elevated Risk',
  MEDIUM_RISK = 'Medium Risk',
}

export const ELLIPTIC_CONFIGURED_RULES_FOR_CRITICAL_RISKS = [
  'Critical Risk - Excluding OFAC - Binary',
  'Sanctioned entities - Including OFAC',
  'Terrorism',
];

export const ELLIPTIC_CONFIGURED_RULES_FOR_MIXER_RISKS = [
  'Mixing entities - Including Tornado Cash',
];

export const ELLIPTIC_CONFIGURED_RULES_FOR_HIGH_RISKS = [
  'High Risk Activities - Excluding OFAC - Percentage',
];

/**
 * Dictionary of categories provided by Elliptic
 * Categories are building blocks for configuring custom rules in `ELLIPTIC_CONFIGURED_RULE_NAMES`
 * value: exact mapping of category name provided by Elliptic, they are returned in Elliptic payload
 * Full list: https://help.elliptic.co/en/articles/2658461-category-list -> Required
 */
export enum ELLIPTIC_ENTITY_CATEGORIES {
  ATM = 'ATM',
  AUTHENTICATION = 'Authentication',
  BITCOIN_FAUCET = 'Bitcoin Faucet',
  BRIDGE = 'Bridge',
  BROKER = 'Broker',
  CHARITY = 'Charity',
  COIN_SWAP_SERVICE = 'Coin Swap Service',
  CREDIT_CARD_DATA_VENDOR = 'Credit Card Data Vendor',
  CRIMINAL_ORG = 'Criminal Organization',
  CRYPTO_EXCHANGE = 'Crypto-Exchange',
  CSAM = 'Child Sexual Abuse Material Vendor',
  DARK_FORUM = 'Dark Forum',
  DARK_MARKET_CENTRALISED = 'Dark Market - Centralized',
  DARK_MARKET_DECENTRALISED = 'Dark Market - Decentralized',
  DARK_SERVICE = 'Dark Service',
  DARK_VENDOR_SHOP = 'Dark Vendor Shop',
  DATA = 'Data',
  DEFI = 'De-Fi',
  DECENTRALISED_EXCHANGE = 'Decentralized Exchange',
  EXCHANGE = 'Exchange',
  EXTORTION = 'Extortion',
  FAR_LEFT_EXTREMISM = 'Far-Left Extremism',
  FAR_RIGHT_EXTREMISM = 'Far-Right Extremism',
  FINANCIAL_SERVICES = 'Financial Services',
  GAMBLING = 'Gambling',
  HARDWARE_WALLET = 'Hardware Wallet',
  HIGH_TX_FEE = 'High Transaction Fee',
  HOSTING = 'Hosting',
  INVESTMENT_SYNDICATE = 'Investment Syndicate',
  KNOWN_CRIMINAL = 'Known Criminal',
  LAW_ENFORCEMENT = 'Law Enforcement',
  LAYER_2 = 'Layer 2',
  MALWARE = 'Malware',
  MARIJUANA_VENDOR = 'Marijuana Vendor Shop',
  MERCHANT = 'Merchant',
  MICROTX_SERVICE = 'Microtransactions Service',
  MISC_SERVICE = 'Misc Service',
  MINER = 'Miner',
  MIXER = 'Mixer',
  NEWS = 'News',
  OFAC = 'OFAC Sanctioned Entity',
  OUTSOURCING_PROVIDER = 'Outsourcing Provider',
  P2P_EXCHANGE = 'Peer to Peer Exchange',
  PHISHING = 'Phishing',
  PONZI_SCHEME = 'Ponzi Scheme',
  POLITICAL_CAMPAIGN = 'Political Campaign',
  PAYMENT_SERVICE_PROVIDER = 'Payment Services Provider',
  PRIVACY_WALLET = 'Privacy Wallet',
  RANSOMWARE = 'Ransomware',
  REPORTED_LOSS = 'Reported Loss',
  RESEARCH_CHEMICALS = 'Research Chemicals',
  SCAM = 'Scam',
  TOKEN_BLACKLIST = 'Token Blacklist', // Added in June 2025
  SHIELDED = 'Shielded',
  SOFTWARE_WALLET = 'Software Wallet',
  SOFTWARE_DEVELOPMENT = 'Software Development',
  TF = 'Terrorist Organisation',
  TRADING_PLATFORM = 'Trading Platform',
  TOKEN = 'Token',
  TOKEN_SALE = 'Token Sale',
  THIEF = 'Thief',
  USER = 'User',
  VALIDATOR = 'Validator',
  VC = 'Venture Capital',
  VPN_VENDOR = 'VPN Vendor',
  // This is inferred from Elliptic response payload...
  UNKNOWN = 'Unknown',
}

/**
 * Dictionary of elliptic subject info mapped against TripleA internal assets
 * usage: trx screening 'Subject' field
 * @link getTrxScreeningSubject
 * references:
 * 1. https://app.elliptic.co/#section/Analysis-Subject
 * 2. https://app.elliptic.co/#tag/Assets-table
 * TAG: introduce-new-asset-screening
 * TAG: introduce-new-blockchain-screening
 */
export const ELLIPTIC_SUBJECT: Record<
  SUPPORTED_ASSETS,
  { asset: string; blockchain: string; requiresOutput: boolean }
> = {
  BTC: {
    asset: 'BTC',
    blockchain: 'bitcoin',
    requiresOutput: true,
  },
  ETH: {
    asset: 'ETH',
    blockchain: 'ethereum',
    requiresOutput: false,
  },
  USDC: {
    asset: 'ERC20',
    blockchain: 'ethereum',
    requiresOutput: false,
  },
  USDC_TRC20: {
    asset: 'USDC',
    blockchain: 'tron',
    requiresOutput: true,
  },
  USDT: {
    asset: 'ERC20',
    blockchain: 'ethereum',
    requiresOutput: false,
  },
  USDT_TRC20: {
    asset: 'USDT',
    blockchain: 'tron',
    requiresOutput: true,
  },
};
