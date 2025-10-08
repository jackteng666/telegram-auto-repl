import { MessageContext, AnalysisResult } from '../types';
import { logger } from '../utils/logger';

/** 分析规则接口 */
export interface AnalyzerRule {
  name: string; // 规则名称
  pattern: RegExp; // 匹配模式
  response: string | ((match: RegExpMatchArray, context: MessageContext) => string); // 回复内容
  confidence: number; // 置信度
  category?: string; // 分类
}

/**
 * 消息分析器
 * 基于规则分析消息内容，决定是否回复以及回复内容
 */
export class MessageAnalyzer {
  private rules: AnalyzerRule[] = [];

  constructor() {
    this.initializeDefaultRules();
  }

  /**
   * 初始化默认分析规则
   */
  private initializeDefaultRules(): void {
    // 添加默认分析规则
    // this.addRule({
    //   name: 'greeting',
    //   pattern: /^(hi|hello|hey|你好|嗨)/i,
    //   response: '你好！有什么我可以帮助你的吗？',
    //   confidence: 0.9,
    //   category: 'greeting',
    // });
    // this.addRule({
    //   name: 'question',
    //   pattern: /\?|？|怎么|如何|为什么|什么是/,
    //   response: (_match, context) => {
    //     return `关于"${context.text}"的问题，我需要更多信息才能回答。`;
    //   },
    //   confidence: 0.7,
    //   category: 'question',
    // });
    // this.addRule({
    //   name: 'thanks',
    //   pattern: /谢谢|thank|thx|感谢/i,
    //   response: '不客气！很高兴能帮到你。',
    //   confidence: 0.95,
    //   category: 'thanks',
    // });
    // this.addRule({
    //   name: 'help',
    //   pattern: /help|帮助|求助/i,
    //   response: '我是自动回复机器人，可以回答一些常见问题。请告诉我你需要什么帮助？',
    //   confidence: 0.85,
    //   category: 'help',
    // });
  }

  /**
   * 添加分析规则
   */
  addRule(rule: AnalyzerRule): void {
    this.rules.push(rule);
    logger.debug(`已添加分析规则: ${rule.name}`);
  }

  /**
   * 移除分析规则
   */
  removeRule(name: string): void {
    this.rules = this.rules.filter(rule => rule.name !== name);
    logger.debug(`已移除分析规则: ${name}`);
  }

  /**
   * 分析消息
   */
  async analyze(context: MessageContext): Promise<AnalysisResult> {
    logger.debug(`正在分析消息: ${context.text}`);

    // 跳过过短的消息
    if (context.text.length < 2) {
      return {
        shouldReply: false,
        confidence: 0,
        reason: '消息过短',
      };
    }

    // 检查每个规则
    for (const rule of this.rules) {
      const match = context.text.match(rule.pattern);
      if (match) {
        const replyText =
          typeof rule.response === 'function' ? rule.response(match, context) : rule.response;

        logger.info(`匹配规则: ${rule.name}，置信度 ${rule.confidence}`);

        return {
          shouldReply: true,
          replyText,
          confidence: rule.confidence,
          reason: `匹配规则: ${rule.name}`,
          category: rule.category,
        };
      }
    }

    // 没有规则匹配
    return {
      shouldReply: false,
      confidence: 0,
      reason: '没有匹配的规则',
    };
  }

  /**
   * 获取所有规则
   */
  getRules(): AnalyzerRule[] {
    return [...this.rules];
  }

  /**
   * 清除所有规则
   */
  clearRules(): void {
    this.rules = [];
    logger.info('已清除所有分析规则');
  }

  /**
   * 使用 AI 进行高级分析（可扩展集成 AI 服务）
   */
  async analyzeWithAI(context: MessageContext): Promise<AnalysisResult> {
    // TODO: 集成 Claude API 或其他 AI 服务
    // 目前回退到基于规则的分析
    logger.debug('AI 分析未实现，使用基于规则的分析');
    return this.analyze(context);
  }
}
