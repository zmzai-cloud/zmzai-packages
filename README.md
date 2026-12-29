# ZMZAI Packages

三个包共用 pnpm 工作区、锁文件和 CI，各自维护版本。根项目为 private，仅用于开发。

| 包 | 用途 | 获取方式 |
| --- | --- | --- |
| [@zmzai/db](packages/db) | Mongoose 用户、账号和会话模型，认证工具 | npm 或 Git 标签 |
| [@zmzai/contracts](packages/contracts) | 计量事件、追踪事件和 trace ID | Git 标签 |
| [@zmzai/theme](packages/theme) | 品牌资源、设计令牌和可选 React 组件 | npm |

使用 Node.js 22 最新补丁版和 pnpm 10.34.5。各包导出 TypeScript 源文件，Next.js 应用需配置相应的 `transpilePackages`。各产品按需选择组件和视觉风格。

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm check
pnpm --filter @zmzai/theme playground
```

`pnpm check` 包含类型检查、DB 模块加载测试、契约测试、颜色检查、发布文件和导出路径检查，以及各包自己的构建命令。单独运行契约测试可用 `pnpm --filter @zmzai/contracts test`。

## DB 消费方兼容与回退

`Relay 锁定的 0.1.0` → `当前 DB 的 npm pack 产物` → `恢复原清单和锁文件，重新安装 0.1.0`

在仓库根目录运行以下离线检查。最后一项依赖本机 pnpm 缓存中的历史版本，单独运行，不纳入默认 CI。

```sh
pnpm --filter @zmzai/db test
node scripts/check-packs.mjs
node packages/db/tests/relay-consumer.mjs
```

[最小示例](packages/db/tests/relay) 取自 `zmzai-relay@2144304` 的 `app/api/admin/users/search/route.ts` 和对应清单、锁文件。保留 `@zmzai/db` 的声明范围 `^0.1.0`、锁定版本 `0.1.0`、`mongoose@8.24.1` 及所需的依赖和完整性校验值。复跑无需消费者仓库。缺少缓存时检查会失败，按 pnpm 报出的包名和版本补齐缓存后重跑。

脚本在系统临时目录中依次安装三个阶段的依赖，通过包根导入 `UserModel` 和 `AccountModel`，检查 `lean()` 结果类型和查询涉及的 schema 字段。回退前移除临时安装目录和候选包，成对恢复 `package.json` 与 `pnpm-lock.yaml`，用 `--offline --frozen-lockfile` 重装并核对文件内容和版本。

Relay 通过 Next.js 的 `transpilePackages` 转译 DB。示例复用仓内 tsx 依赖的 esbuild 做最小转译，不运行 Next.js 或连接数据库。旧版 `0.1.0` 在 Node.js 22 下直接用 `node --import tsx` 加载会因 Mongoose 的 `models` 命名导出失败，依赖这种加载方式的脚本不能据此回退到该版本。

## 独立发布

只更新发生变更的包的 version。在根目录同步锁文件、运行检查并提交，确认 main 的 CI 通过。CI 不自动发布。

DB 和 Theme 支持通过 npm 发布。以 DB 为例，在有发布权限的环境中执行以下命令。npm 已发布的版本号不可复用。

```sh
pnpm --filter @zmzai/db publish --access public --dry-run
pnpm --filter @zmzai/db publish --access public
```

DB 和 Contracts 也可使用只包含各自子目录的 Git 标签。DB 的 `db-v0.1.1` 提供 tsx 脚本的加载修复，未发布到 npm。每次从已验证的 main 创建新标签，保留已发布的标签和对应的提交。

```sh
set -e
pkg=contracts # 也可选 db
version=$(node -p "require('./packages/$pkg/package.json').version")
tag="$pkg-v$version"
commit=$(git subtree split --prefix="packages/$pkg" HEAD)
test "$(git rev-parse "$commit^{tree}")" = "$(git rev-parse "HEAD:packages/$pkg")"
git tag -a "$tag" "$commit" -m "发布 @zmzai/$pkg $version，来源 $(git rev-parse HEAD)"
git push origin "refs/tags/$tag"
```

消费方使用 `github:zmzai-cloud/zmzai-packages#contracts-v0.1.0`，升级时同步更新标签和锁文件。锁文件记录实际提交。回滚时一同还原清单和锁文件。

## 历史

原 zmzai-db、zmzai-contracts、zmzai-theme 的 main 历史通过合并提交保留。查看合仓前的文件变更可使用 `git log --follow -- packages/db/src/index.ts`。
