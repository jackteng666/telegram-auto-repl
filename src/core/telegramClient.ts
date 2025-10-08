import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import input from 'input';
import * as fs from 'fs';
import * as path from 'path';
import { BotConfig } from '../types';
import { logger } from '../utils/logger';

/**
 * Telegram 客户端包装器
 * 封装 GramJS 客户端，提供连接、断开等功能
 */
export class TelegramClientWrapper {
  private client: TelegramClient | null = null;
  private config: BotConfig;
  private session: StringSession;
  private sessionFilePath: string;

  constructor(config: BotConfig) {
    this.config = config;
    this.sessionFilePath = path.join(process.cwd(), 'data', `${config.sessionName}.session`);

    // 从文件加载会话
    const savedSession = this.loadSession();
    this.session = new StringSession(savedSession);

    if (savedSession) {
      logger.info('已加载保存的会话，无需重新登录');
    }
  }

  /**
   * 连接到 Telegram
   */
  async connect(): Promise<void> {
    try {
      logger.info('正在初始化 Telegram 客户端...');

      this.client = new TelegramClient(
        this.session,
        this.config.apiId,
        this.config.apiHash,
        {
          connectionRetries: 5,
        }
      );

      await this.client.start({
        phoneNumber: async () => this.config.phoneNumber,
        password: async () => await input.text('请输入您的密码: '),
        phoneCode: async () => await input.text('请输入您收到的验证码: '),
        onError: (err) => logger.error('认证错误:', err),
      });

      logger.info('成功连接到 Telegram');
      // 获取会话字符串
      const sessionString = String(this.client.session.save());
      logger.debug(`会话已保存`);

      // 保存会话以便将来使用
      this.saveSession(sessionString);
    } catch (error) {
      logger.error('连接 Telegram 失败:', error);
      throw error;
    }
  }

  /**
   * 断开与 Telegram 的连接
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      logger.info('已断开与 Telegram 的连接');
    }
  }

  /**
   * 获取客户端实例
   */
  getClient(): TelegramClient {
    if (!this.client) {
      throw new Error('客户端未初始化。请先调用 connect()。');
    }
    return this.client;
  }

  /**
   * 检查是否已连接
   */
  isConnected(): boolean {
    return this.client?.connected ?? false;
  }

  /**
   * 保存会话到文件
   */
  private saveSession(sessionString: string): void {
    try {
      // 确保 data 目录存在
      const dataDir = path.dirname(this.sessionFilePath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      // 保存会话到文件
      fs.writeFileSync(this.sessionFilePath, sessionString, 'utf-8');
      logger.info(`会话已保存到: ${this.sessionFilePath}`);
    } catch (error) {
      logger.error('保存会话失败:', error);
    }
  }

  /**
   * 从文件加载会话
   */
  private loadSession(): string {
    try {
      if (fs.existsSync(this.sessionFilePath)) {
        const sessionString = fs.readFileSync(this.sessionFilePath, 'utf-8');
        logger.debug('从文件加载会话成功');
        return sessionString;
      }
    } catch (error) {
      logger.warn('加载会话文件失败:', error);
    }
    return '';
  }
}
