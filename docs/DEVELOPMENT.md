# 开发与验证

[返回项目首页](../README.md) · [English overview](../README.en.md)

## 环境准备

需要 Node.js `^22.19.0 || >=24.9.0` 和 pnpm `10.18.3`，后者由根目录 `package.json` 的 `packageManager` 固定。若找不到 `corepack`，先执行 `npm install --global corepack`。

在仓库根目录运行：

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm check
```

宿主接口按 DeepSeek Harness `0.2.2-rc.5` 核对；声明的 `@deepseek-ai/dsh-llm` peer 范围见 `package.json`，不等于已验证全部历史版本。

## 本地预览

使用模拟账号和模拟上游启动预览：

```sh
pnpm dev --demo
```

演示模式使用临时数据，不消耗真实额度，也不会开启真实登录浏览器或发送真实推理请求。

普通 `pnpm dev` 使用独立的 `.preview-data/`，不会读取已安装插件的账号；其中的登录、签到和模型测试会访问豆包服务，模型测试可能消耗工作额度。

## 自动化检查

`pnpm check` 依次执行类型检查、离线测试、构建、发布元数据检查和包入口检查。它也会验证正式截图路径与资源是否存在，并拒绝根目录遗留的 `.preview-*.png`。

离线测试使用 Vitest，在 Node 环境中运行 `tests/` 下的 `.test.ts` 和 `.test.mjs`，配置见根目录 `vitest.config.ts`：

```sh
pnpm test                            # 单次运行全部离线测试
pnpm test:watch                      # 监听文件变更
pnpm test tests/service.test.ts       # 只运行指定测试文件
```

浏览器交互检查使用 Chrome 和模拟数据：

```sh
pnpm exec playwright install chrome
pnpm test:ui
```

更新正式文档截图时运行：

```sh
pnpm test:ui --screenshots  # 基础账号与模型界面
pnpm screenshots:market    # 市场展示图、账号池、签到结果及暗色/窄屏截图
```

截图来自当前 `client.js` 和演示账号。截图脚本等待打开设置后的自动检查完成，再实际操作账号池、模型筛选与测试，以及一键签到；演示签到每账号领取 20 积分，不会访问真实上游。更新后逐张检查内容与可读性，核对中英文 README 引用及 `screenshots.json` 中的四张市场展示图；文本隐私扫描不会识别图片中的真实账号或登录凭据。

离线测试和模拟 UI 检查不能代替真实账号、所有模型或所有平台的兼容性验证。更详细的协议与隔离说明见[实现说明](IMPLEMENTATION.md)。

## 本地打包

```sh
pnpm check
pnpm pack
```

将生成的 `.tgz` 文件路径传给 `node scripts/check-archive.mjs`，检查必需文件、包名与版本、临时路径及常见文本凭据模式。验证后，可在支持本地安装包的 Harness 插件管理入口安装。

`pnpm pack` 的 `prepack` 会重新构建并检查元数据与入口。Git 安装则通过 `prepare` 生成 `dist/`；npm 发布包已包含编译文件。

## 目录与产物

以下路径均相对仓库根目录：

| 路径 | 约定 |
| --- | --- |
| `src/` | 插件宿主模块的 TypeScript 源码。 |
| `client.js` | 已提交的浏览器入口，宿主和开发预览加载同一份文件；本项目没有 `src/client.ts` 构建步骤。 |
| `scripts/`、`tests/` | 开发与检查脚本、自动化测试。 |
| `icons/` | 插件图标。 |
| `docs/assets/` | 文档正式引用的演示截图，登记在 `screenshots.json`。 |
| `docs/prototype/` | 离线设置页原型、维护约定及历史验证截图，不进入 npm 发布包。 |
| `docs/CHECKIN-VERIFICATION.md` | 签到真实验证记录与尚待完成的验收边界。 |
| `test-results/ui/` | 临时预览和 UI 检查截图，由 Git 忽略，CI 从这里收集失败截图。 |
| `dist/` | 构建产物，由 Git 忽略，不手动提交。 |
| `.preview-data/` | 普通预览的独立本机数据，可能包含登录凭据，由 Git 忽略。 |

## CI 与发行

分支推送和 Pull Request 会在 Node.js 22/24 上运行 `pnpm check`、打包和归档检查，另有 Chrome UI 检查与 Harness 插件安装检查。安装检查使用 `bowenliang123/dsh-plugin-checker`，目标 Harness 为 `0.2.2-rc.5`。检查通过的 `.tgz` 与 `SHA256SUMS` 保存为工作流产物。

普通提交不升级版本，也不发布 npm。正式发行由维护者显式准备版本、推送匹配标签，工作流通过 npm Trusted Publishing（OIDC）发布；npm 发布成功后再重钉插件索引。维护者步骤以[发布与插件索引](../RELEASE.md)为准。
