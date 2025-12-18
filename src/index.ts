"use strict";

import express, { Request, Response, NextFunction } from "express";
import requestId from "express-request-id";
import pinoHttp from "pino-http";
import cors from "cors";
import { CronJob } from "cron";

import router from "./routes";
import { Models, initModels } from "./db/models";
import WalletRepository from "./db/repos/wallet-repo";
import { initControllers } from "./controllers";
import { initServices, Services } from "./services";

import { getConfig } from "./config";
import { requestContext } from "./utils/execution-context";
import { getLogger } from "./utils/logger";
import slackFactory, { SlackNotifier } from "./utils/slack";
import { initializeDatabase } from "./db";
import WeeklyReport from "./jobs/weekly-report";
import Mailer from "./utils/mailter";

const PORT = process.env.PORT || 5566;
console.log("process.pid", process.pid);

const config = getConfig();
const logger = getLogger(config);
logger.info(`NODE_ENV: ${process.env.NODE_ENV}`);

/**
function printConfig(): void {
  const sanitizedConfig = {
    ...config,
    db: {
      ...config.db,
      password: "******", // Mask the password
    },
  };

  console.log("Sanitized Config:", sanitizedConfig);
}

printConfig();
 */

try {
  /* ------------------------- Initialise slack client ------------------------ */
  const slackDevAlert: SlackNotifier = slackFactory({
    token: config.slack.token,
    url:
      "https://hooks.slack.com/services/",
    channelId: config.slack.devAlertChannelId,
  });

  const slackOpsAlert: SlackNotifier = slackFactory({
    token: config.slack.token,
    url:
      "https://hooks.slack.com/services/",
    channelId: config.slack.opsAlertChannelId,
  });
  logger.info("Completed setting up slack alerts");

  /* --------------------------- Init database conn --------------------------- */
  const db = initializeDatabase(logger, config);
  const models: Models = initModels(db);
  logger.info("Database models initialized");

  const walletRepo = new WalletRepository(models);
  logger.info("Database repositories initialized");

  /* ---------------------- Init services and controllers --------------------- */
  const services: Services = initServices(
    models,
    logger,
    db,
    config,
    {
      devAlert: slackDevAlert,
      opsAlert: slackOpsAlert,
    },
    walletRepo
  );
  const controllers = initControllers(services);

  const app = express();

  // add cors middleware
  const corsOptions = {
    origin: config.api.corsAllowedOrigins,
    optionsSuccessStatus: 200,
  };
  app.use(cors(corsOptions));

  // add x-request-id
  app.use(requestId());

  // add body-parser middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // set reqId to logs;
  app.use((req, res, next) => {
    const store = new Map();
    requestContext.run(store, () => {
      store.set("reqId", req.id.toString());
      next();
    });
  });

  // add pino-http
  app.use(
    pinoHttp({
      logger: logger,
      quietReqLogger: true,
      serializers: {
        req(req) {
          req.body = req.raw.body;
          return req;
        },
        res(res) {
          res.body = res.raw.body;
          return res;
        },
      },
      customReceivedMessage: () => {
        return "request received";
      },
      customReceivedObject: (req) => {
        return {
          req,
        };
      },
    })
  );

  // add main router
  const authRouter = router(controllers);
  authRouter.get("/ping", (_req, res) => {
    db.query(`SELECT now()`)
      .then(() => {
        res.status(200).send("pong");
      })
      .catch((err) => {
        logger.error(err);
        res.sendStatus(500);
      });
  });
  app.use(config.api.prefix, authRouter);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  app.use((err: any, _req: Request, res: Response, _: NextFunction) => {
    const status = err.status || 500;
    if (status === 500) {
      logger.error(err);
      res.status(500).json({
        message: "Internal Server Error",
      });
    } else {
      logger.info(err);
      res.status(status).json({
        message: err.message,
        errors: err.errors,
      });
    }
  });

  /* ---------------------------- Init cron jobs ----------------------------- */
  const mailer = new Mailer(config, logger);
  const weeklJob = new WeeklyReport(logger, walletRepo, mailer);
  CronJob.from({
    cronTime: "0 1 * * 1", // Run every Monday at 9:00 AM Singapore time (1:00 AM UTC)
    onTick: weeklJob.run.bind(weeklJob),
    start: true,
  });

  app.listen(PORT, () => {
    logger.info(`Listening on: 0.0.0.0:${PORT}`);
  });
} catch (error) {
  logger.error({ err: error }, "Error during application startup");
  process.exit(1);
}
