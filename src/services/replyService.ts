import { TelegramClient } from 'telegram';
import { MessageContext, AnalysisResult, BotConfig } from '../types';
import { RateLimiter } from '../utils/rateLimiter';
import { logger } from '../utils/logger';

/**
 * 回复服务
 * 负责发送消息回复，包括频率限制和延迟控制
 */
export class ReplyService {
  private client: TelegramClient;
  private config: BotConfig;
  private rateLimiter: RateLimiter;

  constructor(client: TelegramClient, config: BotConfig) {
    this.client = client;
    this.config = config;
    this.rateLimiter = new RateLimiter(config.maxRepliesPerMinute);
  }

  /**
   * 发送回复消息
   */
  async sendReply(
    context: MessageContext,
    analysisResult: AnalysisResult
  ): Promise<boolean> {
    if (!analysisResult.shouldReply || !analysisResult.replyText) {
      logger.debug('跳过回复 - 分析结果建议不需要回复');
      return false;
    }

    // 检查频率限制
    if (!this.rateLimiter.canProceed()) {
      logger.warn(
        `超过频率限制。剩余次数: ${this.rateLimiter.getRemainingCount()}`
      );
      return false;
    }

    try {
      // 添加延迟使回复显得更自然
      if (this.config.replyDelayMs > 0) {
        await this.delay(this.config.replyDelayMs);
      }

      // 发送回复
      await this.client.sendMessage(context.chatId, {
        message: analysisResult.replyText,
        replyTo: context.id,
      });

      logger.info(
        `已向 ${context.chatTitle || context.chatId} 中的消息 ${context.id} 发送回复`
      );
      logger.debug(`回复内容: ${analysisResult.replyText}`);

      return true;
    } catch (error) {
      logger.error('发送回复失败:', error);
      return false;
    }
  }

  /**
   * 发送普通消息
   */
  async sendMessage(chatId: string, text: string): Promise<boolean> {
    try {
      await this.client.sendMessage(chatId, {
        message: text,
      });

      logger.info(`已向聊天 ${chatId} 发送消息`);
      return true;
    } catch (error) {
      logger.error('发送消息失败:', error);
      return false;
    }
  }

  /**
   * 获取频率限制状态
   */
  getRateLimitStatus(): {
    remaining: number;
    resetTime: number;
  } {
    return {
      remaining: this.rateLimiter.getRemainingCount(),
      resetTime: this.rateLimiter.getResetTime(),
    };
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
