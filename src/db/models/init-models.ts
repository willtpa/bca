import type { Sequelize } from "sequelize";
import { AuthorizedWallet } from "./authorized-wallet";
import { CachedScreening } from "./cached-screening";
import { Models } from ".";

export function initModels(sequelize: Sequelize): Models {
  const models: Models = {
    AuthorizedWallet: AuthorizedWallet.initialize(sequelize),
    CachedScreening: CachedScreening.initialize(sequelize),
  };

  // Define the relationship
  models.CachedScreening.belongsTo(models.AuthorizedWallet, {
    foreignKey: 'wallet_id',
    as: 'wallet'
  });
  models.AuthorizedWallet.hasMany(models.CachedScreening, {
    foreignKey: 'wallet_id',
    as: 'screenings'
  });
  return models;
}
