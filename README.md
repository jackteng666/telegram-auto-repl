# Telegram Auto Reply Bot

基于 GramJS 的 Telegram 群组消息自动分析和回复机器人。

## 功能特性

- 📨 **消息接收**: 实时监听指定群组的消息
- 🧠 **智能分析**: 基于规则或 AI 的消息内容分析
- 💬 **自动回复**: 根据分析结果自动回复消息
- 💾 **数据存储**: SQLite 数据库记录消息和统计信息
- ⚡ **频率限制**: 防止发送过多消息被封禁
- 📊 **统计功能**: 记录和查询消息处理统计

## 项目结构

```
├── src/
│   ├── core/              # 核心模块
│   │   ├── bot.ts         # 机器人主类
│   │   └── telegramClient.ts  # Telegram 客户端封装
│   ├── handlers/          # 事件处理器
│   │   ├── eventListener.ts   # 事件监听器
│   │   └── messageHandler.ts  # 消息处理器
│   ├── analyzers/         # 消息分析器
│   │   └── messageAnalyzer.ts # 消息分析逻辑
│   ├── services/          # 服务层
│   │   ├── replyService.ts    # 回复服务
│   │   └── databaseService.ts # 数据库服务
│   ├── utils/             # 工具函数
│   │   ├── config.ts      # 配置加载
│   │   ├── logger.ts      # 日志工具
│   │   └── rateLimiter.ts # 频率限制器
│   ├── types/             # TypeScript 类型定义
│   │   └── index.ts
│   └── index.ts           # 应用入口
├── data/                  # 数据目录（数据库文件）
├── .env                   # 环境变量配置
└── package.json
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 到 `.env` 并填写配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 从 https://my.telegram.org/apps 获取
API_ID=your_api_id
API_HASH=your_api_hash
PHONE_NUMBER=your_phone_number

# 要监听的群组（逗号分隔的 chat ID 或用户名）
MONITORED_GROUPS=-1001234567890,@groupusername

# 回复设置
REPLY_DELAY_MS=1000
MAX_REPLIES_PER_MINUTE=10
```

### 3. 运行机器人

开发模式（热重载）：
```bash
npm run dev
```

生产模式：
```bash
npm run build
npm start
```

## 获取 API Credentials

1. 访问 https://my.telegram.org/apps
2. 使用你的手机号登录
3. 创建新应用获取 `API_ID` 和 `API_HASH`

## 获取群组 ID

有多种方法获取群组 ID：

1. **使用机器人**: 添加 @userinfobot 到群组，它会显示群组 ID
2. **使用 Web Telegram**: 在浏览器中打开群组，URL 中包含 ID
3. **程序化获取**: 运行机器人后查看日志

## 自定义分析规则

编辑 `src/analyzers/messageAnalyzer.ts` 中的 `initializeDefaultRules()` 方法：

```typescript
this.addRule({
  name: 'custom_rule',
  pattern: /关键词|keyword/i,
  response: '这是自动回复内容',
  confidence: 0.8,
  category: 'custom',
});
```

### 动态响应

可以使用函数生成动态回复：

```typescript
this.addRule({
  name: 'dynamic_reply',
  pattern: /你好，(.+)/,
  response: (match, context) => {
    return `你好 ${match[1]}！欢迎来到我们的群组。`;
  },
  confidence: 0.9,
});
```

## 集成 AI 分析

在 `src/analyzers/messageAnalyzer.ts` 的 `analyzeWithAI()` 方法中集成 AI API：

```typescript
async analyzeWithAI(context: MessageContext): Promise<AnalysisResult> {
  // 调用 Claude API、OpenAI 等
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
    },
    body: JSON.stringify({
      model: 'claude-3-sonnet-20240229',
      messages: [{ role: 'user', content: context.text }],
    }),
  });

  // 处理响应...
}
```

## 数据库查询

使用 SQLite 客户端或代码查询数据：

```typescript
const bot = new Bot(config);
const db = bot.getDatabase();

// 获取最近消息
const messages = db.getRecentMessages('chat_id', 100);

// 获取统计信息
const stats = db.getStatistics(7);

// 清理旧数据
db.cleanOldMessages(30);
```

## 安全注意事项

1. **保护 Session 文件**: Session 文件包含登录凭证，不要分享或提交到 git
2. **频率限制**: 避免发送过多消息导致账号被限制
3. **隐私保护**: 谨慎处理用户消息数据
4. **API 限制**: 遵守 Telegram API 的使用限制

## 常见问题

### Q: 首次运行需要输入验证码？
A: 是的，第一次运行需要手机验证码。之后会保存 session，无需重复验证。

### Q: 如何避免被封号？
A:
- 使用合理的回复延迟（建议 1-3 秒）
- 限制每分钟回复次数（建议 < 20）
- 避免在短时间内加入大量群组
- 不要发送垃圾内容

### Q: 支持哪些消息类型？
A: 目前主要支持文本消息。图片、视频等媒体消息可以通过扩展 `MessageHandler` 实现。

### Q: 如何部署到服务器？
A:
1. 在本地完成首次登录验证
2. 复制 session 文件到服务器
3. 使用 PM2 或 systemd 保持进程运行

```bash
# 使用 PM2
npm install -g pm2
pm2 start dist/index.js --name telegram-bot
pm2 save
pm2 startup
```

## 开发计划

- [ ] 支持多账号
- [ ] Web 管理界面
- [ ] 更多消息类型支持
- [ ] AI 集成（Claude、GPT-4）
- [ ] 定时任务功能
- [ ] 消息模板系统

## License

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！
