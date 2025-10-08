import { Api } from 'telegram';

/** 机器人配置接口 */
export interface BotConfig {
  apiId: number; // Telegram API ID
  apiHash: string; // Telegram API Hash
  phoneNumber: string; // 手机号码
  sessionName: string; // 会话名称
  botName: string; // 机器人名称
  monitoredGroups: string[]; // 监控的群组列表
  replyDelayMs: number; // 回复延迟（毫秒）
  maxRepliesPerMinute: number; // 每分钟最大回复数
  dbPath: string; // 数据库路径
  logLevel: string; // 日志级别
}

/** 消息上下文接口 */
export interface MessageContext {
  id: number; // 消息 ID
  chatId: string; // 聊天 ID
  chatTitle?: string; // 聊天标题
  senderId: string; // 发送者 ID
  senderName?: string; // 发送者名称
  text: string; // 消息文本
  timestamp: Date; // 时间戳
  isReply: boolean; // 是否为回复消息
  replyToMsgId?: number; // 回复的消息 ID
}

/** 分析结果接口 */
export interface AnalysisResult {
  shouldReply: boolean; // 是否应该回复
  replyText?: string; // 回复文本
  confidence: number; // 置信度
  reason?: string; // 原因
  category?: string; // 分类
}

/** 消息记录接口 */
export interface MessageRecord {
  id?: number; // 记录 ID
  messageId: number; // 消息 ID
  chatId: string; // 聊天 ID
  senderId: string; // 发送者 ID
  text: string; // 消息文本
  timestamp: number; // 时间戳
  analyzed: boolean; // 是否已分析
  replied: boolean; // 是否已回复
  replyText?: string; // 回复文本
}

/** Telegram 消息类型 */
export type TelegramMessage = Api.Message;
/** Telegram 更新事件类型 */
export type TelegramUpdateEvent = any;
