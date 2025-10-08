import Database from 'better-sqlite3';
import { MessageRecord } from '../types';
import { logger } from '../utils/logger';

/**
 * 数据库服务
 * 提供消息存储、统计记录等数据库操作
 */
export class DatabaseService {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.initialize();
    logger.info(`数据库已初始化: ${dbPath}`);
  }

  /**
   * 初始化数据库表结构
   */
  private initialize(): void {
    // 创建消息表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message_id INTEGER NOT NULL,
        chat_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        text TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        analyzed BOOLEAN DEFAULT 0,
        replied BOOLEAN DEFAULT 0,
        reply_text TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 创建索引以提高查询性能
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
      CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
      CREATE INDEX IF NOT EXISTS idx_messages_analyzed ON messages(analyzed);
    `);

    // 创建统计表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS statistics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        messages_received INTEGER DEFAULT 0,
        messages_analyzed INTEGER DEFAULT 0,
        messages_replied INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(date)
      )
    `);

    logger.debug('数据库表已创建/验证');
  }

  /**
   * 保存消息记录
   */
  saveMessage(record: Omit<MessageRecord, 'id'>): number {
    const stmt = this.db.prepare(`
      INSERT INTO messages (message_id, chat_id, sender_id, text, timestamp, analyzed, replied, reply_text)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      record.messageId,
      record.chatId,
      record.senderId,
      record.text,
      record.timestamp,
      record.analyzed ? 1 : 0,
      record.replied ? 1 : 0,
      record.replyText || null
    );

    return result.lastInsertRowid as number;
  }

  /**
   * 更新消息记录
   */
  updateMessage(id: number, updates: Partial<MessageRecord>): void {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.analyzed !== undefined) {
      fields.push('analyzed = ?');
      values.push(updates.analyzed ? 1 : 0);
    }

    if (updates.replied !== undefined) {
      fields.push('replied = ?');
      values.push(updates.replied ? 1 : 0);
    }

    if (updates.replyText !== undefined) {
      fields.push('reply_text = ?');
      values.push(updates.replyText);
    }

    if (fields.length === 0) return;

    values.push(id);
    const stmt = this.db.prepare(`
      UPDATE messages SET ${fields.join(', ')} WHERE id = ?
    `);
    stmt.run(...values);
  }

  /**
   * 根据 ID 获取消息
   */
  getMessageById(id: number): MessageRecord | undefined {
    const stmt = this.db.prepare('SELECT * FROM messages WHERE id = ?');
    return stmt.get(id) as MessageRecord | undefined;
  }

  /**
   * 获取最近的消息
   */
  getRecentMessages(chatId: string, limit: number = 100): MessageRecord[] {
    const stmt = this.db.prepare(`
      SELECT * FROM messages
      WHERE chat_id = ?
      ORDER BY timestamp DESC
      LIMIT ?
    `);
    return stmt.all(chatId, limit) as MessageRecord[];
  }

  /**
   * 获取未分析的消息
   */
  getUnanalyzedMessages(limit: number = 50): MessageRecord[] {
    const stmt = this.db.prepare(`
      SELECT * FROM messages
      WHERE analyzed = 0
      ORDER BY timestamp ASC
      LIMIT ?
    `);
    return stmt.all(limit) as MessageRecord[];
  }

  /**
   * 更新统计数据
   */
  updateStatistics(date: string, field: 'messages_received' | 'messages_analyzed' | 'messages_replied'): void {
    const stmt = this.db.prepare(`
      INSERT INTO statistics (date, ${field})
      VALUES (?, 1)
      ON CONFLICT(date) DO UPDATE SET ${field} = ${field} + 1
    `);
    stmt.run(date);
  }

  /**
   * 获取统计数据
   */
  getStatistics(days: number = 7): any[] {
    const stmt = this.db.prepare(`
      SELECT * FROM statistics
      ORDER BY date DESC
      LIMIT ?
    `);
    return stmt.all(days);
  }

  /**
   * 关闭数据库连接
   */
  close(): void {
    this.db.close();
    logger.info('数据库连接已关闭');
  }

  /**
   * 获取聊天中的消息数量
   */
  getMessageCountByChat(chatId: string): number {
    const stmt = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE chat_id = ?');
    const result = stmt.get(chatId) as { count: number };
    return result.count;
  }

  /**
   * 清理旧消息（维护用）
   */
  cleanOldMessages(daysToKeep: number = 30): number {
    const cutoffTimestamp = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
    const stmt = this.db.prepare('DELETE FROM messages WHERE timestamp < ?');
    const result = stmt.run(cutoffTimestamp);
    logger.info(`已清理 ${result.changes} 条旧消息`);
    return result.changes;
  }
}
