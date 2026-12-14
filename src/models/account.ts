import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

/**
 * accounts 集合——第三方 OAuth 身份与 zmzai 用户(user)的绑定关系。
 *
 * 一个用户可绑定多个 provider（如 github + google），
 * 同一 provider 下 providerAccountId 唯一。
 *
 * 仅 zmzai-auth（SSO 中心）读写；muzhi / relay 不感知本集合。
 */
export interface AccountRecord {
  userId: Types.ObjectId;
  /** OAuth provider 标识：github / google / apple ... */
  provider: string;
  /** provider 侧的稳定用户 id（GitHub 是数字 id 的字符串） */
  providerAccountId: string;
  /** provider 侧 login / 昵称，便于展示与排错 */
  username: string | null;
  /** 绑定时 provider 返回的主邮箱（快照，不实时同步） */
  email: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type AccountDocument = HydratedDocument<AccountRecord>;

const accountSchema = new Schema<AccountRecord>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    provider: { type: String, required: true, trim: true, lowercase: true },
    providerAccountId: { type: String, required: true },
    username: { type: String, trim: true, default: null },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    avatarUrl: { type: String, trim: true, default: null },
  },
  { strict: "throw", timestamps: true },
);

accountSchema.index(
  { provider: 1, providerAccountId: 1 },
  { unique: true },
);
accountSchema.index({ userId: 1, provider: 1 });

export const AccountModel =
  (mongoose.models.Account as Model<AccountRecord> | undefined) ??
  mongoose.model<AccountRecord>("Account", accountSchema);
