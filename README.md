# ZMZAI Packages

三个包共用 pnpm 工作区、锁文件和 CI，各自维护版本。根项目为 private，仅用于开发。

| 包 | 用途 | 获取方式 |
| --- | --- | --- |
| [@zmzai/db](packages/db) | Mongoose 用户、账号和会话模型，认证工具 | npm |
| [@zmzai/contracts](packages/contracts) | 计量事件、追踪事件和 trace ID | Git 标签 |
| [@zmzai/theme](packages/theme) | 品牌资源、设计令牌和可选 React 组件 | npm |

使用 Node.js 22 最新补丁版和 pnpm 10.34.5。各包导出 TypeScript 源文件，Next.js 应用需配置相应的 `transpilePackages`。各产品按需选择组件和视觉风格。

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm check
pnpm --filter @zmzai/theme playground
```

`pnpm check` 包含类型检查、契约测试、颜色检查、发布文件和导出路径检查，以及各包自己的构建命令。单独运行契约测试可用 `pnpm --filter @zmzai/contracts test`。

## 独立发布

只更新发生变更的包的 version。在根目录同步锁文件、运行检查并提交，确认 main 的 CI 通过。CI 不自动发布。

DB 和 Theme 通过 npm 发布。以 DB 为例，在有发布权限的环境中执行以下命令。npm 已发布的版本号不可复用。

```sh
pnpm --filter @zmzai/db publish --access public --dry-run
pnpm --filter @zmzai/db publish --access public
```

Contracts 使用仅包含该子目录的独立 Git 标签，供消费方直接安装。每次从已验证的 main 创建新标签，保留已发布的标签和对应的提交。

```sh
set -e
version=$(node -p "require('./packages/contracts/package.json').version")
tag="contracts-v$version"
commit=$(git subtree split --prefix=packages/contracts HEAD)
test "$(git rev-parse "$commit^{tree}")" = "$(git rev-parse HEAD:packages/contracts)"
git tag -a "$tag" "$commit" -m "发布 @zmzai/contracts $version，来源 $(git rev-parse HEAD)"
git push origin "refs/tags/$tag"
```

消费方使用 `github:zmzai-cloud/zmzai-packages#contracts-v0.1.0`，升级时同步更新标签和锁文件。锁文件记录实际提交。回滚时一同还原清单和锁文件。

## 历史

原 zmzai-db、zmzai-contracts、zmzai-theme 的 main 历史通过合并提交保留。查看合仓前的文件变更可使用 `git log --follow -- packages/db/src/index.ts`。
