import type { Logger } from "pino";
import type { Sequelize, Transaction } from "sequelize";
import type { Models } from "../db/models";
import type { Config } from "../config";

export abstract class BaseService {
  protected models: Models;
  protected logger: Logger;
  protected db: Sequelize;
  protected config: Config;

  constructor(models: Models, logger: Logger, db: Sequelize, config: Config) {
    this.models = models;
    this.logger = logger;
    this.db = db;
    this.config = config;
    this.beginTransaction = this.beginTransaction.bind(this);
  }

  protected async beginTransaction<T>(
    resolve: (trx: Transaction) => Promise<T>,
    reject?: () => Promise<void>
  ): Promise<T> {
    const transaction = await this.db.transaction();
    try {
      const result = await resolve(transaction);
      await transaction.commit();
      return result;
    } catch (err) {
      await transaction.rollback();
      await reject?.();
      throw err;
    }
  }
}
