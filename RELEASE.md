# 发布与插件索引

包名：`dsh-dpoubaogongzuo`。仓库：[fa7679/dsh-dpoubaogongzuo](https://github.com/fa7679/dsh-dpoubaogongzuo)。

## 给使用者

### GitHub

在 Harness 插件管理页使用 Git 仓库地址安装：

```text
https://github.com/fa7679/dsh-dpoubaogongzuo.git
```

也可以使用命令行安装，将 `YOUR_PROFILE` 替换为实际 profile：

```bash
dsh plugin --profile YOUR_PROFILE add github:fa7679/dsh-dpoubaogongzuo
```

Git 安装会通过 `prepare` 编译宿主模块，生成未随 Git 提交的 `dist/`。浏览器入口为已提交的 `client.js`，本项目没有 `src/client.ts` 构建步骤。若 Harness 提示需要允许构建脚本，请先检查代码来源，在对应 profile 中允许后重试。npm 发布包已包含编译文件。

### npm

在 Harness 插件管理页的安装入口输入包名：

```text
dsh-dpoubaogongzuo
```

已发布版本与时间以 [npm 页面](https://www.npmjs.com/package/dsh-dpoubaogongzuo) 的实际记录为准。单独运行 `npm install` 只安装文件，不会在 Harness 中启用插件。也可从 [GitHub Releases](https://github.com/fa7679/dsh-dpoubaogongzuo/releases) 下载已发布的 `.tgz`，校对同次发布的 `SHA256SUMS` 后交给宿主安装。

### 自定义插件索引

支持格式 1 自定义插件索引的 Harness 版本，可启用「自定义插件索引」，在「插件 → 发现」的索引源中添加：

```text
https://raw.githubusercontent.com/fa7679/dsh-dpoubaogongzuo/main/market-index.json
```

索引使用 npm 来源，安装目标为 `dsh-dpoubaogongzuo@<版本>`，与直接输入包名安装来自同一发布包；条目的发布时间来自 registry。添加后刷新索引，核对所列版本和来源再安装。索引由本项目维护，不表示官方审核、安全认证、推荐或其他市场已收录。使用方法与明文账号备份边界见 [README.md](README.md) 和 [SECURITY.md](SECURITY.md)。

### 社区市场

[awesome-deepseek-harness-plugins](https://github.com/imsai-sh/awesome-deepseek-harness-plugins) / [DSH 1024 Store](https://deepseek1024.com/) 有独立的收录流程。npm 发布、社区 PR 提交、审核合并和网站同步是不同阶段，以对应 PR 与市场页面为准；本项目的发布流程不会自动投稿。维护者投稿步骤见下文「社区目录投稿」。

## 给维护者

`dsh-dpoubaogongzuo@0.4.0` 于 2026-12-03 准备发布，新增默认关闭的自动签到和包含逐账号结果的活动记录，并调整每日登录检查缓存、签到取消与恢复、额度缓存恢复。npm 与 GitHub Release 尚待发布并核实；准备期间插件索引继续指向已发布版本，完成后再按 npm 的真实发布时间更新索引。

`dsh-dpoubaogongzuo@0.3.2` 已于 2026-12-03 发布到 npm 与 GitHub Releases，修复签到页面的跳转恢复和启动阶段对短暂中间页的等待。

`dsh-dpoubaogongzuo@0.3.0` 已于 2026-12-02 发布到 npm 与 GitHub Releases，新增可选账号池自动切换和多账号手动一键签到，并同步设置页、截图及文档。

`dsh-dpoubaogongzuo@0.2.2` 已于 2026-11-30 发布，优化模型列表中启用选项的选中状态样式，并移除未使用的 `.env.example`。npm、GitHub Release 与插件索引均已更新。

`dsh-dpoubaogongzuo@0.2.1` 已于 2026-11-30 发布，主要修复扫码登录与会话保存问题，并根据上游推理档位校准模型能力标识。

`dsh-dpoubaogongzuo@0.2.0` 已于 2026-11-29 发布，发布提交为 `chore: release v0.2.0`，Git 标签为 `v0.2.0`。npm、GitHub Release 和插件索引各有独立状态；只有 npm registry 已返回该版本，才算 npm 发布成功。

`0.1.0` 已于 2026-11-28 发布。此前 `v0.1.1` 的发布尝试失败，`0.1.1` 从未发布到 npm；保留已有提交、标签和失败记录，随后使用 `v0.2.0` 完成发布，不移动或覆盖旧标签。

### 一次性的首次配置与认证

开发和打包使用 `package.json` 固定的 pnpm `10.18.3`，Node.js 需满足 `^22.19.0 || >=24.9.0`。`npm` 用于 registry 查询、Trusted Publisher 配置和 CI 发布；无需另建 `package-lock.json`。

日常发布由 GitHub Actions 通过 OIDC 完成，不配置长期 `NPM_TOKEN` 或 `NODE_AUTH_TOKEN`，也不将 npm 登录凭据、2FA 验证码或 `.npmrc` 写入仓库、日志或 Actions Secrets。GitHub Release 使用仓库内置的 `GITHUB_TOKEN`。

首次配置或修复 Trusted Publisher 时，包维护者需在本机完成 npm 登录和 npm 要求的人工 2FA。`npm trust` 要求 npm `11.15.0` 或更新版本；本机旧版 npm 可通过 `npm exec --package=npm@11 -- npm ...` 调用新版命令。认证与前提见 [npm trust 官方文档](https://docs.npmjs.com/cli/v11/commands/npm-trust)。

```bash
npm login --registry=https://registry.npmjs.org/
npm whoami --registry=https://registry.npmjs.org/
npm trust list dsh-dpoubaogongzuo --registry=https://registry.npmjs.org/
```

确认当前账户有该包的管理权限，且尚未配置正确绑定时，执行：

```bash
npm trust github dsh-dpoubaogongzuo --file release.yml --allow-publish --registry=https://registry.npmjs.org/
npm trust list dsh-dpoubaogongzuo --registry=https://registry.npmjs.org/
```

确认列表中的仓库和工作流匹配，且权限包含 `publish`。以下三个参数必须正确：

- `--file` 只填 `release.yml`，不能填 `.github/workflows/release.yml`，否则会报 `GitHub Actions workflow must be just a file not a path`。
- `--allow-publish` 授予工作流直接发布权限。漏掉权限标志会报 `At least one permission flag is required`，不会建立绑定；此时 CI 的 OIDC 发布仍会失败。
- 每条命令都显式使用 `--registry=https://registry.npmjs.org/`。`npm login` 的 `--registry` 不会修改后续命令的默认 registry；如果默认源是内网或第三方镜像，未指定源的 `npm trust` 仍可能发给镜像，返回 `400 Bad Request` 或不支持 trusted publishing 的警告。

需要先校验参数时，在创建命令上加 `--dry-run`；它不会建立发布绑定，完成后仍需运行不带该参数的创建命令，再用 `npm trust list` 确认：

```bash
npm trust github dsh-dpoubaogongzuo --file release.yml --allow-publish --dry-run --registry=https://registry.npmjs.org/
```

该命令从 `package.json` 的 `repository.url` 推断 `fa7679/dsh-dpoubaogongzuo`。在 npm 网页中配置时，字段应与下表一致：

| 字段 | 本仓库的值 |
| --- | --- |
| Provider | GitHub Actions |
| Organization or user | `Jensen0925` |
| Repository | `dsh-dpoubaogongzuo` |
| Workflow filename | `release.yml`，只填文件名 |
| Environment name | 留空，工作流未设置 environment |
| Allowed actions | 允许直接执行 `npm publish` |

已有绑定先检查其内容；需要更换时，由维护者确认并撤销错误绑定后重新配置。新绑定如因未及时发布而过期，按 npm 页面提示重新建立。详见 [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)。

### 版本号与准备提交

普通提交不修改版本号，也不发布 npm；推送 `main` 只运行 CI。后续改动先记录在 [CHANGELOG.md](CHANGELOG.md) 的下一版本草稿中。准备新发行时才运行版本脚本，版本号必须高于当前 `package.json`，并且尚未发布到 npm。

以下命令中的 `NEXT_VERSION` 统一替换为本次确定的新版本号（不含 `v` 前缀），不要重复使用已发布的版本：

```bash
node scripts/release.mjs NEXT_VERSION
```

脚本同步 `package.json`、服务端 `VERSION`、宿主请求 User-Agent、浏览器入口的备用显示版本，以及中英文 README 的安装包文件名。随后人工更新 [CHANGELOG.md](CHANGELOG.md)，核对描述、截图与实际功能。准备脚本不替代发布，也不提前把未发布版本写入插件索引。

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm check
pnpm test:ui
pnpm pack
node scripts/check-archive.mjs dsh-dpoubaogongzuo-NEXT_VERSION.tgz
```

`pnpm check` 包含发布一致性检查 `pnpm check:release`；`pnpm pack` 的 `prepack` 也会执行该检查。界面测试使用模拟数据；需要首次安装浏览器时先运行 `pnpm exec playwright install chrome`。若本机没有 `corepack`，先运行 `npm install --global corepack`。

`check-archive.mjs` 检查安装包必需文件、包名与版本、临时和私有文件路径，并扫描常见文本 token、登录会话和私钥模式；CI 打包后也运行它。它不能证明所有凭据都已排除，也不会识别图片内容，发布前仍需逐张查看文档截图，确认没有真实账号、登录凭据或其他私人信息。

审查 `git diff`，只暂存本次已经核对的文件，再检查 `git diff --cached`，然后创建本次发布提交：

```bash
git commit -m "chore: release vNEXT_VERSION"
git push
```

先等分支 CI 通过，也可以在 Actions 页面选择发布工作流进行一次手动验证。`workflow_dispatch` 的 `dry_run` 默认是 `true`，只运行检查与打包，不发布 npm 或 GitHub Release。发布工作流即使是 dry-run 也会检查目标版本尚未发布；保留已发布版本号的普通提交应使用 CI 验证。

### 正式发布

在已经审核、检查通过的发布提交上创建新标签，再推送该标签：

```bash
git tag -a vNEXT_VERSION -m "vNEXT_VERSION"
git push origin vNEXT_VERSION
```

推送 `v*` 标签会触发正式发布。手动运行时，只有显式设置 `dry_run=false` 并选择已存在的版本标签才允许发布；所选标签必须与该提交的 `package.json` 版本一致。分支上的手动验证应保持默认 dry-run。

工作流复用完整 CI，在 Node.js 22/24 检查类型、离线测试、构建和安装包，另外运行 Chrome UI 检查与 DeepSeek Harness `0.2.2-rc.5` 插件安装检查。正式发布前确认标签匹配且目标版本尚未发布；发布使用禁用依赖缓存的检查结果，下载通过检查的安装包并验证 SHA256，然后用 OIDC 将同一份 `.tgz` 发布到 npm，附带 provenance。

正式版使用 npm `latest`，带预发布标识的版本使用 `next`。npm 发布成功后，工作流创建 GitHub Release，附上安装包、`SHA256SUMS` 和自动生成的发布说明；预发布版本标记为 Pre-release。

```bash
gh run list --workflow=release.yml --limit 5
gh run view RUN_ID --log-failed
npm view dsh-dpoubaogongzuo@NEXT_VERSION version dist.tarball --registry=https://registry.npmjs.org/
npm view dsh-dpoubaogongzuo dist-tags --json --registry=https://registry.npmjs.org/
```

将 `RUN_ID` 替换为实际运行编号。失败时先按日志确定是检查、OIDC、npm 发布还是 GitHub Release 阶段失败，不以标签存在或页面上出现版本号判断发布成功。若 npm 已有该版本而 GitHub Release 创建失败，应补完 GitHub Release，不重复发布该 npm 版本；若需要修改已打标签的代码，准备新版本与新标签，不强推旧标签。

### npm 发布后更新索引

`market-index.json` 是本项目维护的第三方插件索引，不表示 DeepSeek 官方审核、推荐或市场已收录。添加该索引源与从 npm/GitHub 安装插件是不同操作，具体入口取决于宿主支持的索引功能。

准备新版本期间，索引继续指向已经发布的版本；只有目标版本已能从 npm registry 读取后才更新索引。

确认目标版本已能从官方 npm registry 读取后，执行：

```bash
node scripts/release.mjs --repin
pnpm check:release
git diff -- market-index.json
```

`--repin` 读取 npm 的真实发布时间并更新索引，不手填当前时间，不把仅有 Git 标签或失败的发布尝试当作已发布版本。审查后单独提交并推送索引：

```bash
git add market-index.json
git commit -m "chore: repin index for vNEXT_VERSION"
git push
```

目标版本尚未出现在 registry 时，脚本会拒绝更新并列出已发布版本；先检查发布工作流及 npm 状态，再重试。索引提交保留已经发布的版本号，只触发 CI，不会再次发布 npm。

索引参考 [CodeArts Dock 的公开索引](https://github.com/Jensen0925/dsh-codearts-dock/blob/main/market-index.json)，采用 `format: 1`，以 `plugins` 数组描述插件。本项目条目使用自己的名称、说明、仓库和图标；关键版本字段为：

| 字段 | 含义 |
| --- | --- |
| `plugins[].name` | npm 包名 `dsh-dpoubaogongzuo` |
| `plugins[].versions[].version` | 已发布的 npm 版本，不带 `v` 前缀 |
| `plugins[].versions[].publishTimestamp` | npm 发布时间对应的 Unix 秒数 |
| `plugins[].versions[].source.type` | `npm` |
| `plugins[].versions[].source.registry` | `https://registry.npmjs.org/` |
| `plugins[].icon` | 固定到已发布版本源码的完整 commit 的本仓库图标 URL，不使用浮动的 `main` |

旧版本没有发布标签时，图标仍可固定到已核实的发布源码 commit，不能构造不存在的标签 URL。详情和截图沿用 npm 包内的 `locale/*.json`、`docs/` 和 `screenshots.json`，不向格式 1 索引添加未经支持的详情或截图字段。

### 社区目录投稿

参考 [awesome-deepseek-harness-plugins 贡献说明](https://github.com/imsai-sh/awesome-deepseek-harness-plugins/blob/main/CONTRIBUTING.md)，给仓库添加 `dsh-plugin` topic，再准备单个 `catalog/plugins/jensen0925--dsh-dpoubaogongzuo.json` 条目。`id` 为 `fa7679/dsh-dpoubaogongzuo`，`repository` 为本仓库 URL，填写准确、中立的中英文功能说明，`added` 使用实际投稿日期。分类和字段以目录的当前规范为准，不直接套用本项目索引的 `models` 分类。

新增条目的 PR 只提交对应的 `catalog/plugins/*.json` 文件，不修改生成的 README、工作流或脚本。目录从实际 npm 发布包读取安装目标；未发布 npm 包的条目只能浏览仓库，目录审核也不会执行第三方插件或代替运行时兼容性测试。提交后分别跟踪 PR 合并和 DSH 1024 Store 的同步状态，不将提交成功当作已收录。
