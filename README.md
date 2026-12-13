# @zmzai/contracts

zmzai 生态共享事件契约（单一来源）。纯 zod、零 Node 依赖，与 `@zmzai/bridge-protocol` 同构。

## 内容

- **事件基类** `ZEventBaseSchema`：`{id, traceId?, service, type, actorId?, payload, at}`
- **`usage.recorded`** 计量事件：`{userId, product, metric, amount, costMicros?, meta?}`
- **`span.closed`** 追踪 span：`{traceId, spanId, parentSpanId?, service, op, durationMs, tokens?, costMicros?, status, startedAt}`
- **`x-trace-id`** 生成/校验：`hex32` 或 `<service>-<hex>` 格式（`generateTraceId` / `isValidTraceId` / `resolveIncomingTraceId`）

## 用法

```ts
import {
  UsageRecordedEventSchema,
  SpanClosedEventSchema,
  generateTraceId,
  resolveIncomingTraceId,
} from "@zmzai/contracts";
```

各站在埋点 helper（`lib/telemetry.ts`）里用 schema 校验后推送到 `zmzai-billing` 的 `POST /api/v1/ingest`。

## 金额单位

沿用 relay 约定：整数 micros，`1,000,000 micros = ¥8.00`。

## 开发

```bash
pnpm install
pnpm typecheck
pnpm test
```

## 发布

升 `package.json` version → git 提交（工作区需干净）→ `pnpm publish`。
注意：npm 上删除过的版本号不可重用，403 时用 `npm view @zmzai/contracts time --json` 核对。
