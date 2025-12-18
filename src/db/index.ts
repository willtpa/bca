import path from "path";
import fs from "fs";
import * as tls from "tls";

import { Sequelize } from "sequelize";
import { Config } from "../config";
import { Logger } from "pino";

export const initializeDatabase = (
  logger: Logger,
  config: Config
): Sequelize => {
  try {
    const dbSSLRequired =
      process.env.NODE_ENV !== "test" && process.env.NODE_ENV !== "development";
    let rdsCa;
    if (dbSSLRequired) {
      rdsCa = fs
        .readFileSync(path.resolve(__dirname, "../config/global-bundle.pem"))
        .toString();
    }

    const db = new Sequelize(
      config.db.database,
      config.db.username,
      config.db.password,
      {
        host: config.db.host,
        port: config.db.port,
        dialect: "postgres",
        logging: false,
        schema: config.db.schema,
        dialectOptions: {
          ...(dbSSLRequired
            ? {
                ssl: {
                  require: true,
                  rejectUnauthorized: true,
                  ca: [rdsCa],
                  checkServerIdentity: (
                    host: string,
                    cert: tls.PeerCertificate
                  ) => {
                    const error = tls.checkServerIdentity(host, cert);
                    if (
                      error &&
                      !cert.subject.CN.endsWith(".rds.amazonaws.com")
                    ) {
                      return error;
                    }
                  },
                },
              }
            : {}),
        },
        retry: {
          max: 5,
          match: [
            /SequelizeConnectionError/,
            /SequelizeConnectionRefusedError/,
            /SequelizeHostNotFoundError/,
            /SequelizeHostNotReachableError/,
            /SequelizeInvalidConnectionError/,
            /SequelizeConnectionTimedOutError/,
            /TimeoutError/,
            /SequelizeDatabaseError/,
          ],
        },
      }
    );
    db.authenticate()
      .then(() => {
        logger.info("Database connection has been established successfully.");
      })
      .catch((error) => {
        logger.error({ err: error }, "Unable to connect to the database");
        process.exit(1); // Exit the process if the DB connection fails
      });
    return db;
  } catch (error) {
    logger.error({ err: error }, "Error initializing database connection");
    throw error;
  }
};
