<div align="center">

<img src="icons/dsh-dpoubaogongzuo-256.png" width="96" alt="Doubao Gongzuo icon" />

# Doubao Gongzuo · 豆包工作

**Bring Doubao Work models to DeepSeek Harness.**

Browser sign-in · Account pool and automatic switching · Model settings and tests · Credits and automatic check-in

[![npm version](https://img.shields.io/npm/v/dsh-dpoubaogongzuo?logo=npm)](https://www.npmjs.com/package/dsh-dpoubaogongzuo)
[![npm downloads](https://img.shields.io/npm/dt/dsh-dpoubaogongzuo?logo=npm)](https://www.npmjs.com/package/dsh-dpoubaogongzuo)
[![GitHub stars](https://img.shields.io/github/stars/fa7679/dsh-dpoubaogongzuo?style=flat&logo=github)](https://github.com/fa7679/dsh-dpoubaogongzuo/stargazers)
[![CI](https://github.com/fa7679/dsh-dpoubaogongzuo/actions/workflows/ci.yml/badge.svg)](https://github.com/fa7679/dsh-dpoubaogongzuo/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[简体中文](README.md) · English

[Install and update](#install-and-update) · [Quick start](#quick-start) · [Features](#features) · [FAQ](#faq) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/fa7679/dsh-dpoubaogongzuo/issues)

</div>

Sign in through your browser and use your own Doubao Work account directly in Harness, without deploying a separate proxy. Keep accounts, models, and credits in one place. Pick a model to start chatting with streaming replies, visible reasoning, and tool calls handled by Harness.

This README describes the current source tree. See the [changelog](CHANGELOG.md) for release status and changes; npm and offline packages contain released versions.

> An unofficial third-party plugin with no affiliation with Doubao, ByteDance, or the operators of DeepSeek / DeepSeek Harness. A valid account with Work access is required. Model calls and tests may consume Work allowance. See [Security](SECURITY.md).

## Screenshots

| Browser sign-in, quick setup | Multiple accounts, one panel |
| :---: | :---: |
| [![Bring Doubao Work to Harness and start in three steps](docs/assets/market-overview.png)](docs/assets/market-overview.png) | [![Account status, credits, check-in, and opt-in account pooling](docs/assets/market-accounts.png)](docs/assets/market-accounts.png) |
| **Choose models and test them in one place** | **Check credits while you chat** |
| [![Model catalog, reasoning settings, and availability tests](docs/assets/market-models.png)](docs/assets/market-models.png) | [![Check balances, refresh credits, and switch accounts beside the input](docs/assets/market-credits.png)](docs/assets/market-credits.png) |
| **New: account pool and member selection** | **New: check-in results at a glance** |
| [![Accounts checked when settings open, with automatic switching enabled and pool members selected](docs/assets/account-pool-demo.png)](docs/assets/account-pool-demo.png) | [![Two demo accounts checked in, showing the result summary, completion badges, and updated credits](docs/assets/checkin-demo.png)](docs/assets/checkin-demo.png) |

Screenshots use demo data from the current source preview. The account-pool image shows manually enabled switching and selected members; automatic switching is off by default. The message input is a development mockup. Click to view full size. Actual models, multipliers, balances, and availability depend on Doubao's response; credits are query snapshots.

The check-in screenshot shows **20 demo credits** claimed per account without contacting the real check-in service. It does not represent the reward amount of an actual activity.

<details>
<summary>Show dark theme and narrow layout</summary>

![Doubao Gongzuo dark theme](docs/assets/dark-demo.png)

<img src="docs/assets/mobile-demo.png" width="390" alt="Doubao Gongzuo account management on a narrow screen" />

</details>

## Install and update

Before installing, you need:

- **DeepSeek Harness** with third-party bundle support. Host interfaces were checked against `0.2.2-rc.5`; see the [compatibility notes (Chinese)](docs/DEVELOPMENT.md#环境准备).
- A Doubao account with access to **Work mode**.
- **Chrome or Edge on the computer running the plugin**, for sign-in in a separate window and check-in in headless mode.

### Install in Harness

Open the installation entry in the plugin manager, enter the npm package name, and follow the prompts to install and enable it:

```text
dsh-dpoubaogongzuo
```

The npm release includes compiled files. Check for updates in the plugin manager and restart if prompted by the host.

<details>
<summary>Other options: CLI, Git, offline package, and custom index</summary>

**CLI:** If the Harness CLI is configured, run the commands below. Replace `web` with your actual profile:

```sh
# Install
dsh plugin --profile web add dsh-dpoubaogongzuo

# Update to the latest release
dsh plugin --profile web update dsh-dpoubaogongzuo@latest
```

**Git:** Enter the repository URL in the plugin manager:

```text
https://github.com/fa7679/dsh-dpoubaogongzuo.git
```

Git installations compile locally. If the host asks you to allow build scripts, allow them in the relevant profile and retry.

**Offline package:** Download `dsh-dpoubaogongzuo-1.0.1-beta.4.tgz` from [GitHub Releases](https://github.com/fa7679/dsh-dpoubaogongzuo/releases), verify it against `SHA256SUMS` from the same release, and install it through the host's local package installation entry.

**Custom index:** Harness versions supporting format 1 custom plugin indexes can add this project's index under **插件 → 发现 (Plugins → Discover)**:

```text
https://raw.githubusercontent.com/fa7679/dsh-dpoubaogongzuo/main/market-index.json
```

The index points to published npm packages. See the [publishing guide (Chinese)](RELEASE.md#给使用者) for more installation and index details.

</details>

Install through the Harness plugin manager or CLI. Running `npm install` alone does not enable the plugin in the host.

## Quick start

The settings interface uses Chinese labels.

1. **Sign in:** Open **设置 → 豆包 → 账号 (Settings → Doubao → Accounts)**, choose **添加豆包账号 (Add Doubao account)**, and complete sign-in in the separate browser window.
2. **Choose models:** Open **模型 (Models)** and review the catalog synced after sign-in. If it has not loaded, choose **同步在线目录 (Sync live catalog)**. Enable the models you want, adjust their settings, and select **保存模型配置 (Save model settings)**.
3. **Start chatting:** Return to your conversation and select a model under **豆包工作 · Doubao Work** in the model picker.

For fallback across accounts, turn on **自动切换 (Automatic switching)** under **账号池 (Account pool)** on the Accounts tab, then select its members. The first activation adds only the current account; newly added or imported accounts must be selected separately.

> **Still waiting after sign-in?** If the plugin reports a missing Work request identity, switch to Doubao **Work mode** in the browser window it opened, **send one message yourself**, and return to the plugin to wait for verification. The sign-in flow does not send that message for you.

## Features

### Account pool and automatic switching

Use **账号 (Accounts)** to add, rename, switch, or remove accounts, and check sign-in status and available allowance. Browser sign-in uses a separate Chrome / Edge profile without reading or modifying your existing browser or Doubao client profiles. Signing in to the same user again updates the existing session.

When you open plugin settings with saved accounts and no sign-in in progress, the plugin runs a read-only check only for accounts that have never been checked or whose last check was at least 24 hours ago, updating sign-in status and attempting to refresh balances. Results are saved locally per account, so reopening settings or restarting the plugin does not reset the interval. Switching tabs or refreshing state in the background does not repeat the check. You can choose **检查全部账号 (Check all accounts)** at any time to check manually; signing in again or importing a session makes that account due for another check. Authentication failures from actual model requests also update the corresponding account's status directly. Account checks do not trigger check-in or send model conversations.

**Automatic switching is off by default.** While off, requests use the manually selected current account. While on, new conversation requests use only selected pool members: the current account takes priority if it is a member; otherwise, the plugin chooses an available member in account-list order. Keep at least one member selected. Newly added or imported accounts stay outside the pool until selected.

The plugin tries another member only before any upstream progress is observed and when the service explicitly reports **insufficient account allowance** or **an account-level rate limit**. Each account is tried at most once per request; accounts with either error are skipped for 60 seconds. Expired sessions, verification challenges, network errors, generic rate limits, and responses already in progress do not trigger fallback. If no member is available, the request returns an error.

Automatic selection preserves your manually selected current account. Running requests retain the pool configuration from their start. Account checks, credit refreshes, and check-in still cover all saved accounts; model tests in settings use the manually selected current account.

### Account backups and migration

Account rows show credits and check-in results; click a balance to expand its allowance details. Use **导出全部 (Export all)** in the bottom toolbar to back up accounts, or import a JSON backup created by this plugin. Imports verify identities through read-only requests, merge matching users, and report each result. Each file supports up to **2 MiB / 50 accounts**. Backups transfer accounts only, without model settings or quota data. If accounts already exist, imports preserve the current selection.

**Backups contain unencrypted login credentials, including cookies. Do not share or upload them.** Expired sessions require signing in again.

### Model settings and tests

Use **模型 (Models)** to search by name or key, use the **仅显示已启用 (Enabled only)** switch to show all or only enabled models, and review the credit multipliers returned by the catalog.

| Setting | What it does |
| --- | --- |
| Enabled models | Choose which models appear in the Harness model picker. |
| Thinking | Request thinking on or off, subject to the model's support. |
| Default reasoning level | Choose from the levels provided by the live catalog. |
| Context length | Adjust the context budget used by the plugin. |

Changes remain drafts until you choose **保存模型配置 (Save model settings)**. Context budgets and default output lengths are plugin settings, rather than guarantees of the upstream model's actual limits.

After saving, use **测试模型 (Test model)** to check one model, or **测试启用模型 (Test enabled models)** to test enabled models in sequence and view each result and duration. Both test actions start immediately without a confirmation dialog. **Model tests send real requests and may consume Work allowance.** Account checks and credit refreshes use read-only endpoints without sending model conversations.

### Credits in a conversation

The entry to the right of the message input shows the current account's credits. Open it to view balances across accounts, refresh all accounts, switch manually, or open settings. Promotional credits explicitly reported as expiring within the next **seven days** are shown separately. Unavailable balances appear as `—`.

This balance belongs to your manually selected current account. With automatic switching enabled, a conversation may use a different pool member without changing that manual selection.

### Manual and automatic check-in

The Accounts tab offers **一键签到 (Check in all)**. Clicking it processes all saved accounts in order, skips accounts already checked in today, and continues after an individual failure. Each account needing a check uses a disposable headless Chrome or Edge process without opening browser windows; Chrome or Edge must still be installed locally. The official Doubao activity page generates its signed request. The plugin checks account identity before and after the claim and confirms the activity state; its temporary browser profile is removed when the run ends. Expired sessions or verification requirements prompt you to sign in again without opening another window automatically.

“Today” follows Beijing time (`Asia/Shanghai`, UTC+8). When check-in finishes, the result summarizes how many accounts claimed a new reward, were already checked in, had no available activity, or failed. Failure reasons also appear in the result message and the corresponding account row.

**Automatic check-in is off by default** and can be enabled on the Accounts tab. Enabling it immediately checks for unclaimed daily rewards. The plugin also checks at startup and once per minute while running; after sign-in, any missed daily claim is picked up by the next check at the latest. It covers all saved accounts, regardless of account pool membership, and skips accounts already checked in that day using Beijing time. Automatic claims use the same sequential, isolated headless browser sessions.

Temporary failures are retried at least one hour apart, with at most three automatic attempts per account per day. Expired sessions, risk-control challenges, missing request identity, unconfirmed results, and reward delivery failures require manual review instead of automatic resubmission. Turning the switch off stops further automatic work and cancels ongoing automatic check-in; manual check-in is unaffected.

Harness and the plugin must remain running. Check-in cannot run while the host is stopped or the computer is shut down or asleep; the plugin checks for missing daily claims when it resumes. If a result is uncertain, check the official page before retrying manually.

As of December 2, 2026, two accounts have completed new 200-credit claims through the plugin's production check-in flow and passed the balance readback. The headless browser preserves matching User-Agent and Client Hints and uses native browser pointer events for the official page button. See the [verification record (Chinese)](docs/CHECKIN-VERIFICATION.md).

### Activity and diagnostics

**活动记录 (Activity)** groups local operation results by Beijing time and keeps up to 200 records across restarts, within a 1 MiB log budget that removes the oldest entries first. Successful operations use compact rows; failures show safe reasons, advice, and expandable details. The **仅看异常 (Exceptions only)** switch includes failed and partially completed batches. Refresh, clear, and copy failure details are available.

Records preserve account-name snapshots after an account is renamed or removed. Check-in and bulk quota refreshes retain per-account outcomes; already-claimed and unavailable rewards are not counted as new claims. Logs exclude cookies, User-Agent, device parameters, conversation content, and raw upstream exceptions.

**诊断 (Diagnostics)** summarizes plugin, account, and model status and lets you copy redacted diagnostics. When reporting an issue, include the Harness version, plugin version, reproduction steps, and diagnostic information.

## Supported scope and notes

- **Supported:** Text workflows, streaming replies, visible reasoning, and Harness tool handoff. Harness handles tool execution and approval; the plugin passes requests and results for tools declared in the current turn.
- **Unavailable:** Image input, image generation, Doubao client CUA, and cloud computers.
- **Account pool:** Automatic switching requires opting in. It tries another selected account only for explicit account allowance or rate-limit errors before any upstream progress is observed.
- **Check-in:** Manual claims and opt-in automatic check-in cover all saved accounts. Automatic check-in requires the host to be running. Check the official page before retrying an unconfirmed result or responding to a verification requirement.
- **Locally stored sessions:** Session files and account backups are unencrypted. See [Security](SECURITY.md) for permissions and data handling boundaries.

The Doubao Work protocol is not a stable public API. Upstream changes may affect sign-in or model calls. A listed model does not guarantee account access, and balances and multipliers are not a live bill. Use accounts you own or are authorized to access.

## FAQ

<details>
<summary>Why are the settings page or models missing after installation?</summary>

Check that the plugin is enabled, inspect Harness loading errors, and restart if prompted. Git installations also need permission to run build scripts. After signing in, sync the catalog, enable the models you need, and save. Avoid enabling another plugin that registers the same `doubao` provider.

</details>

<details>
<summary>Do I need a Doubao API key? Can I sign in on a remote server?</summary>

This plugin uses a Doubao Work login session, rather than a Volcengine Ark API key. Browser sign-in opens Chrome / Edge on the machine running the plugin, and you need to interact with that window. Accessing a remote Harness page does not open the sign-in window on the visitor's computer.

</details>

<details>
<summary>What if a session expires, allowance runs out, or a model request fails?</summary>

First check sign-in status, Work permissions, and allowance on the Accounts tab. If the session expires or verification is required, add the account again and complete sign-in or verification in the separate browser. If allowance runs out, switch manually, or enable automatic switching and select accounts with available allowance. Automatic switching does not replay responses already in progress or handle expired sessions and network errors. If the problem persists, check Diagnostics and include redacted information in your report.

</details>

<details>
<summary>What if switching to a Doubao model fails during context compaction?</summary>

Run the Harness `/compact` command or start a new conversation before switching. The configured context length is a budget advertised to Harness; you can raise it when appropriate, but this does not change Doubao's actual context capability. Harness controls compaction policy and thresholds, which this plugin cannot adjust.

</details>

<details>
<summary>Where is local data stored? How do I migrate accounts?</summary>

The default location is `~/.config/dsh-dpoubaogongzuo/state.json`. If `APPDATA` or `XDG_CONFIG_HOME` is set, the corresponding configuration directory is used; `DOUBAO_DOCK_HOME` can specify a separate directory. Use account export and import to migrate accounts. Backups contain unencrypted login credentials, the destination machine still needs access to Doubao, and expired sessions require signing in again.

</details>

## Development and contribution

You need Node.js `^22.19.0 || >=24.9.0` and pnpm `10.18.3`. Run from the repository root:

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm dev --demo
```

The demo preview uses simulated accounts and a mock upstream service without consuming real allowance. See the [development guide (Chinese)](docs/DEVELOPMENT.md) for setup, browser checks, screenshot updates, and local packaging.

| Document | Contents |
| --- | --- |
| [Development guide (Chinese)](docs/DEVELOPMENT.md) | Setup, preview, automated checks, and directory conventions. |
| [Implementation notes](docs/IMPLEMENTATION.md) | Protocol adaptation, tool handoff, and verification boundaries. |
| [Check-in verification record (Chinese)](docs/CHECKIN-VERIFICATION.md) | Live claim results, browser corrections, and remaining verification. |
| [Upstream support requirements (Chinese)](docs/UPSTREAM-SUPPORT.zh.md) | Future integrations and their acceptance criteria. |
| [Publishing and plugin indexes](RELEASE.md) | npm publishing, release checks, and index maintenance. |
| [Changelog](CHANGELOG.md) | Changes in each version. |

Give the project a Star on [GitHub](https://github.com/fa7679/dsh-dpoubaogongzuo), and share feedback and improvements through [Issues](https://github.com/fa7679/dsh-dpoubaogongzuo/issues) or a pull request.

## License and acknowledgments

Licensed under [MIT](LICENSE). See [Third-party notices and acknowledgments](THIRD_PARTY_NOTICES.md) for reference projects, dependencies, and their licenses.

Doubao, 字节跳动 / ByteDance, DeepSeek, and DeepSeek Harness names and trademarks belong to their respective owners and are used only to identify compatible services.


## 来源与改进

本插件基于上游 [豆包驿站（dsh-doubao-dock）](https://github.com/Jensen0925/dsh-doubao-dock) 改进而来，由 [fa7679](https://github.com/fa7679) 重新打包发布为独立插件 `dsh-dpoubaogongzuo`。

相对上游，本分支包含以下本地修复，并已随包提供：

- 登录/设置页主按钮配色修正，避免按钮不可见。
- 请求 URL 补齐浏览器指纹 `fp`，避免豆包服务端以 710022004 拒绝请求。
- 通过无头浏览器签名中继补齐 `a_bogus`。
- 会话复用，减少豆包工作侧栏反复新建会话。
- 提示词长度预算与伪工具标记过滤，减少超长会话失败和模型输出乱码。

这些改动位于插件代码内，作为独立 GitHub 插件安装，避免仅修改 node_modules 在重启或升级时丢失。
