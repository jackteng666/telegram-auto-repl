import { Api } from 'telegram';
import { NewMessageEvent } from 'telegram/events';
import { MessageContext, BotConfig } from '../types';
import { logger } from '../utils/logger';

/**
 * 消息处理器
 * 负责处理接收到的 Telegram 消息，提取信息并调用回调
 */
export class MessageHandler {
  private config: BotConfig;
  private onMessageCallback?: (context: MessageContext) => Promise<void>;

  constructor(config: BotConfig) {
    this.config = config;
  }

  /**
   * 设置消息回调函数
   */
  setMessageCallback(callback: (context: MessageContext) => Promise<void>): void {
    this.onMessageCallback = callback;
  }

  /**
   * 处理新消息事件
   */
  async handleNewMessage(event: NewMessageEvent): Promise<void> {
    try {
      const message = event.message;

      // 跳过没有文本的消息
      if (!message.text) {
        return;
      }

      // 获取聊天信息（优先从 message 对象获取）
      let chatId: string;
      let chatTitle: string | undefined;

      // 尝试从 message 对象获取 chatId
      if (message.peerId) {
        chatId = this.getPeerIdString(message.peerId);
      } else {
        // 如果无法从 message 获取，尝试使用 getChat
        const chat = await event.getChat();
        chatId = this.getChatId(chat);
      }

      // 尝试获取聊天标题
      try {
        const chat = await event.getChat();
        chatTitle = this.getChatTitle(chat);
      } catch (e) {
        // 如果获取失败，chatTitle 保持 undefined
        chatTitle = undefined;
      }

      // 检查是否应该监控此聊天
      if (!this.shouldMonitorChat(chatId, chatTitle)) {
        logger.info(`[过滤] 忽略来自未监控聊天的消息: ${chatTitle || chatId} (ID: ${chatId})`);
        return;
      }

      logger.debug(`[通过] 监控聊天: ${chatTitle || chatId} (ID: ${chatId})`);

      // 获取发送者信息
      let senderId: string = 'unknown';
      let senderName: string | undefined;

      try {
        const sender = await event.message.getSender();
        senderId = this.getSenderId(sender);
        senderName = this.getSenderName(sender);
      } catch (e) {
        // 如果无法获取发送者，使用 fromId
        if (message.fromId) {
          senderId = this.getPeerIdString(message.fromId);
        }
      }

      // 构建消息上下文
      const context: MessageContext = {
        id: message.id,
        chatId,
        chatTitle,
        senderId,
        senderName,
        text: message.text,
        timestamp: new Date(message.date * 1000),
        isReply: !!message.replyTo,
        replyToMsgId: message.replyTo?.replyToMsgId,
      };

      logger.info(
        `${chatTitle || chatId} 中来自 ${senderName || senderId} 的新消息: ${message.text}`
      );

      // 如果设置了回调则调用
      if (this.onMessageCallback) {
        await this.onMessageCallback(context);
      }
    } catch (error) {
      logger.error('处理消息时出错:', error);
    }
  }

  /**
   * 检查是否应该监控此聊天
   */
  private shouldMonitorChat(chatId: string, chatTitle?: string): boolean {
    // 如果未配置监控群组，则监控所有消息（包括私聊）
    if (this.config.monitoredGroups.length === 0) {
      return true;
    }

    // 如果配置了监控群组，只监控列表中的群组/频道
    return this.config.monitoredGroups.some(group => {
      // 通过 ID 或用户名/标题检查
      return chatId === group || chatTitle === group || chatTitle?.includes(group);
    });
  }

  /** 获取聊天 ID */
  private getChatId(chat: any): string {
    if (chat?.id) {
      return chat.id.toString();
    }
    return 'unknown';
  }

  /** 从 PeerId 获取字符串 */
  private getPeerIdString(peerId: any): string {
    if (!peerId) return 'unknown';

    // 处理不同类型的 PeerId
    if (peerId.userId) {
      return peerId.userId.toString();
    }
    if (peerId.chatId) {
      return `-${peerId.chatId.toString()}`;
    }
    if (peerId.channelId) {
      return `-100${peerId.channelId.toString()}`;
    }

    return 'unknown';
  }

  /** 获取聊天标题 */
  private getChatTitle(chat: any): string | undefined {
    if (!chat) return undefined;
    return chat.title || chat.username || chat.firstName;
  }

  /** 获取发送者 ID */
  private getSenderId(sender: any): string {
    if (sender?.id) {
      return sender.id.toString();
    }
    return 'unknown';
  }

  /** 获取发送者名称 */
  private getSenderName(sender: any): string | undefined {
    if (sender?.firstName) {
      return sender.lastName ? `${sender.firstName} ${sender.lastName}` : sender.firstName;
    }
    return sender?.username;
  }
}
