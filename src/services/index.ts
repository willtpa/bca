import type { Logger } from "pino";
import type { Sequelize } from "sequelize";
import { Models } from "../db/models";
import { Config } from "../config";

import { ScoreV1Service } from "../v1/services/score";
import { ScoreV2Service } from "../v2/services/score";
import { EllipticProviderV1 } from "../v1/utils/elliptic";
import { EllipticProviderV2 } from "../v2/utils/elliptic";
import { SlackNotifier } from "../utils/slack";
import WalletRepository from "../db/repos/wallet-repo";

export interface Services {
  scoreV1Service: ScoreV1Service;
  scoreV2Service: ScoreV2Service;
}

export const initServices = (
  models: Models,
  logger: Logger,
  db: Sequelize,
  config: Config,
  slack: { devAlert: SlackNotifier; opsAlert: SlackNotifier },
  walletRepository: WalletRepository
): Services => {
  return {
    scoreV1Service: new ScoreV1Service(models, logger, db, config, slack, {
      elliptic: new EllipticProviderV1(config, logger, slack),
    }),
    scoreV2Service: new ScoreV2Service(
      models,
      logger,
      db,
      config,
      slack,
      {
        elliptic: new EllipticProviderV2(config, logger, slack),
      },
      walletRepository
    ),
  };
};
