import { describe, expect, it } from "vitest";
import { ZEventBaseSchema } from "../events/base.js";
import { UsageRecordedEventSchema, UsageRecordedPayloadSchema } from "../events/usage.js";
import { SpanClosedEventSchema, SpanClosedPayloadSchema } from "../events/span.js";
import {
  generatePrefixedTraceId,
  generateTraceId,
  isValidTraceId,
  resolveIncomingTraceId,
} from "../trace-id.js";

const baseEvent = {
  id: "evt-123",
  service: "relay",
  type: "usage.recorded",
  actorId: null,
  payload: {},
  at: "2026-08-29T12:00:00.000Z",
} as const;

describe("ZEventBaseSchema", () => {
  it("接受合法基类事件", () => {
    const r = ZEventBaseSchema.safeParse(baseEvent);
    expect(r.success).toBe(true);
  });

  it.each(["blog", "muzhi"])("接受新旧博客服务名 %s", (service) => {
    expect(ZEventBaseSchema.safeParse({ ...baseEvent, service }).success).toBe(true);
  });

  it("拒绝未知 service", () => {
    const r = ZEventBaseSchema.safeParse({ ...baseEvent, service: "nope" });
    expect(r.success).toBe(false);
  });

  it("拒绝未知 type", () => {
    const r = ZEventBaseSchema.safeParse({ ...baseEvent, type: "hack" });
    expect(r.success).toBe(false);
  });

  it("拒绝非法时间", () => {
    const r = ZEventBaseSchema.safeParse({ ...baseEvent, at: "yesterday" });
    expect(r.success).toBe(false);
  });
});

describe("UsageRecordedPayloadSchema", () => {
  const good = {
    userId: "user_1",
    product: "relay",
    metric: "tokens",
    amount: 1024,
  } as const;

  it("接受合法 usage 负载", () => {
    expect(UsageRecordedPayloadSchema.safeParse(good).success).toBe(true);
  });

  it("接受带 costMicros 与 meta 的负载", () => {
    const r = UsageRecordedPayloadSchema.safeParse({
      ...good,
      costMicros: 5000,
      meta: { model: "deepseek-v3", channelId: "abc" },
    });
    expect(r.success).toBe(true);
  });

  it("拒绝非正整数 amount", () => {
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, amount: 0 }).success).toBe(false);
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, amount: -1 }).success).toBe(false);
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, amount: 1.5 }).success).toBe(false);
  });

  it("拒绝负数 costMicros", () => {
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, costMicros: -5 }).success).toBe(false);
  });

  it("拒绝未知 product / metric", () => {
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, product: "blog" }).success).toBe(false);
    expect(UsageRecordedPayloadSchema.safeParse({ ...good, metric: "gpu-hours" }).success).toBe(false);
  });
});

describe("UsageRecordedEventSchema", () => {
  it("完整 usage.recorded 事件可通过校验", () => {
    const event = {
      ...baseEvent,
      id: "evt-usage-1",
      type: "usage.recorded",
      traceId: generateTraceId(),
      payload: { userId: "u1", product: "agent", metric: "requests", amount: 1 },
    };
    const r = UsageRecordedEventSchema.safeParse(event);
    expect(r.success).toBe(true);
  });

  it("payload 缺 userId 时失败", () => {
    const event = {
      ...baseEvent,
      type: "usage.recorded",
      payload: { product: "agent", metric: "requests", amount: 1 },
    };
    expect(UsageRecordedEventSchema.safeParse(event).success).toBe(false);
  });
});

describe("SpanClosedPayloadSchema", () => {
  const good = {
    traceId: generateTraceId(),
    spanId: "span-1",
    service: "agent",
    op: "relay.call",
    durationMs: 1234,
    status: "ok",
    startedAt: "2026-08-29T12:00:00.000Z",
  } as const;

  it("接受合法 span 负载", () => {
    expect(SpanClosedPayloadSchema.safeParse(good).success).toBe(true);
  });

  it("接受带 parentSpanId/tokens/costMicros 的负载", () => {
    const r = SpanClosedPayloadSchema.safeParse({
      ...good,
      parentSpanId: "span-0",
      tokens: 999,
      costMicros: 123,
    });
    expect(r.success).toBe(true);
  });

  it("拒绝负数 durationMs", () => {
    expect(SpanClosedPayloadSchema.safeParse({ ...good, durationMs: -1 }).success).toBe(false);
  });

  it("拒绝非法 status", () => {
    expect(SpanClosedPayloadSchema.safeParse({ ...good, status: "timeout" }).success).toBe(false);
  });
});

describe("SpanClosedEventSchema", () => {
  it("完整 span.closed 事件可通过校验", () => {
    const event = {
      ...baseEvent,
      id: "evt-span-1",
      type: "span.closed",
      payload: {
        traceId: generateTraceId(),
        spanId: "s1",
        service: "sandbox",
        op: "run.execute",
        durationMs: 50,
        status: "error",
        startedAt: "2026-08-29T12:00:00.000Z",
      },
    };
    expect(SpanClosedEventSchema.safeParse(event).success).toBe(true);
  });
});

describe("trace-id", () => {
  it("生成的 trace id 是合法 hex32", () => {
    const id = generateTraceId();
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(isValidTraceId(id)).toBe(true);
  });

  it("两次生成不重复", () => {
    const set = new Set(Array.from({ length: 100 }, () => generateTraceId()));
    expect(set.size).toBe(100);
  });

  it("接受合法的带前缀格式", () => {
    expect(isValidTraceId("agent-1a2b3c4d5e6f")).toBe(true);
    expect(isValidTraceId(generatePrefixedTraceId("sandbox"))).toBe(true);
  });

  it("拒绝非法格式", () => {
    expect(isValidTraceId(null)).toBe(false);
    expect(isValidTraceId("")).toBe(false);
    expect(isValidTraceId("short")).toBe(false);
    expect(isValidTraceId("UPPERCASEHEX0123456789abcdef01")).toBe(false);
    expect(isValidTraceId("has space-1a2b3c4d")).toBe(false);
    expect(isValidTraceId("1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p")).toBe(false); // 含 g 之后的字符
  });

  it("resolveIncomingTraceId：合法头沿用，非法头换新", () => {
    const existing = generateTraceId();
    expect(resolveIncomingTraceId(` ${existing} `)).toBe(existing);
    const fresh = resolveIncomingTraceId("garbage!!");
    expect(isValidTraceId(fresh)).toBe(true);
    expect(fresh).not.toBe("garbage!!");
  });
});
