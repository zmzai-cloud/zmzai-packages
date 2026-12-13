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

各站可在埋点 helper 中使用 schema 校验事件，具体上报地址由服务配置决定。

## 金额单位

沿用 relay 约定：整数 micros，`1,000,000 micros = ¥8.00`。

## 开发

```bash
pnpm install
pnpm typecheck
pnpm test
```

## 安装和发布

```bash
pnpm add '@zmzai/contracts@github:zmzai-cloud/zmzai-packages#contracts-v0.1.0'
```

发布方法见[共享包仓库](https://github.com/zmzai-cloud/zmzai-packages#独立发布)。每个标签对应一个可独立安装的包。
