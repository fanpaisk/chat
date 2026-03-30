import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

type LimitWindow = {
  count: number;
  resetAt: number;
};

@Injectable()
export class AuthRateLimitService {
  private readonly buckets = new Map<string, LimitWindow>();

  consume(key: string, limit: number, windowMs: number, message: string) {
    const now = Date.now();
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      this.cleanup(now);
      return;
    }

    if (bucket.count >= limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      throw new HttpException(`${message}，请在 ${retryAfterSeconds} 秒后重试`, HttpStatus.TOO_MANY_REQUESTS);
    }

    bucket.count += 1;
    this.buckets.set(key, bucket);
  }

  buildKey(scene: string, ip: string | null, username?: string) {
    const normalizedIp = (ip ?? "unknown-ip").trim().toLowerCase();
    const normalizedUsername = (username ?? "anonymous").trim().toLowerCase();
    return `${scene}:${normalizedIp}:${normalizedUsername}`;
  }

  private cleanup(now: number) {
    if (this.buckets.size <= 1000) {
      return;
    }

    for (const [key, value] of this.buckets.entries()) {
      if (value.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}