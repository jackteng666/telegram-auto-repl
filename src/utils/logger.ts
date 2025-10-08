/** 日志级别枚举 */
export enum LogLevel {
  DEBUG = 0, // 调试
  INFO = 1,  // 信息
  WARN = 2,  // 警告
  ERROR = 3, // 错误
}

/** 日志记录器类 */
class Logger {
  private level: LogLevel;

  constructor(level: string = 'info') {
    this.level = this.parseLevel(level);
  }

  /** 解析日志级别字符串 */
  private parseLevel(level: string): LogLevel {
    const levelMap: { [key: string]: LogLevel } = {
      debug: LogLevel.DEBUG,
      info: LogLevel.INFO,
      warn: LogLevel.WARN,
      error: LogLevel.ERROR,
    };
    return levelMap[level.toLowerCase()] ?? LogLevel.INFO;
  }

  /** 输出日志 */
  private log(level: LogLevel, message: string, ...args: any[]) {
    if (level >= this.level) {
      const timestamp = new Date().toISOString();
      const levelName = LogLevel[level];
      console.log(`[${timestamp}] [${levelName}] ${message}`, ...args);
    }
  }

  /** 调试日志 */
  debug(message: string, ...args: any[]) {
    this.log(LogLevel.DEBUG, message, ...args);
  }

  /** 信息日志 */
  info(message: string, ...args: any[]) {
    this.log(LogLevel.INFO, message, ...args);
  }

  /** 警告日志 */
  warn(message: string, ...args: any[]) {
    this.log(LogLevel.WARN, message, ...args);
  }

  /** 错误日志 */
  error(message: string, ...args: any[]) {
    this.log(LogLevel.ERROR, message, ...args);
  }
}

/** 全局日志实例 */
export const logger = new Logger(process.env.LOG_LEVEL);
