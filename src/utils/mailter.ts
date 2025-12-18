import nodemailer from "nodemailer";
import { Config } from "../config";
import { Logger } from "pino";
import { Options } from "nodemailer/lib/mailer";

export default class Mailer {
  private transporter: nodemailer.Transporter;
  private logger: Logger;

  private sendFrom: string;
  private sendTo: string[];

  constructor(configs: Config, logger: Logger) {
    const authRequired =
      process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test";

    let authOptions = {};
    if (authRequired) {
      authOptions = {
        user: configs.mailer.auth.user,
        pass: configs.mailer.auth.pass,
      };
    }
    this.transporter = nodemailer.createTransport({
      host: configs.mailer.host,
      port: configs.mailer.port,
      secure: authRequired,
      auth: authOptions,
    });

    this.sendFrom = configs.mailer.whitelist_report.from;
    this.sendTo = configs.mailer.whitelist_report.to;

    this.logger = logger;
  }

  /**
   * Send weekly report email
   * @param to - Recipient email address
   * @param pathToAttachment - Path to the CSV file to attach
   */
  async sendWeeklyReportMail(pathToAttachment?: string): Promise<void> {
    try {
      let mailOptions: Options = {
        from: this.sendFrom || "noreply@triple-a.io",
        to: this.sendTo.join(","),
        subject: "[Weekly Report] Newly whitelisted crypto wallets",
        text: "This is your weekly report.",
        attachments: [],
      };

      if (pathToAttachment) {
        mailOptions.text =
          "Please find the attached CSV file for the newly whitelisted wallets.";
        mailOptions.attachments = [
          {
            path: pathToAttachment,
          },
        ];
      } else {
        mailOptions.text = "There is no new whitelisted wallets this week.";
      }
      await this.transporter.sendMail(mailOptions);
      this.logger.info("Successfully sent weekly report email");
    } catch (error) {
      this.logger.error(`Error sending email: ${error}`);
    }
  }
}
