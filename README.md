# @zmzai/db

`@zmzai/db` 是 ZMZ AI 产品线的共享数据模型包。

多个服务会读取同一套用户、账号和 session 数据。这个包把 Mongoose schema、集合名和 token 工具函数放在一个地方，避免每个 app 各自复制一份模型后出现 drift。

## 提供什么

| 模块 | 说明 |
| --- | --- |
| `src/models/user.ts` | `users` 集合，包含姓名、邮箱、密码 hash、角色、状态和邮箱验证状态 |
| `src/models/session.ts` | `sessions` 集合，包含 token hash、过期时间、最后访问时间和 TTL |
| `src/models/account.ts` | `accounts` 集合，绑定 OAuth provider 和用户 |
| `src/auth/token.ts` | `generateToken()` 和 `hashToken(secret, token)` |
| `src/index.ts` | 对外导出入口 |

## 使用方式

```json
{
  "dependencies": {
    "@zmzai/db": "0.1.0"
  }
}
```

使用 tsx 执行 CommonJS 脚本的项目可通过 Git 标签安装兼容版。0.1.1 同时支持 `import` 与 `require` 条件，运行时仍需能够转译 TypeScript。

```sh
pnpm add '@zmzai/db@https://codeload.github.com/zmzai-cloud/zmzai-packages/tar.gz/refs/tags/db-v0.1.1'
```

Next.js app 需要显式转译这个 TypeScript 包：

```ts
const nextConfig = {
  transpilePackages: ["@zmzai/db"],
};

export default nextConfig;
```

业务代码中使用：

```ts
import {
  AccountModel,
  SessionModel,
  UserModel,
  generateToken,
  hashToken,
} from "@zmzai/db";
```

## 当前约定

- `User.status` 使用 `active | disabled`；
- `Session.tokenHash` 使用 `hashToken(AUTH_SECRET, token)` 生成；
- `Account.provider + providerAccountId` 唯一；
- 连接 MongoDB 由各服务自己负责，本包只提供模型和纯函数。

## 本地检查

```bash
pnpm install
pnpm typecheck
pnpm build
```

## 已接入服务

- [`muzhi`](https://github.com/Ulanxx/muzhi)
- [`zmzai-auth`](https://github.com/zmzai-cloud/zmzai-auth)
- [`zmzai-cloud`](https://github.com/zmzai-cloud/zmzai-cloud)
- [`zmzai-relay`](https://github.com/zmzai-cloud/zmzai-relay)
- [`zmzai-workos`](https://github.com/zmzai-cloud/zmzai-workos)

Apache-2.0 · 知末智云
