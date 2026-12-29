import assert from "node:assert/strict";
import { AccountModel, UserModel } from "@zmzai/db";
import type { Types } from "mongoose";

// Relay's admin search reads these fields from lean results. Never execute the queries.
type User = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "disabled";
};
type Account = {
  userId: Types.ObjectId;
  provider: string;
  username: string | null;
  email: string | null;
};

const regex = { $regex: "fixture", $options: "i" };
const users = UserModel.find({ $or: [{ email: regex }, { name: regex }] })
  .select("name email role status")
  .sort({ createdAt: -1 })
  .limit(10)
  .lean() satisfies PromiseLike<User[]>;
const accounts = AccountModel.find({ $or: [{ username: regex }, { email: regex }] })
  .select("userId provider username email")
  .limit(20)
  .lean() satisfies PromiseLike<Account[]>;

// Mongoose accepts arbitrary strings in select(), even for fields missing at runtime.
for (const query of [users, accounts]) {
  const { model } = query;
  for (const field of Object.keys(query.projection()!)) {
    assert.ok(model.schema.path(field), `${model.modelName} missing ${field}`);
  }
}
