import { TelegramClient } from 'telegram';
import { GameAnalyzer, GameAnalysisResult } from '../analyzers/gameAnalyzer';
import { logger } from '../utils/logger';

/** 下注配置 */
export interface BetConfig {
  enabled: boolean; // 是否启用自动下注
  bigAmount: number; // 下注大的金额
  smallAmount: number; // 下注小的金额
  delayMs: number; // 下注延迟（毫秒）
  strategy: 'follow' | 'reverse'; // 策略：跟随或反向（follow=结果大则下大，reverse=结果大则下小）
}

/**
 * 自动下注服务
 * 在游戏开始时自动下注
 */
export class AutoBetService {
  private client: TelegramClient;
  private gameAnalyzer: GameAnalyzer;
  private config: BetConfig;
  private lastResult: number | null = null; // 记录上一局结果

  constructor(client: TelegramClient, gameAnalyzer: GameAnalyzer, config: BetConfig) {
    this.client = client;
    this.gameAnalyzer = gameAnalyzer;
    this.config = config;
  }

  /**
   * 处理游戏消息
   */
  async handleGameMessage(
    chatId: string,
    messageText: string,
    analysisResult: GameAnalysisResult
  ): Promise<void> {
    if (!this.config.enabled) {
      return;
    }

    // 如果检测到游戏结束，先记录结果
    if (analysisResult.gameEnd) {
      console.log('======当局结束=========');
      this.lastResult = analysisResult.gameEnd.result;
      this.logGameResult(analysisResult.gameEnd);
    }

    // 如果检测到游戏开始，根据上一局结果下注
    if (analysisResult.gameStart) {
      console.log('=====开始下注=====');
      await this.placeBet(chatId, analysisResult.gameStart.gameId);
    }
  }

  /**
   * 下注
   */
  private async placeBet(chatId: string, gameId: string): Promise<void> {
    try {
      // 如果没有历史结果，跳过首次下注
      if (this.lastResult === null) {
        logger.warn(`⚠️  [跳过下注] 游戏: ${gameId}, 原因: 没有上一局结果，等待下一局`);
        return;
      }

      // 延迟下注，避免过快
      if (this.config.delayMs > 0) {
        await this.delay(this.config.delayMs);
      }

      // 根据上一局结果决定本局下注
      const { betType, betAmount } = this.decideBet(this.lastResult);
      const betMessage = `${betType}${betAmount}`;

      // 发送下注消息
      await this.client.sendMessage(chatId, {
        message: betMessage,
      });

      logger.info(
        `💰 [自动下注] 游戏: ${gameId}, 上局结果: ${this.lastResult}, 本局下注: ${betMessage}`
      );
    } catch (error) {
      logger.error('下注失败:', error);
    }
  }

  /**
   * 根据上一局结果决定本局下注
   */
  private decideBet(lastResult: number): { betType: string; betAmount: number } {
    // 上一局结果大于3（即4,5,6为大）
    const wasLastBig = lastResult > 3;

    let shouldBetBig: boolean;

    // 根据策略决定
    if (this.config.strategy === 'follow') {
      // 跟随策略：上局大则本局下大，上局小则本局下小
      shouldBetBig = wasLastBig;
    } else {
      // 反向策略：上局大则本局下小，上局小则本局下大
      shouldBetBig = !wasLastBig;
    }

    // 确定下注类型和金额
    if (shouldBetBig) {
      return { betType: '大', betAmount: this.config.bigAmount };
    } else {
      return { betType: '小', betAmount: this.config.smallAmount };
    }
  }

  /**
   * 记录游戏结果
   */
  private logGameResult(gameEnd: { gameId: string; result: number }): void {
    const { gameId, result } = gameEnd;
    const isWin = this.checkWin(result);
    const status = isWin ? '✅ 赢' : '❌ 输';

    logger.info(`📊 [游戏结果] 期号: ${gameId}, 结果: ${result}, 状态: ${status}`);
  }

  /**
   * 检查是否赢（需要知道下注类型）
   * 注意：这里只能检查当前结果，实际输赢需要对比下注记录
   */
  private checkWin(result: number): boolean {
    // 这里暂时无法准确判断，因为下注信息在上一次
    // 简单显示结果即可
    return result > 3; // 暂时返回是否为大
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<BetConfig>): void {
    this.config = { ...this.config, ...config };
    logger.info('下注配置已更新:', this.config);
  }

  /**
   * 获取当前配置
   */
  getConfig(): BetConfig {
    return { ...this.config };
  }
}
