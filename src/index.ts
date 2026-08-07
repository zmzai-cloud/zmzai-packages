/**
 * @zmzai/db — zmzai cloud 共享数据层。
 *
 * muzhi / zmzai-auth / zmzai-relay 三服务共用同一 MongoDB
 * （`muzhi_production`），因此 User / Session 的 Mongoose schema 必须一致。
 * 此包是 schema 的唯一来源，消除三处镜像。
 *
 * 仅 zmzai-auth 使用 Account（OAuth 绑定），但放这里以备其他服务将来读取。
 */

export * from "./models/user";
export * from "./models/session";
export * from "./models/account";
export * from "./auth/token";
