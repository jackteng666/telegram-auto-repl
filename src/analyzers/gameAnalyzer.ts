import { logger } from '../utils/logger';

/** 游戏状态 */
export enum GameState {
  WAITING = 'waiting',    // 等待开始
  STARTED = 'started',    // 已开始
  ENDED = 'ended',        // 已结束
}

/** 游戏信息 */
export interface GameInfo {
  gameId: string;         // 游戏期号（如 SL654240600423462）
  state: GameState;       // 游戏状态
  result?: number;        // 骰子结果（1-6）
  startTime?: Date;       // 开始时间
  endTime?: Date;         // 结束时间
}

/** 游戏分析结果 */
export interface GameAnalysisResult {
  isGameMessage: boolean;  // 是否为游戏消息
  gameStart?: {            // 游戏开始信息
    gameId: string;
  };
  gameEnd?: {              // 游戏结束信息
    gameId: string;
    result: number;
  };
}

/**
 * 游戏分析器
 * 解析游戏消息，识别游戏开始和结束
 */
export class GameAnalyzer {
  private currentGame: GameInfo | null = null;
  private gameHistory: Map<string, GameInfo> = new Map();

  // 正则表达式：匹配游戏开始 "期号: SL654240600423462"
  private readonly START_PATTERN = /期号:\s*([A-Z]+\d+)/;

  // 正则表达式：匹配游戏结束 "第SL654240600423462期输赢" 和 "骰子为: 6"
  private readonly END_PATTERN = /第([A-Z]+\d+)期输赢/;
  private readonly DICE_PATTERN = /骰子为:\s*(\d+)/;

  /**
   * 分析消息内容
   */
  analyze(text: string): GameAnalysisResult {
    const result: GameAnalysisResult = {
      isGameMessage: false,
    };

    // 检查是否为游戏开始消息
    const startMatch = text.match(this.START_PATTERN);
    if (startMatch) {
      const gameId = startMatch[1];
      result.isGameMessage = true;
      result.gameStart = { gameId };

      this.handleGameStart(gameId);
      logger.info(`🎮 [游戏开始] 期号: ${gameId}`);
      return result;
    }

    // 检查是否为游戏结束消息
    const endMatch = text.match(this.END_PATTERN);
    const diceMatch = text.match(this.DICE_PATTERN);

    if (endMatch && diceMatch) {
      const gameId = endMatch[1];
      const diceResult = parseInt(diceMatch[1], 10);

      if (diceResult >= 1 && diceResult <= 6) {
        result.isGameMessage = true;
        result.gameEnd = { gameId, result: diceResult };

        this.handleGameEnd(gameId, diceResult);
        logger.info(`🎯 [游戏结束] 期号: ${gameId}, 骰子结果: ${diceResult}`);
        return result;
      }
    }

    return result;
  }

  /**
   * 处理游戏开始
   */
  private handleGameStart(gameId: string): void {
    this.currentGame = {
      gameId,
      state: GameState.STARTED,
      startTime: new Date(),
    };

    logger.debug(`当前游戏: ${gameId}, 状态: 已开始`);
  }

  /**
   * 处理游戏结束
   */
  private handleGameEnd(gameId: string, result: number): void {
    if (this.currentGame && this.currentGame.gameId === gameId) {
      this.currentGame.state = GameState.ENDED;
      this.currentGame.result = result;
      this.currentGame.endTime = new Date();

      // 保存到历史记录
      this.gameHistory.set(gameId, { ...this.currentGame });

      logger.debug(`游戏 ${gameId} 结束，结果: ${result}`);

      // 清空当前游戏
      this.currentGame = null;
    } else {
      logger.warn(`收到结束消息但游戏ID不匹配: 当前=${this.currentGame?.gameId}, 收到=${gameId}`);
    }
  }

  /**
   * 获取当前游戏信息
   */
  getCurrentGame(): GameInfo | null {
    return this.currentGame;
  }

  /**
   * 检查是否有游戏正在进行
   */
  isGameInProgress(): boolean {
    return this.currentGame !== null && this.currentGame.state === GameState.STARTED;
  }

  /**
   * 获取游戏历史
   */
  getGameHistory(limit: number = 10): GameInfo[] {
    const history = Array.from(this.gameHistory.values());
    return history.slice(-limit);
  }

  /**
   * 获取最后一局游戏结果
   */
  getLastGameResult(): GameInfo | null {
    const history = Array.from(this.gameHistory.values());
    return history.length > 0 ? history[history.length - 1] : null;
  }
}
