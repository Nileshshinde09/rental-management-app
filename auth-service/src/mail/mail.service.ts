import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const url = config.get<string>('SMTP_URL');
    this.transporter = url ? nodemailer.createTransport(url) : null;
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  /** Never throws: callers (password reset, verification) must not leak failures to clients. */
  async send(msg: {
    to: string;
    subject: string;
    text: string;
  }): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(
        `SMTP_URL not set, email not sent.\nTo: ${msg.to}\nSubject: ${msg.subject}\n${msg.text}`,
      );
      return true;
    }
    try {
      await this.transporter.sendMail({ from: this.from, ...msg });
      return true;
    } catch (err) {
      this.logger.error(
        `Failed to send "${msg.subject}" to ${msg.to}: ${String(err)}`,
      );
      return false;
    }
  }
}
