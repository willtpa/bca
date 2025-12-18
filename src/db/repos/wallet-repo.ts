import { Op } from "sequelize";

import { Models } from "../models";
import { CachedScreening } from "../models/cached-screening";
import { AuthorizedWallet } from "../models/authorized-wallet";

class WalletRepository {
  private authorizedWalletMdl: typeof AuthorizedWallet;
  private cachedScreeningMdl: typeof CachedScreening;

  constructor(models: Models) {
    this.authorizedWalletMdl = models.AuthorizedWallet;
    this.cachedScreeningMdl = models.CachedScreening;
  }

  /**
   * Save wallet to database
   * @param address Wallet address
   * @param entity The entity that owns the wallet
   * @param whitelisted Whether the wallet is whitelisted
   * @returns
   */
  async saveWallet(address: string, entity: string, whitelisted: boolean) {
    return this.authorizedWalletMdl.create({
      address,
      entity,
      whitelisted,
    });
  }

  /**
   * Query wallet by address
   * @param address
   * @returns
   */
  async getWallet(address: string): Promise<AuthorizedWallet | null> {
    return this.authorizedWalletMdl.findOne({
      where: {
        address,
      },
      include: [
        {
          model: this.cachedScreeningMdl,
          as: "screenings",
        },
      ],
    });
  }

  /**
   * Store the screening result of a wallet
   * @param walletId Wallet ID
   * @param result The raw screening result
   * @returns
   */
  async saveScreening(walletId: number, result: object) {
    if (!walletId || walletId <= 0) {
      throw new Error(`Invalid wallet ID: ${walletId}`);
    }
    return this.cachedScreeningMdl.create({
      wallet_id: walletId,
      value: result,
    });
  }

  /**
   * Get screening result of a wallet
   * @param address
   * @returns
   */
  async getScreening(address: string): Promise<CachedScreening | null> {
    const wallet = await this.authorizedWalletMdl.findOne({
      where: {
        address,
      },
      include: [
        {
          model: this.cachedScreeningMdl,
          as: "screenings",
        },
      ],
    });
    if (!wallet || !wallet.screenings || wallet.screenings.length === 0) {
      return null;
    }
    return wallet.screenings[0];
  }

  /**
   * Query all wallets created in the past week
   * @returns
   */
  async getWalletsCreatedPastWeek(): Promise<AuthorizedWallet[]> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    return this.authorizedWalletMdl.findAll({
      where: {
        created_at: {
          [Op.gte]: oneWeekAgo,
        },
      },
    });
  }
}

export default WalletRepository;
