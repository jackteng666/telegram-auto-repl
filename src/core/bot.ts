import { TelegramClientWrapper } from './telegramClient';
import { EventListener } from '../handlers/eventListener';
import { MessageHandler } from '../handlers/messageHandler';
import { MessageAnalyzer } from '../analyzers/messageAnalyzer';
import { GameAnalyzer } from '../analyzers/gameAnalyzer';
import { ReplyService } from '../services/replyService';
import { DatabaseService } from '../services/databaseService';
import { AutoBetService, BetConfig } from '../services/autoBetService';
import { BotConfig, MessageContext } from '../types';
import { logger } from '../utils/logger';

/**
 * 机器人主类
 * 协调所有模块，管理机器人的生命周期
 */
export class Bot {
  private config: BotConfig;
  private telegramClient: TelegramClientWrapper;
  private messageHandler: MessageHandler;
  private messageAnalyzer: MessageAnalyzer;
  private gameAnalyzer: GameAnalyzer;
  private replyService: ReplyService | null = null;
  private autoBetService: AutoBetService | null = null;
  private databaseService: DatabaseService;
  private eventListener: EventListener | null = null;

  constructor(config: BotConfig) {
    this.config = config;
    this.telegramClient = new TelegramClientWrapper(config);
    this.messageHandler = new MessageHandler(config);
    this.messageAnalyzer = new MessageAnalyzer();
    this.gameAnalyzer = new GameAnalyzer();
    this.databaseService = new DatabaseService(config.dbPath);

    // 设置消息回调
    this.messageHandler.setMessageCallback(this.processMessage.bind(this));
  }

  /**
   * 启动机器人
   */
  async start(): Promise<void> {
    try {
      logger.info(`正在启动 ${this.config.botName}...`);

      // 连接到 Telegram
      await this.telegramClient.connect();

      // 使用已连接的客户端初始化回复服务
      this.replyService = new ReplyService(
        this.telegramClient.getClient(),
        this.config
      );

      // 初始化自动下注服务
      const betConfig: BetConfig = {
        enabled: true,           // 启用自动下注
        bigAmount: 100,          // 上局大于3，本局下注大100
        smallAmount: 300,        // 上局小于等于3，本局下注小300
        strategy: 'follow',      // 跟随策略：上局大则本局下大，上局小则本局下小
        delayMs: 1000,           // 延迟1秒下注
      };
      this.autoBetService = new AutoBetService(
        this.telegramClient.getClient(),
        this.gameAnalyzer,
        betConfig
      );

      // 启动事件监听器
      this.eventListener = new EventListener(
        this.telegramClient.getClient(),
        this.messageHandler
      );
      this.eventListener.start();

      logger.info(`${this.config.botName} 正在运行并监听消息...`);
      logger.info(`监控群组: ${this.config.monitoredGroups.join(', ') || '所有群组'}`);
      logger.info(
        `🎲 自动下注已启用: 策略=${betConfig.strategy === 'follow' ? '跟随' : '反向'}, 大=${betConfig.bigAmount}, 小=${betConfig.smallAmount}`
      );
    } catch (error) {
      logger.error('启动机器人失败:', error);
      throw error;
    }
  }

  /**
   * 停止机器人
   */
  async stop(): Promise<void> {
    logger.info('正在停止机器人...');

    if (this.eventListener) {
      this.eventListener.stop();
    }

    await this.telegramClient.disconnect();
    this.databaseService.close();

    logger.info('机器人已成功停止');
  }

  /**
   * 处理消息
   */
  private async processMessage(context: MessageContext): Promise<void> {
    try {
      // 获取今天的日期用于统计
      const today = new Date().toISOString().split('T')[0];

      // 保存消息到数据库
      const messageId = this.databaseService.saveMessage({
        messageId: context.id,
        chatId: context.chatId,
        senderId: context.senderId,
        text: context.text,
        timestamp: context.timestamp.getTime(),
        analyzed: false,
        replied: false,
      });

      // 更新统计
      this.databaseService.updateStatistics(today, 'messages_received');

      // 先分析游戏消息
      const gameAnalysisResult = this.gameAnalyzer.analyze(context.text);

      // 如果是游戏消息，交给自动下注服务处理
      if (gameAnalysisResult.isGameMessage && this.autoBetService) {
        await this.autoBetService.handleGameMessage(
          context.chatId,
          context.text,
          gameAnalysisResult
        );
      }

      // 分析普通消息
      const analysisResult = await this.messageAnalyzer.analyze(context);

      // 更新数据库的分析结果
      this.databaseService.updateMessage(messageId, {
        analyzed: true,
      });
      this.databaseService.updateStatistics(today, 'messages_analyzed');

      logger.debug(`分析结果: ${JSON.stringify(analysisResult)}`);

      // 如果需要则发送回复
      if (analysisResult.shouldReply && this.replyService) {
        const replySent = await this.replyService.sendReply(context, analysisResult);

        if (replySent) {
          // 更新数据库
          this.databaseService.updateMessage(messageId, {
            replied: true,
            replyText: analysisResult.replyText,
          });
          this.databaseService.updateStatistics(today, 'messages_replied');
        }
      }
    } catch (error) {
      logger.error('处理消息时出错:', error);
    }
  }

  // 用于外部控制的公共方法

  /** 获取分析器实例 */
  getAnalyzer(): MessageAnalyzer {
    return this.messageAnalyzer;
  }

  /** 获取数据库服务实例 */
  getDatabase(): DatabaseService {
    return this.databaseService;
  }

  /** 获取回复服务实例 */
  getReplyService(): ReplyService | null {
    return this.replyService;
  }

  /** 检查机器人是否正在运行 */
  isRunning(): boolean {
    return this.telegramClient.isConnected();
  }
}
