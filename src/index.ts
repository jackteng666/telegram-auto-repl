import { Bot } from './core/bot';
import { loadConfig } from './utils/config';
import { logger } from './utils/logger';

/**
 * 主函数
 * 应用程序入口
 */
async function main() {
  try {
    // 加载配置
    const config = loadConfig();

    // 创建并启动机器人
    const bot = new Bot(config);

    // 处理优雅关闭
    process.on('SIGINT', async () => {
      logger.info('\n收到 SIGINT 信号，正在优雅关闭...');
      await bot.stop();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('\n收到 SIGTERM 信号，正在优雅关闭...');
      await bot.stop();
      process.exit(0);
    });

    // 启动机器人
    await bot.start();

    // 保持进程运行
    logger.info('按 Ctrl+C 停止机器人');

  } catch (error) {
    logger.error('致命错误:', error);
    process.exit(1);
  }
}

// 运行应用程序
main();
