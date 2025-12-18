import { Sequelize } from "sequelize";
import { setupTestDb, closeTestDb } from "./sqlite-config";
import { initModels, Models } from "../src/db/models";
import { getConfig, Config } from "../src/config";
import WalletRepositry from "../src/db/repos/wallet-repo";

declare global {
  var testSequelize: Sequelize;
  var walletRepo: WalletRepositry;
  var dbModels: Models;
  var configs: Config;
}

export const mochaGlobalSetup = async (): Promise<void> => {
  const initSequelize = await setupTestDb();
  const models = initModels(initSequelize);
  const configs = getConfig();

  global.testSequelize = initSequelize;
  global.dbModels = models;
  global.walletRepo = new WalletRepositry(models);
  global.configs = configs;
};

export const mochaGlobalTeardown = async (): Promise<void> => {
  await closeTestDb();
};
