import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
} from "mongoose";

/** 用户角色：普通用户 / 管理员。 */
export const userRoles = ["user", "admin"] as const;
export type UserRole = (typeof userRoles)[number];

/**
 * 用户状态。
 *
 * 统一以 muzhi canonical 为准：`active` / `disabled`。
 * （此前 zmzai-auth / zmzai-relay 镜像里误写为 `active`/`suspended`，
 *  但它们只读不写 status，不会产生 `suspended` 脏数据；统一为 `disabled` 与 muzhi 对齐。）
 */
export const userStatuses = ["active", "disabled"] as const;
export type UserStatus = (typeof userStatuses)[number];

/**
 * users 集合记录。muzhi / zmzai-auth / zmzai-relay 三服务共享同一 MongoDB
 * `users` 集合，schema 必须一致（`strict: "throw"`）。
 */
export interface UserRecord {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<UserRecord>;

const userSchema = new Schema<UserRecord>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: userRoles,
      required: true,
      default: "user",
    },
    status: {
      type: String,
      enum: userStatuses,
      required: true,
      default: "active",
    },
    emailVerified: { type: Boolean, required: true, default: false },
  },
  { strict: "throw", timestamps: true },
);

userSchema.index({ email: 1 }, { unique: true });

export const UserModel =
  (mongoose.models.User as Model<UserRecord> | undefined) ??
  mongoose.model<UserRecord>("User", userSchema);
