import { Options } from 'sequelize';
import { LoggerOptions } from 'pino';
import { RiskStatsWithHops, RuleType } from './services/score';

export type Config = {
  api: {
    prefix: string;
    corsAllowedOrigins?: string[];
    oauthServer?: string;
  };
  db: {
    database: string;
    username: string;
    password: string;
    host: string;
    port: number;
    schema: string;
  } & Options;
  elliptic: {
    baseUrl: string;
    key: string;
    secret: string;
    riskThreshold: Record<RuleType, RiskStatsWithHops>;
  };
  pino: LoggerOptions;
  slack: {
    devAlertChannelId: string;
    opsAlertChannelId: string;
    token: string;
  };
  webhooks: {
    prefix: string;
  };
  reliable_financial_orgs: string[];
  mailer: {
    host: string;
    port: number;
    auth: {
      user: string;
      pass: string;
    };
    whitelist_report: {
      from: string;
      to: string[];
    };
  };
};
