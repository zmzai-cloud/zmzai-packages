import { z } from "zod";

/**
 * 事件基类：zmzai 生态所有遥测/计量事件的公共骨架。
 *
 * 约定：
 * - id：事件唯一标识（uuid），由事件产生方生成，用于幂等去重。
 * - traceId：可选关联的分布式追踪 ID（见 src/trace-id.ts）。
 * - service：产生事件的服务名，取值与 zmzai 部署注册表一致。
 * - type：事件类型（v1 仅 usage.recorded / span.closed）。
 * - actorId：可选行为主体（发起调用的用户/Agent 标识）。
 * - at：事件发生时间（ISO 8601 字符串）。
 */
export const Z_EVENT_SERVICES = [
  "relay",
  "agent",
  "sandbox",
  "arena",
  "memory",
  "auth",
  "hub",
  "workos",
  "blog",
  "muzhi", // 兼容历史事件
  "billing",
  "status",
] as const;

export const ZEventType = z.enum(["usage.recorded", "span.closed"]);
export type ZEventType = z.infer<typeof ZEventType>;

export const ZEventBaseSchema = z.object({
  id: z.string().min(1).max(64).describe("事件唯一标识（uuid），用于幂等"),
  traceId: z
    .string()
    .max(128)
    .optional()
    .describe("关联的分布式追踪 ID（x-trace-id 格式）"),
  service: z.enum(Z_EVENT_SERVICES),
  type: ZEventType,
  actorId: z.string().max(128).nullish().describe("行为主体（用户/Agent 标识）"),
  payload: z.unknown().describe("事件负载，由具体事件 schema 约束"),
  at: z.string().datetime({ offset: true }).or(z.string().datetime()).describe("事件时间 ISO 8601"),
});

export type ZEventBase = z.infer<typeof ZEventBaseSchema>;
