import { Options } from "sequelize";
import { LoggerOptions } from "pino";

export const pinoCommonSettings: LoggerOptions = {
  timestamp: () => `,"time":"${new Date(Date.now()).toISOString()}"`,
  formatters: {
    level(label: any, _number: any) {
      return { level: label };
    },
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.body.client_secret",
      "err.config.auth.*",
      "config.auth.*",
    ],
  },
};

export const dbCommonSettings: Options = {
  dialect: "postgres",
  dialectOptions: {
    supportBigNumbers: true,
    bigNumberStrings: false,
  },
};
