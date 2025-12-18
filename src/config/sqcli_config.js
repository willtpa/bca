"use strict";

const fs = require("fs");
const path = require("path");
const tls = require("tls");

// load .env
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const defaultEnv = process.env.NODE_ENV || "development";

const customLogger = (msg) => {
  console.log(`[SEQUELIZE CLI] ${msg}`);
  return msg; // Return the message to maintain compatibility
};

// NOTE: Currently there is no seperated env file for different environments in this service
const config = (env = defaultEnv) => {
  console.log("The env while loading config: ", env);
  // for RDS CA verification
  let rdsCa;
  if (defaultEnv !== "development") {
    rdsCa = fs
      .readFileSync(path.resolve(__dirname, "./global-bundle.pem"))
      .toString();
  }

  let enableSSL = true; // eanble SSL by default
  if (["false", "0", "no"].includes(process.env.DB_SSL_ENABLED)) {
    enableSSL = false;
  }

  return {
    [env]: {
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      schema: process.env.DB_SCHEMA || "triplea_blockchain_analysis",
      dialect: process.env.NODE_ENV === "test" ? "sqlite" : "postgres",
      dump: process.env.DB_DUMP === "true",
      logging: customLogger,
      benchmark: true,
      dialectOptions: {
        connectTimeout: 10000,
        // Enable verbose logging at the driver level
        debug: true,
        ...(enableSSL
          ? {
              ssl: {
                require: true,
                rejectUnauthorized: true,
                ca: [rdsCa],
                checkServerIdentity: (host, cert) => {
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
    },
  };
};

/**
console.log(
  "sqcli_config.js: ",
  (() => {
    const configData = config();
    const sanitizedConfig = {};

    // Iterate over all environments and remove sensitive fields
    for (const [env, envConfig] of Object.entries(configData)) {
      sanitizedConfig[env] = { ...envConfig };
      delete sanitizedConfig[env].password; // Remove the password field
    }

    return sanitizedConfig; // Log only the sanitized configuration
  })()
);
 */
module.exports = config;
