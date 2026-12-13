import { z } from "zod";
import { ZEventBaseSchema } from "./base.js";

export const USAGE_PRODUCTS = [
  "relay",
  "agent",
  "arena",
  "memory",
  "sandbox",
] as const;
export type UsageProduct = (typeof USAGE_PRODUCTS)[number];

export const USAGE_METRICS = [
  "tokens",
  "requests",
  "backtests",
  "recalls",
] as const;
export type UsageMetric = (typeof USAGE_METRICS)[number];

/**
 * usage.recorded 负载：一次可计量的资源消耗。
 * - userId：被计量的用户（relay 钱包用户 / arena 登录用户 / agent 会话用户…）
 * - product：产生消耗的产品线
 * - metric：计量口径（tokens / requests / backtests / recalls）
 * - amount：正整数计量值（tokens 个数、请求次数…）
 * - costMicros：可选成本（整数 micros）。注意 zmzai 生态金额单位沿用 relay 约定：
 *   1,000,000 micros = ¥8.00（即 1 micro = 0.000008 元）。
 * - meta：自由扩展字段（模型名、场景、渠道等），不得存放敏感信息。
 */
export const UsageRecordedPayloadSchema = z.object({
  userId: z.string().min(1).max(128),
  product: z.enum(USAGE_PRODUCTS),
  metric: z.enum(USAGE_METRICS),
  amount: z.number().int().positive(),
  costMicros: z.number().int().nonnegative().optional(),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
});

export type UsageRecordedPayload = z.infer<typeof UsageRecordedPayloadSchema>;

export const UsageRecordedEventSchema = ZEventBaseSchema.extend({
  type: z.literal("usage.recorded"),
  payload: UsageRecordedPayloadSchema,
});

export type UsageRecordedEvent = z.infer<typeof UsageRecordedEventSchema>;
