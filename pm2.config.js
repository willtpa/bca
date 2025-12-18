"use strict";

/* eslint @typescript-eslint/no-var-requires: "off" */
const path = require("path");
require("dotenv").config();

module.exports = {
  apps: [
    {
      name: "triplea-blockchain-analysis-api",
      script: path.resolve(__dirname, "dist", "index.js"),
    },
    // {
    //   name: "triplea-blockchain-analysis-worker",
    //   script: path.resolve(__dirname, "dist", "workers", "index.js"),
    // },
    // {
    //   name: "triplea-blockchain-analysis-callback-receiver",
    //   script: path.resolve(__dirname, "dist", "callback-receivers", "index.js"),
    // },
    // ...(process.env.NO_JOBS
    //   ? []
    //   : [
    //     {
    //       name: "triplea-blockchain-analysis-jobs",
    //       script: path.resolve(__dirname, "dist", "jobs", "index.js"),
    //     },
    //   ]),
  ],
};
