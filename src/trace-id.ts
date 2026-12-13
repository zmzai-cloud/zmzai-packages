/**
 * x-trace-id：全生态统一的分布式追踪 ID。
 *
 * 格式（二选一）：
 * 1. hex32           —— 32 个小写十六进制字符（W3C trace-id 风格，推荐）
 * 2. <service>-<hex> —— 服务前缀 + "-" + 8~48 位十六进制（本地调试友好）
 *
 * 透传规则：HTTP 边界入口收到请求时，若带 x-trace-id 且校验通过则沿用；
 * 否则生成新的。出站调用一律带上当前 trace。
 */

const HEX32_RE = /^[0-9a-f]{32}$/;
const PREFIXED_RE = /^[a-z][a-z0-9]{1,15}-[0-9a-f]{8,48}$/;

export function isValidTraceId(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 8 || trimmed.length > 64) return false;
  return HEX32_RE.test(trimmed) || PREFIXED_RE.test(trimmed);
}

/** 生成 hex32 trace id。依赖全局 crypto（Node >= 19 / Edge / 浏览器均可用）。 */
export function generateTraceId(): string {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.randomUUID) {
    // uuid 去掉连字符即 32 hex
    return globalCrypto.randomUUID().replaceAll("-", "");
  }
  if (globalCrypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalCrypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // 极端兜底（不应触达）：时间 + Math.random 组合到 32 hex
  const t = Date.now().toString(16).padStart(12, "0");
  const r = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)
    .toString(16)
    .padStart(20, "0");
  return (t + r).slice(0, 32);
}

/**
 * 入口统一取 trace：请求头里有合法 x-trace-id 就沿用（会话延续），
 * 否则生成新的。返回前会 trim。
 */
export function resolveIncomingTraceId(headerValue: string | null | undefined): string {
  if (isValidTraceId(headerValue)) return headerValue.trim();
  return generateTraceId();
}

/** 带 service 前缀的 trace id（调试场景用，形如 agent-1a2b3c...）。 */
export function generatePrefixedTraceId(service: string): string {
  const safe = service.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16) || "svc";
  return `${safe}-${generateTraceId().slice(0, 24)}`;
}
