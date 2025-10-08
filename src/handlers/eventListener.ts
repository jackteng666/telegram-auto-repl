import { TelegramClient } from 'telegram';
import { NewMessage, NewMessageEvent } from 'telegram/events';
import { MessageHandler } from './messageHandler';
import { logger } from '../utils/logger';

/**
 * 事件监听器
 * 监听 Telegram 事件并分发给相应的处理器
 */
export class EventListener {
  private client: TelegramClient;
  private messageHandler: MessageHandler;

  constructor(client: TelegramClient, messageHandler: MessageHandler) {
    this.client = client;
    this.messageHandler = messageHandler;
  }

  /**
   * 启动事件监听
   */
  start(): void {
    logger.info('正在启动事件监听器...');

    // 监听新消息
    this.client.addEventHandler(
      this.handleEvent.bind(this),
      new NewMessage({})
    );

    logger.info('事件监听器已成功启动');
  }

  /**
   * 处理事件
   */
  private async handleEvent(event: NewMessageEvent): Promise<void> {
    await this.messageHandler.handleNewMessage(event);
  }

  /**
   * 停止事件监听
   */
  stop(): void {
    logger.info('正在停止事件监听器...');
    // GramJS 没有直接删除所有处理器的方法
    // 需要单独跟踪并删除它们
  }
}
