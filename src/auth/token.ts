import { createHash, randomBytes } from "node:crypto";

/**
 * 生成 32 字节随机 session token（base64url）。
 * 明文 token 存 cookie，库中只存其哈希。
 */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * session token 的单向哈希：sha256(`${secret}:${token}`)。
 *
 * 各服务（muzhi / zmzai-auth / relay）必须传入同一份 AUTH_SECRET，
 * 才能对同一 cookie token 算出一致的 tokenHash 并命中同一 sessions 文档。
 */
export function hashToken(secret: string, token: string): string {
  return createHash("sha256").update(`${secret}:${token}`).digest("hex");
}
