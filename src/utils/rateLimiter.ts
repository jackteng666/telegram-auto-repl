/**
 * 频率限制器
 * 用于限制操作频率，防止过于频繁的请求
 */
export class RateLimiter {
  private timestamps: number[] = []; // 时间戳数组
  private maxRequests: number; // 最大请求数
  private windowMs: number; // 时间窗口（毫秒）

  /**
   * 构造函数
   * @param maxRequests 时间窗口内允许的最大请求数
   * @param windowMs 时间窗口大小（毫秒），默认 60000ms（1分钟）
   */
  constructor(maxRequests: number, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  /**
   * 检查是否可以继续执行操作
   * @returns 如果可以执行返回 true，否则返回 false
   */
  canProceed(): boolean {
    const now = Date.now();
    // 移除时间窗口之外的时间戳
    this.timestamps = this.timestamps.filter(ts => now - ts < this.windowMs);

    if (this.timestamps.length < this.maxRequests) {
      this.timestamps.push(now);
      return true;
    }
    return false;
  }

  /**
   * 获取剩余可用次数
   * @returns 剩余次数
   */
  getRemainingCount(): number {
    const now = Date.now();
    this.timestamps = this.timestamps.filter(ts => now - ts < this.windowMs);
    return Math.max(0, this.maxRequests - this.timestamps.length);
  }

  /**
   * 获取重置时间
   * @returns 重置时间戳
   */
  getResetTime(): number {
    if (this.timestamps.length === 0) return 0;
    return this.timestamps[0] + this.windowMs;
  }
}
