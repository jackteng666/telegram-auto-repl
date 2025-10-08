import dotenv from 'dotenv';
import { BotConfig } from '../types';

dotenv.config();

/**
 * 加载配置
 * 从环境变量中读取并构建机器人配置
 */
export function loadConfig(): BotConfig {
  const apiId = parseInt(process.env.API_ID || '0', 10);
  const apiHash = process.env.API_HASH || '';
  const phoneNumber = process.env.PHONE_NUMBER || '';

  // 检查必需的环境变量
  if (!apiId || !apiHash || !phoneNumber) {
    throw new Error('缺少必需的环境变量: API_ID, API_HASH 或 PHONE_NUMBER');
  }

  // 解析监控的群组列表
  const monitoredGroups = process.env.MONITORED_GROUPS
    ? process.env.MONITORED_GROUPS.split(',').map(g => g.trim())
    : [];

  return {
    apiId,
    apiHash,
    phoneNumber,
    sessionName: process.env.SESSION_NAME || 'telegram_session',
    botName: process.env.BOT_NAME || 'AutoReplyBot',
    monitoredGroups,
    replyDelayMs: parseInt(process.env.REPLY_DELAY_MS || '1000', 10),
    maxRepliesPerMinute: parseInt(process.env.MAX_REPLIES_PER_MINUTE || '10', 10),
    dbPath: process.env.DB_PATH || './data/bot.db',
    logLevel: process.env.LOG_LEVEL || 'info',
  };
}
