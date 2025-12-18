import path from "path";
import fs from "fs";
import { Logger } from "pino";
import { createObjectCsvWriter } from "csv-writer";

import WalletRepository from "../db/repos/wallet-repo";
import Mailer from "../utils/mailter";
import { AuthorizedWallet } from "../db/models/authorized-wallet";

export default class WeeklyReport {
  private logger: Logger;
  private walletRepo: WalletRepository;
  private mailer: Mailer;

  private tmpDir: string = path.join(__dirname, "../tmp");

  constructor(logger: Logger, walletRepo: WalletRepository, mailer: Mailer) {
    this.logger = logger;
    this.walletRepo = walletRepo;
    this.mailer = mailer;
  }

  /**
   * Cleanup the CSV file after sending the email
   * @param csvPath
   */
  async cleanup(csvPath: string): Promise<void> {
    try {
      fs.unlink(csvPath, (err) => {
        if (err) {
          this.logger.error(`Error deleting the file: ${err}`);
        } else {
          this.logger.info(`Successfully deleted the file: ${csvPath}`);
        }
      });
    } catch (error) {
      this.logger.error(`Error cleaning up CSV file: ${error}`);
    }
  }

  /**
   * Create temporary directory if it does not exist
   * @returns
   */
  async createTmpDirNotExist(): Promise<boolean> {
    try {
      if (!fs.existsSync(this.tmpDir)) {
        fs.mkdirSync(this.tmpDir);
        this.logger.info(`Created tmp directory at ${this.tmpDir}`);
      }
      return true;
    } catch (error) {
      this.logger.error(`Error creating tmp directory: ${error}`);
      return false;
    }
  }

  /**
   * Package the wallets into a CSV file
   * @param wallets
   * @returns
   */
  async generateCsvFromWallets(wallets: AuthorizedWallet[]): Promise<string> {
    const now = new Date();
    const formattedDate = now.toISOString().split("T")[0].replace(/-/g, ""); // YYYYMMDD format
    const csvFilePath = path.join(
      this.tmpDir,
      `new_authorized_wallets_${formattedDate}.csv`
    ); // Use tmpDir for the CSV file path

    const csvWriter = createObjectCsvWriter({
      path: csvFilePath, // Use the constructed path
      header: [
        { id: "id", title: "ID" },
        { id: "address", title: "Address" },
        { id: "entity", title: "Entity" },
        { id: "created_at", title: "Whitelisted At" },
      ],
    });
    await csvWriter.writeRecords(wallets);

    return csvFilePath;
  }

  /**
   * Start executing the job
   * @returns
   */
  async run(): Promise<void> {
    const currentTime = new Date();
    const formattedTime = currentTime
      .toLocaleString("en-SG", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
      .replace(",", "");
    this.logger.info(`Weekly report job started (${formattedTime})`);

    const tmpDirAvailable = await this.createTmpDirNotExist();
    if (!tmpDirAvailable) {
      this.logger.error("Failed to create tmp directory. Exiting job.");
      return;
    }

    const newWallets = await this.walletRepo.getWalletsCreatedPastWeek();
    if (!newWallets || newWallets.length === 0) {
      await this.mailer.sendWeeklyReportMail();
    } else {
      const csvFilePath = await this.generateCsvFromWallets(newWallets);
      await this.mailer.sendWeeklyReportMail(csvFilePath);
      await this.cleanup(csvFilePath);
    }
  }
}
