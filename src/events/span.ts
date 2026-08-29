import { z } from "zod";
import { Z_EVENT_SERVICES, ZEventBaseSchema } from "./base.js";

/**
 * span.closed 负载：一段已完成命名的跨站调用/执行片段。
 * v1 只做 HTTP 边界 span（不做函数级）。
 * - traceId：所属追踪 ID（必填，span 一定属于某条 trace）
 * - spanId：本 span 唯一 ID
 * - parentSpanId：可选父 span
 * - service / op：谁产生的、什么操作（如 relay.call / run.execute）
 * - durationMs：耗时
 * - tokens / costMicros：可选计量
 * - status：ok | error
 * - startedAt：开始时间 ISO 8601
 */
export const SpanClosedPayloadSchema = z.object({
  traceId: z.string().min(1).max(128),
  spanId: z.string().min(1).max(64),
  parentSpanId: z.string().max(64).optional(),
  service: z.enum(Z_EVENT_SERVICES),
  op: z.string().min(1).max(128),
  durationMs: z.number().int().nonnegative(),
  tokens: z.number().int().nonnegative().optional(),
  costMicros: z.number().int().nonnegative().optional(),
  status: z.enum(["ok", "error"]),
  startedAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
});

export type SpanClosedPayload = z.infer<typeof SpanClosedPayloadSchema>;

export const SpanClosedEventSchema = ZEventBaseSchema.extend({
  type: z.literal("span.closed"),
  payload: SpanClosedPayloadSchema,
});

export type SpanClosedEvent = z.infer<typeof SpanClosedEventSchema>;
