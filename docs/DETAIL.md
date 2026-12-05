# Doubao Gongzuo

**Bring Doubao Work to Harness. Keep accounts, models, and credits in one place.**

Use your own Doubao Work account to choose models, receive streamed replies and reasoning, and hand tool requests to DeepSeek Harness for execution. No separate proxy service is needed.

- **Keep accounts organized:** review status and credits together, switch manually, configure an account pool, and import or export backups.
- **Choose models with confidence:** sync the online catalog, enable and configure what you need, and test models individually or in a batch.
- **Take fewer detours:** check credits and switch accounts beside the message input; check in all saved accounts from settings or opt into automatic check-in.

> Screenshots use demo data from version 0.4.0; availability depends on your installed version. A valid Doubao Work account with the required permissions is needed.

## Start in three steps

1. **Sign in:** install and enable the plugin, open Settings → Doubao → Accounts, and add an account through the separate browser window.
2. **Enable models:** sync the catalog on the Models tab, select the models you want, adjust their settings, and save.
3. **Start a conversation:** choose a model under **豆包工作 · Doubao Work** in the Harness model selector.

Chrome or Edge must be installed **on the machine running the plugin**. Sign-in uses a separate browser profile without reading or modifying existing browser or Doubao client profiles. If Work request identity information is missing, switch that window to **Work**, send one message yourself, then return to the plugin.

## Accounts, credits, and check-in

Add, rename, switch, or remove accounts; expand credit balances for allowance details, or import a backup and export all accounts from the bottom toolbar. The credits panel beside the message input can refresh all accounts, switch manually, or open settings. **Balances are query snapshots, not real-time bills.** Unavailable balances appear as `—`.

**Automatic account switching is off by default.** Enable it and select pool members; the manual account takes priority when included, while new accounts stay outside the pool until selected. Another member is tried only after an explicit account quota or account-level rate-limit error before any upstream processing progress is observed, at most once per account per request. Started responses, expired sessions, verification, and network errors do not trigger switching and resending. Automatic routing preserves your manual selection; checks and check-in still cover all saved accounts.

**Check in all is triggered by your click.** It processes accounts sequentially in isolated headless Chrome / Edge processes without opening windows. Completed accounts are skipped, and one failure does not block the rest. Eligibility and rewards depend on Doubao. See the [verification record (Chinese)](CHECKIN-VERIFICATION.md).

**Automatic check-in is off by default.** Enable it on the Accounts tab to check immediately, at plugin startup, and once per minute while running. After sign-in, any missed daily claim is picked up by the next check at the latest. All saved accounts are included, with completed accounts skipped using Beijing time. Manual and automatic claims share one sequential browser queue; turning automatic check-in off leaves manual work running. Temporary failures are retried at least one hour apart, with at most three automatic attempts per account per day. Expired sessions, risk-control challenges, missing request identity, unconfirmed results, and reward delivery failures require manual review. The host must be running; checks resume after the host restarts or the computer wakes. Check the official page before retrying an unconfirmed result.

## Model settings and scope

Search models, filter enabled ones, review credit multipliers, and configure thinking, reasoning level, and context budget. **Save to apply changes.** Models and reasoning levels come from Doubao Work; availability depends on account permissions. Context budgets and default output lengths are plugin settings rather than actual model limits. Model tests start real requests immediately and **may consume Work allowance**.

Supports text, streaming, visible reasoning, and Harness tool handoff. Harness handles tool execution and approval. Image input, image generation, Doubao client CUA, and cloud computers are not currently supported.

**Sessions are stored locally in plain text; backups contain credentials including cookies. Keep them private.** The Diagnostics tab provides redacted information without login credentials. Doubao controls permissions, verification, and quota; upstream changes may affect functionality. This is an unofficial third-party project with no affiliation with Doubao, ByteDance, or DeepSeek.

See the [README](../README.en.md) for installation and development, [Security](../SECURITY.md) for data handling, and [Third-party notices](../THIRD_PARTY_NOTICES.md) for reference projects and licenses.
