# 下注策略配置示例

## 你的需求配置 ✅

**需求**：上局结果大于3下注大100，小于等于3下注小300

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 100,       // 上局≤3时，本局下大100
  smallAmount: 300,     // 上局>3时，本局下小300
  strategy: 'reverse',  // 反向策略
  delayMs: 1000,
};
```

### 运行效果
| 上局结果 | 判断 | 本局下注 |
|---------|------|---------|
| 1, 2, 3 | ≤3 (小) | **大100** |
| 4, 5, 6 | >3 (大) | **小300** |

---

## 其他策略示例

### 策略1: 跟随上局结果

**逻辑**：上局大则本局下大，上局小则本局下小

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 100,
  smallAmount: 100,
  strategy: 'follow',   // 跟随策略
  delayMs: 1000,
};
```

| 上局结果 | 判断 | 本局下注 |
|---------|------|---------|
| 1, 2, 3 | ≤3 (小) | **小100** |
| 4, 5, 6 | >3 (大) | **大100** |

---

### 策略2: 固定下注（不看结果）

**逻辑**：每次都下同样的

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 50,
  smallAmount: 50,
  strategy: 'follow',   // 任意策略
  delayMs: 1000,
};
```

无论上局什么结果，金额都一样（但大小会根据策略变化）

---

### 策略3: 倍投法（反向）

**逻辑**：小注测试，大注追击

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 50,        // 下大时少投
  smallAmount: 200,     // 下小时多投
  strategy: 'reverse',
  delayMs: 1000,
};
```

| 上局结果 | 本局下注 | 说明 |
|---------|---------|------|
| 4, 5, 6 | **小200** | 上局大，本局反向下小且多投 |
| 1, 2, 3 | **大50**  | 上局小，本局反向下大但少投 |

---

### 策略4: 激进反向

**逻辑**：完全相反，小反大，大反小，重注

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 500,       // 重注
  smallAmount: 500,     // 重注
  strategy: 'reverse',
  delayMs: 1000,
};
```

---

### 策略5: 保守跟随

**逻辑**：跟随趋势，小额稳健

```typescript
const betConfig: BetConfig = {
  enabled: true,
  bigAmount: 10,
  smallAmount: 10,
  strategy: 'follow',
  delayMs: 1000,
};
```

---

## 策略对比

| 策略 | strategy | 特点 | 风险 |
|-----|----------|------|------|
| **反向** | `reverse` | 看上局结果反着来 | 中等 |
| **跟随** | `follow` | 看上局结果跟着来 | 中等 |
| **你的配置** | `reverse` + 不同金额 | 根据情况调整注码 | 可控 |

---

## 快速修改

要修改策略，编辑 `src/core/bot.ts` 第56-62行：

```typescript
const betConfig: BetConfig = {
  enabled: true,           // 改为 false 禁用
  bigAmount: 100,          // 修改下大的金额
  smallAmount: 300,        // 修改下小的金额
  strategy: 'reverse',     // 改为 'follow' 切换策略
  delayMs: 1000,           // 修改延迟时间
};
```

保存后：
```bash
npm run build && npm run dev
```

---

## 注意事项

1. **首局不下注**：程序启动后的第一局会跳过，用于建立历史
2. **策略含义**：
   - `reverse`: 反向 = 上局大本局小，上局小本局大
   - `follow`: 跟随 = 上局大本局大，上局小本局小
3. **判断标准**：
   - 骰子 1, 2, 3 = 小 (≤3)
   - 骰子 4, 5, 6 = 大 (>3)
4. **金额设置**：根据风险承受能力调整
