import path from 'path';

import { dbCommonSettings, pinoCommonSettings } from './common';
import { Config } from '../types/config';
import { RuleType } from '../types/services/score';

if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
}

const config: Config = {
  api: {
    prefix: '/api',
    corsAllowedOrigins: ['https://triplea-technologies.stoplight.io'],
    oauthServer: 'http://localhost:10001/api/v2',
  },
  db: {
    username: process.env.DB_USER || 'triplea',
    password: process.env.DB_PASSWORD || 'abcdefg',
    database: process.env.DB_NAME || 'admin',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    schema: process.env.DB_SCHEMA || 'triplea_blockchain_analysis',
    ...dbCommonSettings,
    //logging: false,
  },
  elliptic: {
    baseUrl: 'https://aml-api.elliptic.co',
    key: process.env.ELLIPTIC_API_KEY || 'inject-from-env-file',
    secret: process.env.ELLIPTIC_API_SECRET || 'inject-from-env-file',
    riskThreshold: {
      [RuleType.SevereRisk]: {
        hop0: {
          percentage: 100,
          baseAmount: 0,
        },
        hop1: {
          percentage: 5,
          baseAmount: 10,
        },
        hop2: {
          percentage: 15,
          baseAmount: 20,
        },
      },
      [RuleType.HighRisk]: {
        hop0: {
          percentage: 100,
          baseAmount: 0,
        },
        hop1: {
          percentage: 15,
          baseAmount: 20,
        },
        hop2: {
          percentage: 50,
          baseAmount: 20,
        },
      },
      [RuleType.ElevatedRisk]: {
        hop0: {
          percentage: 100,
          baseAmount: 0,
        },
        hop1: {
          percentage: 25,
          baseAmount: 20,
        },
        hop2: {
          percentage: 50,
          baseAmount: 50,
        },
      },
      [RuleType.MediumRisk]: {
        hop0: {
          percentage: 100,
          baseAmount: 0,
        },
        hop1: {
          percentage: 50,
          baseAmount: 20,
        },
        hop2: {
          percentage: 75,
          baseAmount: 100,
        },
      },
    },
  },
  slack: {
    /**
     * You can create your personal channel to traffic the errors during development
     * How to get channelId: https://feedly.helpscoutdocs.com/article/648-how-to-find-slack-channel-id
     */
    devAlertChannelId: process.env.DEV_ALERT_CHANNEL_ID || '',
    /**
     * Do not change this, provides OAuth for SlackClient to write to Slack
     */
    opsAlertChannelId: process.env.OPS_ALERT_CHANNEL_ID || '',
    token:
      process.env.SLACK_BOT_TOKEN ||
      '',
  },
  pino: {
    level: 'debug',
    ...pinoCommonSettings,
  },
  webhooks: {
    prefix: '/webhooks',
  },
  reliable_financial_orgs: [
    // Exchange
    'Binance',
    'Coinbase',
    'Kraken',
    'OKX',
    'Crypto.com',
    'Bybit',
    'Bitstamp',
    'Gate.io',
    'Bitget',
    'Bitfinex',
    'MEXC',
    'Upbit',
    'Bithumb',
    'Kucoin',
    'WhiteBIT',
    'BingX',
    'HTX (formerly Huobi)',
    'Stake Casino',
    // Software Wallet
    'Cobo',
    'Revolut',
    // "WealthSimple", -> Not yet found an identifier for WealthSimple from our data
    // Payment Service
    'MoonPay',
    'Paxos',
    // "PayPal", -> Not yet found an identifier for PayPal from our data
    // "Bitpay", -> Not yet found an identifier for Bitpay from our data
  ],
  mailer: {
    host: process.env.MAIL_HOST || 'smtp.example.com',
    port: parseInt(process.env.MAIL_PORT || '587', 10),
    auth: {
      user: process.env.MAIL_USER || '',
      pass: process.env.MAIL_USER_PASSWORD || '',
    },
    whitelist_report: {
      from: 'noreply@triple-a.io',
      to: (process.env.WHITELIST_REPORT_RECIPIENTS || '')
        .split(',')
        .map((email) => email.trim())
        .filter((email) => email.length > 0),
    },
  },
};

const configs: Record<string, Config> = {
  development: config,
  production: config,
  staging: config,
  test: config,
};

export function getConfig(): Config {
  const env = process.env.NODE_ENV;
  return configs[env as keyof typeof config];
}

export { Config };
