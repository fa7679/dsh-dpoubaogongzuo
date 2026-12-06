/* Doubao Gongzuo browser entry. React and slot services are owned by Harness. */
window.__ModuleLoader__.load({
  id: 'dsh-dpoubaogongzuo',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React
    const ROUTE = '/plugins/dsh-dpoubaogongzuo'
    const ACCOUNT_BACKUP_MAX_BYTES = 2 * 1024 * 1024
    const ACCOUNT_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000
    const MIN_CONTEXT_WINDOW = 81920
    const MAX_CONTEXT_WINDOW = 1000000
    const CSS = `
.dbd{container:dbd-settings / inline-size;min-width:0;--dbd-bg:var(--dsw-alias-bg-base,#fff);--dbd-panel:var(--dsw-alias-bg-layer-1,#f8faf9);--dbd-ink:var(--dsw-alias-label-primary,#1d2925);--dbd-muted:var(--dsw-alias-label-secondary,#77817c);--dbd-line:var(--dsw-alias-border-l1,#e6ebe8);--dbd-accent:#198568;--dbd-wash:#edf7f2;--dbd-error:#c3514d;color:var(--dbd-ink);font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;width:100%;max-width:none;padding:32px 0 26px;box-sizing:border-box;margin:0 auto}
.dbd *{box-sizing:border-box}
.dbd button,.dbd input,.dbd select{font:inherit}
.dbd button{cursor:pointer}
.dbd button:disabled{cursor:not-allowed;opacity:.5}
.dbd button:focus-visible,.dbd a:focus-visible,.dbd input:focus-visible,.dbd select:focus-visible{outline:3px solid #74bca8;outline-offset:3px}
.dbd a{color:var(--dbd-accent);text-decoration:none}
.dbd a:hover{text-decoration:underline}
.dbd h1,.dbd h2,.dbd h3,.dbd p{margin:0}
.dbd svg{display:block;flex-shrink:0}
.dbd .dbd-top,.dbd .dbd-brand,.dbd .dbd-row,.dbd .dbd-actions,.dbd .dbd-section-head,.dbd .dbd-account-top,.dbd .dbd-model-heading{display:flex;align-items:center}
.dbd-top{justify-content:space-between;gap:24px;margin-bottom:25px}
.dbd-brand{gap:13px}
.dbd-logo{overflow:hidden;width:44px;height:44px;border-radius:14px;background:var(--dbd-wash);color:var(--dbd-accent);display:grid;place-items:center;border:1px solid color-mix(in srgb,var(--dbd-accent) 15%,transparent)}
.dbd h1{font-size:20px;line-height:1.4;font-weight:650;letter-spacing:-.4px}
.dbd-subtitle{font-size:12px;color:var(--dbd-muted);margin-top:3px!important}
.dbd-version{border:1px solid var(--dbd-line);border-radius:6px;padding:3px 7px;font:11px ui-monospace,SFMono-Regular,monospace;color:var(--dbd-muted);white-space:nowrap}
.dbd-link-button{display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:#000;padding:4px;font-size:12px}
.dbd-link-button .dbd-star{color:#F5B942}
.dbd-top-right{display:flex;align-items:center;gap:16px}
.dbd-tabs{display:flex;gap:27px;border-bottom:1px solid var(--dbd-line);margin-bottom:27px;overflow-x:auto}
.dbd-tab{display:flex;align-items:center;gap:7px;white-space:nowrap;border:0;background:none;color:var(--dbd-muted);padding:0 1px 14px;font-size:13px;border-bottom:2px solid transparent;margin-bottom:-1px}
.dbd-tab[aria-selected=true]{color:var(--dbd-accent);border-bottom-color:var(--dbd-accent);font-weight:600}
.dbd-tab-count{min-width:18px;font-size:10px;line-height:18px;border-radius:5px;background:var(--dbd-panel);color:var(--dbd-muted);padding:0 5px;text-align:center}
.dbd-section-head{justify-content:space-between;gap:16px;margin-bottom:17px;flex-wrap:wrap}
.dbd h2{font-size:16px;font-weight:650;letter-spacing:-.2px}
.dbd-description{font-size:12px;color:var(--dbd-muted);margin-top:4px!important}
.dbd-actions{gap:8px;flex-wrap:wrap}
.dbd-btn{display:inline-flex;justify-content:center;align-items:center;gap:6px;min-height:34px;border-radius:7px;border:1px solid var(--dbd-line);background:var(--dbd-bg);color:var(--dbd-ink);padding:6px 11px;font-size:12px;line-height:20px;transition:background .15s,border-color .15s}
.dbd-btn:hover:not(:disabled){background:var(--dbd-panel);border-color:color-mix(in srgb,var(--dbd-ink) 24%,var(--dbd-line))}
.dbd-btn-primary{background:var(--dbd-accent);border-color:var(--dbd-accent);color:#fff}
.dbd-btn-primary:hover:not(:disabled){background:#126f57;border-color:#126f57}
.dbd-btn-quiet{background:transparent;border-color:transparent;color:var(--dbd-muted)}
.dbd-btn-danger{color:var(--dbd-error)}
.dbd-notice{display:flex;align-items:flex-start;gap:10px;background:var(--dbd-wash);border:1px solid color-mix(in srgb,var(--dbd-accent) 17%,transparent);padding:13px 15px;border-radius:9px;color:var(--dbd-accent);font-size:12px;margin-bottom:20px}
.dbd-notice strong{display:block;font-weight:600;margin-bottom:2px}
.dbd-notice p{color:var(--dbd-muted)}
.dbd-notice svg{margin-top:2px}
.dbd-notice-warning{background:#fff9ed;border-color:#efddb7;color:#a47724}
.dbd-flash{display:flex;align-items:center;gap:9px;border-radius:8px;padding:11px 13px;margin-bottom:18px;background:var(--dbd-wash);color:var(--dbd-accent);font-size:12px}
.dbd-flash-error{background:color-mix(in srgb,var(--dbd-error) 8%,var(--dbd-bg));color:var(--dbd-error)}
.dbd-flash .dbd-icon-btn{margin-left:auto}
.dbd-icon-btn{display:inline-flex;align-items:center;justify-content:center;padding:4px;background:none;border:0;color:inherit;border-radius:5px}
.dbd-account-list{border:1px solid var(--dbd-line);border-radius:11px;overflow:hidden}
.dbd-account{position:relative;padding:21px 22px;background:var(--dbd-bg)}
.dbd-account+.dbd-account{border-top:1px solid var(--dbd-line)}
.dbd-account[data-active=true]{background:color-mix(in srgb,var(--dbd-accent) 3%,var(--dbd-bg))}
.dbd-account[data-active=true]:before{position:absolute;content:"";width:3px;left:0;top:16px;bottom:16px;background:var(--dbd-accent);border-radius:0 3px 3px 0}
.dbd-account-top{gap:9px;margin-bottom:10px;flex-wrap:wrap}
.dbd-account-name{font-size:14px;font-weight:600;min-width:0;max-width:100%;overflow-wrap:anywhere}
.dbd-badge{display:inline-flex;align-items:center;gap:5px;border-radius:5px;padding:2px 6px;font-size:10px;font-weight:500;background:var(--dbd-panel);color:var(--dbd-muted);white-space:nowrap}
.dbd-badge-green{color:var(--dbd-accent);background:var(--dbd-wash)}
.dbd-account-body{display:flex;justify-content:space-between;align-items:center;gap:20px}
.dbd-account-meta{display:flex;gap:12px;align-items:center;flex-wrap:wrap;color:var(--dbd-muted);font-size:11px}
.dbd-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.dbd-endpoint{font-size:11px;color:var(--dbd-muted);margin-top:7px;word-break:break-all}
.dbd-health{display:inline-flex;align-items:center;gap:5px}
.dbd-dot{width:6px;height:6px;border-radius:50%;background:#a8afaa;display:inline-block;flex:none}
.dbd-dot-good{background:#35a37c}
.dbd-dot-bad{background:#d47768}
.dbd-account .dbd-actions{flex-wrap:nowrap}
.dbd-account .dbd-btn{min-height:29px;padding:3px 8px;font-size:11px}
.dbd-footnote{display:flex;gap:7px;align-items:flex-start;font-size:11px;color:var(--dbd-muted);margin-top:15px;line-height:1.7}
.dbd-footnote svg{margin-top:2px}
.dbd-empty{border:1px dashed var(--dbd-line);border-radius:11px;text-align:center;padding:45px 24px;background:var(--dbd-panel)}
.dbd-empty-icon{width:48px;height:48px;border:1px solid var(--dbd-line);border-radius:14px;display:grid;place-items:center;margin:0 auto 14px;background:var(--dbd-bg);color:var(--dbd-accent)}
.dbd-empty h3{font-size:14px;font-weight:600;margin-bottom:6px}
.dbd-empty p{font-size:12px;color:var(--dbd-muted);max-width:400px;margin:0 auto 17px}
.dbd-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:27px;padding:20px 0;border-top:1px solid var(--dbd-line)}
.dbd-step{display:flex;gap:10px}
.dbd-step-number{width:21px;height:21px;flex:none;display:grid;place-items:center;background:var(--dbd-wash);border-radius:6px;font:11px ui-monospace,monospace;color:var(--dbd-accent)}
.dbd-step strong{font-size:12px;font-weight:550}
.dbd-step p{font-size:11px;color:var(--dbd-muted);margin-top:3px}
.dbd-bottom{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-top:35px;padding-top:15px;border-top:1px solid var(--dbd-line);font-size:10px;color:var(--dbd-muted)}
.dbd-bottom-status{display:flex;align-items:center;gap:5px;white-space:nowrap}
.dbd-toolbar{display:flex;justify-content:space-between;gap:10px;margin-bottom:16px}
.dbd-search{position:relative;max-width:330px;flex:1}
.dbd-search svg{position:absolute;left:11px;top:10px;color:var(--dbd-muted)}
.dbd input,.dbd select{color:var(--dbd-ink);background:var(--dbd-bg);border:1px solid var(--dbd-line);border-radius:7px;padding:8px 10px;min-height:35px;font-size:12px;width:100%}
.dbd input::placeholder{color:var(--dbd-muted);opacity:.75}
.dbd-search input{padding-left:34px}
.dbd-toolbar select{width:auto}
.dbd-model-list{display:flex;flex-direction:column;border:1px solid var(--dbd-line);border-radius:10px;overflow:hidden}
.dbd-model{background:var(--dbd-bg);padding:18px 20px}
.dbd-model+.dbd-model{border-top:1px solid var(--dbd-line)}
.dbd-model-heading{gap:12px}
.dbd-model-title{flex:1;min-width:0;cursor:pointer}
.dbd-model-title strong{font-size:13px;font-weight:600;word-break:break-word}
.dbd input.dbd-model-check{width:16px;height:16px;min-height:16px;flex:none;margin:0;padding:0;accent-color:var(--dbd-accent);cursor:pointer}
.dbd input.dbd-model-check:disabled{cursor:not-allowed;opacity:.6}
.dbd-model-tags{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:12px 0 0 28px}
.dbd-model details{margin:11px 0 0 28px}
.dbd-model summary{color:var(--dbd-muted);font-size:11px;cursor:pointer;list-style:none}
.dbd-model summary:before{content:"\uFF0B ";font-size:12px}
.dbd-model details[open] summary:before{content:"\u2212 "}
.dbd-model-fields{padding-top:14px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.dbd-field{display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--dbd-ink)}
.dbd-field span{font-size:11px;color:var(--dbd-muted)}
.dbd-checks{display:flex;gap:17px;margin-top:15px;flex-wrap:wrap}
.dbd-check{display:inline-flex;gap:7px;align-items:center;font-size:11px}
.dbd-check input{width:13px;min-height:13px;height:13px;margin:0;accent-color:var(--dbd-accent)}
.dbd-savebar{position:sticky;bottom:12px;border:1px solid var(--dbd-line);background:var(--dbd-bg);padding:12px 15px;border-radius:9px;display:flex;justify-content:space-between;align-items:center;gap:15px;margin-top:18px;box-shadow:0 5px 18px #00000007}
.dbd-savebar-text{font-size:11px;color:var(--dbd-muted)}
.dbd-savebar-text[data-dirty=true]{color:var(--dbd-accent)}
.dbd-records{border:1px solid var(--dbd-line);border-radius:10px;overflow:hidden}
.dbd-record{display:grid;grid-template-columns:24px 1fr auto;gap:9px;align-items:start;padding:15px 17px}
.dbd-record+.dbd-record{border-top:1px solid var(--dbd-line)}
.dbd-record-icon{width:22px;height:22px;border-radius:6px;display:grid;place-items:center;background:var(--dbd-wash);color:var(--dbd-accent)}
.dbd-record-icon[data-status=error]{background:color-mix(in srgb,var(--dbd-error) 8%,var(--dbd-bg));color:var(--dbd-error)}
.dbd-record-title{font-size:12px}
.dbd-record-detail{font-size:11px;color:var(--dbd-muted);margin-top:3px;word-break:break-word}
.dbd-record-time{font-size:10px;color:var(--dbd-muted);padding-top:3px;white-space:nowrap}
.dbd-diagnostic-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dbd-diagnostic-card{padding:19px;border:1px solid var(--dbd-line);border-radius:10px}
.dbd-diagnostic-card h3{font-size:11px;color:var(--dbd-muted);font-weight:400;margin-bottom:9px}
.dbd-diagnostic-card strong{font-size:13px;font-weight:550;word-break:break-all}
.dbd-diagnostic-card p{font-size:11px;color:var(--dbd-muted);margin-top:7px;word-break:break-all}
.dbd pre{font-size:11px;line-height:1.75;white-space:pre-wrap;word-break:break-all;background:var(--dbd-panel);border:1px solid var(--dbd-line);padding:15px;border-radius:8px;margin:17px 0 0;max-height:370px;overflow:auto}
.dbd-modal-backdrop{position:fixed;inset:0;background:#111a2580;backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:24px;z-index:10000}
.dbd-modal{background:var(--dbd-bg);color:var(--dbd-ink);border:1px solid var(--dbd-line);box-shadow:0 25px 80px #0003;border-radius:14px;width:460px;max-width:100%;max-height:calc(100vh - 48px);overflow:auto;padding:25px}
.dbd-modal-heading{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px}
.dbd-modal h2{font-size:17px}
.dbd-form{display:flex;flex-direction:column;gap:17px}
.dbd-form input{font-size:12px;min-height:39px}
.dbd-key-field{position:relative}
.dbd-key-field input{padding-right:55px}
.dbd-key-field button{position:absolute;right:6px;top:7px;border:0;background:none;font-size:11px;color:var(--dbd-muted);padding:4px}
.dbd-modal-actions{display:flex;justify-content:flex-end;gap:8px;padding-top:8px;margin-top:6px}
.dbd-modal .dbd-footnote{margin-top:1px}
.dbd-modal .dbd-flash{margin-bottom:0}
.dbd textarea{font:11px/1.6 ui-monospace,SFMono-Regular,monospace;color:var(--dbd-ink);background:var(--dbd-bg);border:1px solid var(--dbd-line);border-radius:7px;padding:10px;width:100%;resize:vertical;min-height:82px}
.dbd-login-hint{flex:1;min-width:0}
.dbd-login-status{align-items:center}
.dbd-login-status .dbd-btn{margin-left:auto;white-space:nowrap}
.dbd-account-tools + .dbd-login-status{margin-top:12px}
.dbd-model-source{font-size:10px;color:var(--dbd-muted)}
.dbd-skeleton{height:122px;border:1px solid var(--dbd-line);border-radius:10px;margin-bottom:12px;background:linear-gradient(100deg,var(--dbd-panel) 20%,var(--dbd-bg) 50%,var(--dbd-panel) 80%);background-size:200% 100%;animation:dbd-loading 1.6s infinite}
.dbd-spinning{animation:dbd-spin 1.2s linear infinite}
@keyframes dbd-loading{to{background-position:-200% 0}}
@keyframes dbd-spin{to{transform:rotate(360deg)}}
@media(prefers-color-scheme:dark){.dbd{--dbd-bg:var(--dsw-alias-bg-base,#1b211f);--dbd-panel:var(--dsw-alias-bg-layer-1,#222a26);--dbd-ink:var(--dsw-alias-label-primary,#e2eae5);--dbd-muted:var(--dsw-alias-label-secondary,#92a198);--dbd-line:var(--dsw-alias-border-l1,#333e38);--dbd-accent:#58bf9a;--dbd-wash:#253b31}
.dbd-notice-warning{background:#373124;border-color:#5c4e31;color:#d8b974}
.dbd-btn-primary{color:#102b1f}}
:root[data-theme="dark"] .dbd{--dbd-bg:var(--dsw-alias-bg-base,#1b211f);--dbd-panel:var(--dsw-alias-bg-layer-1,#222a26);--dbd-ink:var(--dsw-alias-label-primary,#e2eae5);--dbd-muted:var(--dsw-alias-label-secondary,#92a198);--dbd-line:var(--dsw-alias-border-l1,#333e38);--dbd-accent:#58bf9a;--dbd-wash:#253b31}
:root[data-theme="dark"] .dbd-notice-warning{background:#373124;border-color:#5c4e31;color:#d8b974}
:root[data-theme="dark"] .dbd-btn-primary{color:#102b1f}
:root[data-theme="light"] .dbd{--dbd-bg:var(--dsw-alias-bg-base,#fff);--dbd-panel:var(--dsw-alias-bg-layer-1,#f8faf9);--dbd-ink:var(--dsw-alias-label-primary,#1d2925);--dbd-muted:var(--dsw-alias-label-secondary,#77817c);--dbd-line:var(--dsw-alias-border-l1,#e6ebe8);--dbd-accent:#198568;--dbd-wash:#edf7f2}
:root[data-theme="light"] .dbd-notice-warning{background:#fff9ed;border-color:#efddb7;color:#a47724}
:root[data-theme="light"] .dbd-btn-primary{color:#fff}
.dbd .dbd-model-heading{justify-content:space-between;flex-wrap:wrap;gap:10px 16px}
.dbd-model-name{display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:0;flex:1}
.dbd-model-name .dbd-model-title{flex:0 1 auto}
.dbd-model-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-left:auto}
.dbd-model-flag{display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border:1px solid var(--dbd-line);border-radius:6px;color:var(--dbd-muted);font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.dbd-model-flag[data-checked=true]{color:var(--dbd-ink);background:var(--dbd-panel)}
.dbd .dbd-model-flag input{width:13px;height:13px;min-height:13px;margin:0;padding:0;flex:none;accent-color:var(--dbd-ink)}
.dbd-model-flag:has(input:disabled){cursor:default;opacity:.65}
.dbd-model-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:10px 0 0 28px;color:var(--dbd-muted);font-size:12px;font-variant-numeric:tabular-nums}
.dbd-model-option{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--dbd-muted);font-size:12px}
.dbd select.dbd-model-select{width:auto;max-width:200px;min-height:26px;padding:1px 8px;border-color:transparent;border-radius:12px;background:var(--dbd-panel);font-size:12px;cursor:pointer}
.dbd select.dbd-model-select:hover:not(:disabled){border-color:var(--dbd-line)}
.dbd select.dbd-model-select:disabled{cursor:default;opacity:.55}
.dbd-model-tools{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 16px;margin:12px 0 0 28px}
.dbd-model-tools .dbd-model-select{border-color:var(--dbd-line);border-radius:8px}
.dbd-model-tools .dbd-model-test-button{min-height:36px;min-width:92px;padding:7px 14px;font-size:12px;white-space:nowrap;margin-left:auto}
@media(max-width:650px){.dbd-model{padding:16px}
.dbd-model-name{flex-basis:100%}
.dbd-model-controls{margin-left:28px}
.dbd-model-meta,.dbd-model-tools{margin-left:28px}
.dbd-savebar{flex-wrap:wrap}
.dbd-savebar>.dbd-actions{margin-left:auto}}
@media(max-width:650px){.dbd{padding:23px 0}
.dbd-top{gap:12px}
.dbd h1{font-size:18px}

.dbd-tabs{gap:21px}
.dbd-tab{font-size:12px}
.dbd-account{padding:18px 16px}
.dbd-account-body{align-items:flex-start;flex-direction:column;gap:13px}
.dbd-account .dbd-actions{align-self:flex-end}
.dbd-model-fields,.dbd-diagnostic-grid{grid-template-columns:1fr}
.dbd-steps{gap:17px;grid-template-columns:1fr}
.dbd-model-tags,.dbd-model details{margin-left:0}
.dbd-record{grid-template-columns:24px 1fr}
.dbd-record-time{grid-column:2}
.dbd-bottom{align-items:flex-start}
.dbd-version{display:none}
.dbd-modal{padding:21px}
.dbd-toolbar{flex-wrap:wrap}
.dbd-search{max-width:none;min-width:190px}
.dbd-modal-backdrop{padding:16px}}
@media(prefers-reduced-motion:reduce){.dbd *{animation:none!important;transition:none!important}}
.dbd-chip{position:relative;display:inline-flex;align-items:center;color:var(--dsw-alias-label-primary,#20262c);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif}
.dbd-chip-trigger{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:5px 10px;border:0;border-radius:9px;background:transparent;color:inherit;white-space:nowrap;cursor:pointer}
.dbd-chip-trigger:hover,.dbd-chip-trigger[aria-expanded=true]{background:transparent}
.dbd-chip-trigger:focus-visible,.dbd-credit-pop button:focus-visible{outline:3px solid #8fb1ff;outline-offset:2px}
.dbd-chip-mark{color:#6b7280;font-size:15px}
.dbd-credit-pop{position:absolute;right:0;bottom:calc(100% + 12px);z-index:1000;width:360px;max-width:min(360px,calc(100vw - 28px));padding:18px 20px;border:1px solid var(--dsw-alias-border-l1,#e1e4e8);border-radius:16px;background:var(--dsw-alias-bg-base,#f2f3f7);color:var(--dsw-alias-label-primary,#20262c);box-shadow:0 16px 42px #0003}
.dbd-credit-head{display:flex;align-items:center;gap:8px;margin-bottom:13px}
.dbd-credit-title{flex:1;font-size:16px;font-weight:650}
.dbd-credit-head button{display:inline-flex;align-items:center;gap:5px;padding:6px 9px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#697078);font-size:12px;cursor:pointer}
.dbd-credit-head button:hover:not(:disabled){background:#0000000c}
.dbd-credit-head button:disabled{opacity:.55;cursor:wait}
.dbd-credit-refresh-icon{width:14px;height:14px}
.dbd-credit-spin{animation:dbd-spin 1s linear infinite}
.dbd-credit-table{width:100%;border-collapse:collapse;font-size:13px}
.dbd-credit-table th{padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l1,#dfe2e7);color:var(--dsw-alias-label-secondary,#899099);font-size:12px;font-weight:500;text-align:left}
.dbd-credit-table th:last-child,.dbd-credit-table td:last-child{text-align:right}
.dbd-credit-table td{padding:9px 0 5px;vertical-align:top}
.dbd-credit-account{display:flex;align-items:flex-start;gap:9px;max-width:215px;padding:2px 4px;border:0;border-radius:6px;background:transparent;color:inherit;text-align:left;cursor:pointer}
.dbd-credit-account:hover:not(:disabled){background:#00000008}
.dbd-credit-account:disabled{cursor:default}
.dbd-credit-dot{width:8px;height:8px;flex:none;margin-top:5px;border-radius:50%;background:#9aa1a8}
.dbd-credit-dot-current{background:#22c55e}
.dbd-credit-account-name{display:flex;flex-direction:column;min-width:0}
.dbd-credit-account-name strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:550}
.dbd-credit-current{color:#16a34a;font-size:11px}
.dbd-credit-value{font-variant-numeric:tabular-nums;white-space:nowrap;font-size:14px}
.dbd-credit-expiring{display:block;color:#f08a00;font-size:11px;line-height:1.5}
.dbd-credit-meta{margin-top:10px;color:var(--dsw-alias-label-secondary,#808891);font-size:11px}
.dbd-credit-error{color:#c3514d}
.dbd-credit-empty{padding:12px 0;color:var(--dsw-alias-label-secondary,#808891);font-size:12px}
.dbd-credit-manage{display:inline-flex!important;margin-left:auto;color:var(--dsw-alias-label-primary,#30363d)!important}
:root[data-theme="dark"] .dbd-chip{color:var(--dsw-alias-label-primary,#e6e9ed)}
:root[data-theme="dark"] .dbd-chip-trigger{background:transparent}
:root[data-theme="dark"] .dbd-chip-trigger:hover,:root[data-theme="dark"] .dbd-chip-trigger[aria-expanded=true]{background:transparent}
:root[data-theme="dark"] .dbd-credit-pop{background:var(--dsw-alias-bg-layer-1,#252a30)}
:root[data-theme="dark"] .dbd-credit-head button:hover:not(:disabled),:root[data-theme="dark"] .dbd-credit-account:hover:not(:disabled){background:#ffffff0d}
@media(max-width:600px){.dbd-credit-pop{right:-8px;width:340px;padding:15px 16px}
.dbd-credit-account{max-width:190px}}
.dbd-chip,.dbd-chip *{box-sizing:border-box}
.dbd-credit-pop p{margin-bottom:0}
.dbd-credit-pop button{font-family:inherit}
.dbd-credit-pop{color-scheme:light dark}
:root[data-theme="dark"] .dbd-credit-pop{color:var(--dsw-alias-label-primary,#e6e9ed)}
:root[data-theme="dark"] .dbd-credit-manage{color:var(--dsw-alias-label-primary,#e6e9ed)!important}
@media(prefers-reduced-motion:reduce){.dbd-chip *{animation:none!important;transition:none!important}}
.dbd-credit-pop,.dbd-credit-pop *{box-sizing:border-box}
.dbd-credit-pop{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif}
.dbd-credit-pop svg{flex:none}
.dbd-credit-pop button:focus-visible{outline:3px solid #8fb1ff;outline-offset:2px}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .dbd-chip{color:var(--dsw-alias-label-primary,#e6e9ed)}
:root:not([data-theme="light"]) .dbd-chip-trigger{background:transparent;color:var(--dsw-alias-label-primary,#e6e9ed)}
:root:not([data-theme="light"]) .dbd-credit-pop{background:var(--dsw-alias-bg-layer-1,#252a30);color:var(--dsw-alias-label-primary,#e6e9ed)}
:root:not([data-theme="light"]) .dbd-credit-manage{color:var(--dsw-alias-label-primary,#e6e9ed)!important}}
@media(prefers-reduced-motion:reduce){.dbd-credit-pop *{animation:none!important;transition:none!important}}
/* Keep account identity together and leave the action column easy to scan. */
.dbd-account{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"heading actions" "details actions" "quota quota";align-items:center;column-gap:24px;row-gap:8px}
.dbd-account-top{grid-area:heading;margin-bottom:0}
.dbd-account-body{display:contents}
.dbd-account-body>div:first-child{grid-area:details;min-width:0}
.dbd-account .dbd-actions{grid-area:actions;align-self:center;white-space:nowrap}
.dbd-account-meta{gap:7px 14px}
.dbd-account-quota{grid-area:quota;min-width:0;margin-top:5px;padding-top:12px;border-top:1px solid var(--dbd-line)}
.dbd-quota-head{display:flex;align-items:baseline;gap:8px 14px;flex-wrap:wrap}
.dbd-quota-label{color:var(--dbd-muted);font-size:11px;overflow-wrap:anywhere}
.dbd-quota-value{font-size:20px;line-height:1.4;font-weight:650;letter-spacing:-.4px;overflow-wrap:anywhere}
.dbd-quota-value small{font-size:11px;font-weight:400;color:var(--dbd-muted);letter-spacing:0;margin-left:7px}
.dbd-quota-windows{display:flex;flex-wrap:wrap;gap:10px 24px;margin-top:10px}
.dbd-quota-window{flex:0 1 auto;min-width:0;font-size:11px;color:var(--dbd-muted);overflow-wrap:anywhere}
.dbd-quota-window strong{display:block;color:var(--dbd-ink);font-size:12px;font-weight:550;margin-top:2px}
.dbd-account-quota .dbd-description{font-size:11px;overflow-wrap:anywhere}
.dbd-account-quota .dbd-quota-error{color:var(--dbd-error)}
.dbd-endpoint{overflow-wrap:anywhere}
.dbd-tabs{overflow-y:hidden}
.dbd-savebar-text{display:flex;align-items:flex-start;gap:7px;min-width:0;overflow-wrap:anywhere}
.dbd-savebar-text svg{margin-top:2px}
.dbd-savebar-text[data-state=success]{color:var(--dbd-accent)}
.dbd-savebar-text[data-state=error]{color:var(--dbd-error)}
.dbd-savebar .dbd-btn-saved:disabled{opacity:1;background:var(--dbd-wash);color:var(--dbd-accent);border-color:color-mix(in srgb,var(--dbd-accent) 20%,var(--dbd-line))}
.dbd-model-test-result{margin:10px 0 0 28px;font-size:11px;color:var(--dbd-muted);overflow-wrap:anywhere}
.dbd-model-test-result[data-state=success]{color:var(--dbd-accent)}
.dbd-model-test-result[data-state=error]{color:var(--dbd-error)}
.dbd-model-badge{max-width:100%;border:1px solid var(--dbd-line);background:transparent;font-size:11px;white-space:normal;overflow-wrap:anywhere}
.dbd-model-badge[data-promo=false]{border:0;padding:0;font-weight:400}
.dbd-model-badge[data-promo=true]{border-color:transparent;background:color-mix(in srgb,#1670ff 8%,var(--dbd-bg));color:color-mix(in srgb,#1670ff 78%,var(--dbd-ink))}
@media(max-width:650px){.dbd-model-test-result{margin-left:0}}
@media(max-width:650px){.dbd-account{grid-template-columns:minmax(0,1fr);grid-template-areas:"heading" "details" "quota" "actions";row-gap:8px}
.dbd-account .dbd-actions{justify-self:end;align-self:auto}}
@media(max-width:650px){.dbd-account .dbd-actions{flex-wrap:wrap;justify-content:flex-end;white-space:normal}}
/* Match the same responsive layout in a narrow Harness settings panel. */
@container dbd-settings (max-width:650px){.dbd-model{padding:16px}
.dbd-model-name{flex-basis:100%}
.dbd-model-controls{margin-left:28px}
.dbd-model-meta,.dbd-model-tools{margin-left:28px}
.dbd-savebar{flex-wrap:wrap}
.dbd-savebar>.dbd-actions{margin-left:auto}}
@container dbd-settings (max-width:650px){.dbd-top{gap:12px}
.dbd h1{font-size:18px}

.dbd-tabs{gap:21px}
.dbd-tab{font-size:12px}
.dbd-account{padding:18px 16px}
.dbd-account-body{align-items:flex-start;flex-direction:column;gap:13px}
.dbd-account .dbd-actions{align-self:flex-end}
.dbd-model-fields,.dbd-diagnostic-grid{grid-template-columns:1fr}
.dbd-steps{gap:17px;grid-template-columns:1fr}
.dbd-model-tags,.dbd-model details{margin-left:0}
.dbd-record{grid-template-columns:24px 1fr}
.dbd-record-time{grid-column:2}
.dbd-bottom{align-items:flex-start}
.dbd-version{display:none}
.dbd-modal{padding:21px}
.dbd-toolbar{flex-wrap:wrap}
.dbd-search{max-width:none;min-width:190px}
.dbd-modal-backdrop{padding:16px}}
@container dbd-settings (max-width:650px){.dbd-model-test-result{margin-left:0}}
@container dbd-settings (max-width:650px){.dbd-account{grid-template-columns:minmax(0,1fr);grid-template-areas:"heading" "details" "quota" "actions";row-gap:8px}
.dbd-account .dbd-actions{justify-self:end;align-self:auto}}
@container dbd-settings (max-width:650px){.dbd-account .dbd-actions{flex-wrap:wrap;justify-content:flex-end;white-space:normal}}
/* Prototype direction: compact blue settings layout, matching dsh-codearts-dock. */
.dbd .dbd-filter-switch-label{display:inline-flex;align-items:center;justify-content:flex-end;gap:9px;font-size:12px;color:var(--dsw-alias-label-secondary,var(--dbd-text-secondary));white-space:nowrap;cursor:pointer}
.dbd .dbd-filter-switch{appearance:none;position:relative;flex:none;width:34px;height:20px;min-height:20px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-border-l2,var(--dbd-border));cursor:pointer;transition:background .18s}
.dbd .dbd-filter-switch:after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0002;transition:transform .18s}
.dbd .dbd-filter-switch[aria-checked=true]{background:var(--dbd-accent)}
.dbd .dbd-filter-switch[aria-checked=true]:after{transform:translateX(14px)}
.dbd .dbd-toolbar{align-items:center;flex-wrap:wrap}
.dbd .dbd-pool-actions{min-width:104px}
.dbd .dbd-filter-switch-label:has(button:focus-visible){color:var(--dbd-ink)}
.dbd,:root[data-theme] .dbd{--dbd-bg:var(--dsw-alias-bg-base,var(--dbd-surface));--dbd-panel:var(--dsw-alias-bg-layer-1,var(--dbd-layer));--dbd-ink:var(--dsw-alias-label-primary,var(--dbd-text-base));--dbd-muted:var(--dsw-alias-label-tertiary,var(--dbd-text-muted));--dbd-line:var(--dsw-alias-border-l2,var(--dbd-border));--dbd-accent:#5686fe;--dbd-wash:rgba(86,134,254,.07);--dbd-error:#dc4545;padding:0;font-size:13px;line-height:1.6}
.dbd .dbd-top{padding:8px 0 10px;margin-bottom:25px;gap:18px}
.dbd .dbd-brand{gap:18px}
.dbd .dbd-logo{width:72px;height:72px;border-radius:14px;border:1px solid var(--dbd-line);background:transparent;flex:none}
.dbd .dbd-logo img{width:100%;height:100%}
.dbd .dbd-subtitle{margin-top:3px!important}
.dbd .dbd-top-right{gap:12px}
.dbd .dbd-link-button{font-weight:500;color:var(--dbd-accent)}
.dbd .dbd-version{padding:3px 10px;border-radius:8px;font-size:11px;line-height:18px}
.dbd .dbd-tabs{gap:8px;margin-bottom:18px;overflow-x:auto;overflow-y:hidden}
.dbd .dbd-tab{padding:10px 12px 11px;font-size:13px;color:var(--dsw-alias-label-secondary,var(--dbd-text-secondary));gap:7px}
.dbd .dbd-tab[aria-selected=true]{color:var(--dbd-ink);border-bottom-color:var(--dbd-accent);font-weight:600}
.dbd .dbd-tab-count{background:transparent;min-width:0;padding:0 2px;font-size:11px;line-height:18px;color:var(--dbd-muted)}
.dbd .dbd-section-head{margin-bottom:15px;gap:10px}
.dbd h2{font-size:15px;font-weight:600;letter-spacing:0}
.dbd .dbd-section-summary{font-size:11px;color:var(--dbd-muted);display:flex;align-items:center;gap:6px}
.dbd .dbd-section-summary .dbd-dot{background:var(--dbd-success)}
.dbd .dbd-btn{min-height:32px;padding:5px 14px;border-radius:8px;font-size:12px;font-weight:500;line-height:20px;background:var(--dsw-alias-bg-layer-1,var(--dbd-layer));white-space:nowrap}
.dbd .dbd-btn:hover:not(:disabled){border-color:var(--dbd-muted);background:var(--dsw-alias-bg-layer-1,var(--dbd-layer))}
.dbd .dbd-btn-primary,:root[data-theme] .dbd .dbd-btn-primary{background:var(--dbd-accent);border-color:var(--dbd-accent);color:#fff}
.dbd .dbd-btn-primary:hover:not(:disabled){background:var(--dbd-accent);border-color:var(--dbd-accent);color:#fff;opacity:.85}
.dbd .dbd-btn-quiet{background:transparent}
.dbd button:focus-visible,.dbd a:focus-visible,.dbd input:focus-visible,.dbd select:focus-visible,.dbd summary:focus-visible{outline:2px solid var(--dbd-accent);outline-offset:2px}
.dbd .dbd-checkin-banner{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 14px;border:1px solid rgba(86,134,254,.36);border-radius:12px;background:linear-gradient(180deg,rgba(86,134,254,.10),rgba(86,134,254,.02)),var(--dsw-alias-bg-layer-2,var(--dbd-row));margin-bottom:12px}
.dbd-checkin-copy{min-width:0}
.dbd-checkin-heading{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px}
.dbd-checkin-heading svg{color:var(--dbd-accent)}
.dbd-checkin-copy p{font-size:12px;color:var(--dsw-alias-label-secondary,var(--dbd-text-secondary));margin-top:5px}
.dbd-checkin-count{flex:none;font-size:11px;color:var(--dbd-accent);border:1px solid rgba(86,134,254,.28);padding:2px 8px;border-radius:999px;white-space:nowrap}
.dbd .dbd-pool-toolbar{margin:0 0 14px;gap:8px}
.dbd .dbd-account-list{border-radius:12px;overflow:visible;background:var(--dsw-alias-bg-layer-2,var(--dbd-row))}
.dbd .dbd-account{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:'identity identity credits' 'probe checkin actions';align-items:center;gap:8px 12px;padding:12px 14px;background:var(--dsw-alias-bg-layer-2,var(--dbd-row));min-width:0}
.dbd .dbd-account:first-child{border-radius:11px 11px 0 0}
.dbd .dbd-account:last-child{border-radius:0 0 11px 11px}
.dbd .dbd-account:only-child{border-radius:11px}
.dbd .dbd-account+.dbd-account{border-color:var(--dsw-alias-border-l1,var(--dbd-divider))}
.dbd .dbd-account[data-active=true]{background:color-mix(in srgb,var(--dbd-accent) 7%,var(--dsw-alias-bg-layer-2,var(--dbd-row)));box-shadow:inset 3px 0 0 var(--dbd-accent)}
.dbd .dbd-account[data-active=true]:before{display:none}
.dbd-pool-identity{grid-area:identity;display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.dbd .dbd-account-name{font-size:13px;font-weight:600}
.dbd-pool-current{font-size:11px;font-weight:600;color:var(--dbd-accent)}
.dbd .dbd-pool-rename{padding:2px 9px;min-height:26px;font-size:11px;background:var(--dsw-alias-bg-layer-2,var(--dbd-row))}
.dbd .dbd-pool-probe{grid-area:probe;display:flex;gap:7px;align-items:center;flex-wrap:wrap;font-size:11px;color:var(--dbd-muted);min-width:0}
.dbd-pool-probe .dbd-health{color:var(--dbd-success)}
.dbd-pool-probe .dbd-health:has(.dbd-dot-bad){color:#b57b20}
.dbd-pool-session{font-size:10px;overflow-wrap:anywhere}
.dbd-pool-checkin{grid-area:checkin;justify-self:end}
.dbd .dbd-checkin-pill{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--dbd-line);border-radius:999px;padding:1px 8px;font-size:11px;color:var(--dbd-muted);white-space:nowrap}
.dbd .dbd-checkin-pill[data-success=true]{color:var(--dbd-success);border-color:color-mix(in srgb,var(--dbd-success) 40%,transparent);background:color-mix(in srgb,var(--dbd-success) 5%,transparent)}
.dbd .dbd-checkin-error{grid-column:1/-1;margin-top:0!important;min-width:0;overflow-wrap:anywhere;color:var(--dbd-error)}
.dbd .dbd-pool-actions{grid-area:actions;justify-self:end;gap:6px}
.dbd .dbd-pool-actions .dbd-btn{min-height:26px;padding:2px 9px;font-size:11px;background:var(--dsw-alias-bg-layer-2,var(--dbd-row))}
.dbd .dbd-pool-actions .dbd-pool-export{padding:4px 6px;min-width:26px}
.dbd-pool-credits{grid-area:credits;position:relative;justify-self:end;margin:0!important;padding:0!important;border:0!important}
.dbd-pool-credits>summary{display:flex;gap:7px;align-items:baseline;cursor:pointer;font-size:11px;color:var(--dbd-muted);list-style:none;white-space:nowrap}
.dbd-pool-credits>summary::-webkit-details-marker{display:none}
.dbd-pool-credits>summary strong{font-size:16px;font-weight:650;color:var(--dbd-ink);font-variant-numeric:tabular-nums}
.dbd-pool-credits>summary svg{align-self:center;width:11px;height:11px;transform:rotate(90deg);transition:transform .15s}
.dbd-pool-credits[open]>summary svg{transform:rotate(270deg)}
.dbd-pool-credit-breakdown{position:absolute;top:calc(100% + 8px);right:0;z-index:20;min-width:250px;width:max-content;max-width:calc(100vw - 60px);background:var(--dsw-alias-bg-overlay,var(--dbd-overlay));border:1px solid var(--dbd-line);border-radius:10px;padding:14px;box-shadow:0 12px 35px #0002;font-size:12px}
.dbd-pool-credit-breakdown h3{font-size:12px;margin-bottom:8px}
.dbd .dbd-pool-credit-breakdown .dbd-quota-windows{display:flex;flex-direction:column;gap:8px;margin:0}
.dbd .dbd-pool-credit-breakdown .dbd-quota-window{display:flex;justify-content:space-between;gap:14px;min-width:0;font-size:11px}
.dbd-pool-credit-breakdown .dbd-quota-window strong{font-size:11px}
.dbd-pool-credit-breakdown .dbd-description{font-size:10px;margin-top:10px!important}
.dbd .dbd-pool-credit-breakdown .dbd-quota-error{color:var(--dbd-error)}
.dbd .dbd-account-tools{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border:1px dashed var(--dbd-line);border-radius:12px;padding:7px 10px;margin-top:12px}
.dbd-account-tools-note{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--dbd-muted)}
.dbd .dbd-footnote{font-size:11px;line-height:1.8;margin-top:13px}
.dbd .dbd-model{padding:13px 14px}
.dbd .dbd-model-heading{gap:8px 12px}
.dbd .dbd-model-name{gap:8px}
.dbd .dbd-model-check{width:14px;height:14px;min-height:14px}
.dbd .dbd-model-meta{margin:6px 0 0 22px;gap:8px 14px;font-size:11px}
.dbd .dbd-model-tools{margin:8px 0 0 22px;gap:8px}
.dbd .dbd-model-tools .dbd-model-test-button{min-height:26px;min-width:72px;font-size:12px;padding:2px 10px}
.dbd .dbd-model-flag{padding:2px 6px;line-height:18px;font-size:11px;background:var(--dbd-panel)}
.dbd .dbd-model-flag input{accent-color:var(--dbd-ink)}
.dbd .dbd-model-option{font-size:11px}
.dbd .dbd-model-select{font-size:11px!important;min-height:24px!important;padding:1px 6px!important;border-radius:6px!important}
.dbd .dbd-toolbar{margin-bottom:12px}
.dbd .dbd-search input,.dbd .dbd-toolbar select{font-size:12px;min-height:32px;padding-top:5px;padding-bottom:5px}
.dbd .dbd-search svg{top:8px}
.dbd .dbd-savebar{bottom:0;border:0;border-top:1px solid var(--dbd-line);border-radius:0;padding:12px 0 0;box-shadow:none;background:var(--dbd-bg);margin-top:18px}
.dbd .dbd-model-test-feedback{font-size:11px;margin-left:22px}
.dbd .dbd-diagnostic-card{background:var(--dsw-alias-bg-layer-2,var(--dbd-row));padding:15px;border-radius:10px}
.dbd .dbd-record{padding:12px 14px}
.dbd .dbd-records{background:var(--dsw-alias-bg-layer-2,var(--dbd-row))}
/* Activity prototype: readable outcomes, account context and inline drill-down. */
.dbd .dbd-activity-heading{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dbd .dbd-activity-alert{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border:0;border-radius:5px;background:color-mix(in srgb,var(--dbd-error) 8%,var(--dbd-bg));color:var(--dbd-error);font-size:11px}








.dbd .dbd-activity-day+.dbd-activity-day{margin-top:19px}
.dbd .dbd-activity-day-title{display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary,var(--dbd-muted))}
.dbd .dbd-activity-day-title span{color:var(--dbd-muted);font-weight:400}
.dbd .dbd-activity-list{border:1px solid var(--dsw-alias-border-l1,var(--dbd-line));border-radius:10px;background:var(--dsw-alias-bg-layer-2,var(--dbd-bg));overflow:hidden}
.dbd .dbd-activity-event{display:grid;grid-template-columns:25px minmax(0,1fr);gap:10px;padding:14px}
.dbd .dbd-activity-event+.dbd-activity-event{border-top:1px solid var(--dsw-alias-border-l1,var(--dbd-line))}
.dbd .dbd-activity-icon{width:25px;height:25px;display:grid;place-items:center;border-radius:7px;background:var(--dbd-panel);color:var(--dsw-alias-label-secondary,var(--dbd-muted))}
.dbd .dbd-activity-icon[data-outcome=success]{color:var(--dbd-success);background:color-mix(in srgb,var(--dbd-success) 8%,var(--dbd-bg))}
.dbd .dbd-activity-icon[data-outcome=error],.dbd .dbd-activity-icon[data-outcome=partial]{color:var(--dbd-error);background:color-mix(in srgb,var(--dbd-error) 8%,var(--dbd-bg))}
.dbd .dbd-activity-event-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:25px}
.dbd .dbd-activity-event-title{font-size:12px;font-weight:500;color:var(--dbd-ink);overflow-wrap:anywhere}
.dbd .dbd-activity-status{font-size:11px;color:var(--dbd-muted);white-space:nowrap}
.dbd .dbd-activity-status[data-outcome=success]{color:var(--dbd-success)}
.dbd .dbd-activity-status[data-outcome=error],.dbd .dbd-activity-status[data-outcome=partial]{color:var(--dbd-error)}
.dbd .dbd-activity-time{margin-left:auto;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dbd-muted);white-space:nowrap}
.dbd .dbd-activity-description{margin-top:4px;font-size:12px;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary,var(--dbd-muted))}
.dbd .dbd-activity-meta{display:flex;align-items:center;gap:5px 10px;flex-wrap:wrap;margin-top:6px;font-size:11px;color:var(--dbd-muted)}
.dbd .dbd-activity-meta>span{display:inline-flex;align-items:center;gap:4px;overflow-wrap:anywhere;min-width:0}
.dbd .dbd-activity-source{border:1px solid var(--dsw-alias-border-l1,var(--dbd-line));border-radius:4px;padding:0 5px}
.dbd .dbd-activity-details{margin-top:8px;font-size:11px}
.dbd .dbd-activity-details>summary{display:flex;align-items:center;gap:4px;width:fit-content;color:var(--dbd-accent);list-style:none;cursor:pointer;min-height:24px}
.dbd .dbd-activity-details>summary::-webkit-details-marker{display:none}
.dbd .dbd-activity-details>summary svg{transition:transform .15s}
.dbd .dbd-activity-details[open]>summary svg{transform:rotate(90deg)}
.dbd .dbd-activity-detail-panel{margin-top:8px;background:var(--dbd-panel);border-radius:7px;padding:12px;min-width:0;overflow-wrap:anywhere}
.dbd .dbd-activity-child{padding:9px 0}
.dbd .dbd-activity-child:first-child{padding-top:0}
.dbd .dbd-activity-child+.dbd-activity-child{border-top:1px solid var(--dsw-alias-border-l1,var(--dbd-line))}
.dbd .dbd-activity-child-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px}
.dbd .dbd-activity-child-name{font-weight:500;color:var(--dbd-ink)}
.dbd .dbd-activity-child p{font-size:11px;color:var(--dsw-alias-label-secondary,var(--dbd-muted))}
.dbd .dbd-activity-suggestion{margin-top:5px!important;color:var(--dsw-alias-label-secondary,var(--dbd-muted))}
.dbd .dbd-activity-detail-line{display:flex;align-items:flex-start;gap:8px;margin-bottom:7px;font-size:11px}
.dbd .dbd-activity-detail-line>span:first-child{min-width:64px;color:var(--dbd-muted);flex:none}
.dbd .dbd-activity-detail-line>span:last-child{min-width:0}
.dbd .dbd-activity-detail-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
.dbd .dbd-activity-detail-actions .dbd-btn,.dbd .dbd-activity-child .dbd-btn{min-height:27px;padding:2px 9px;font-size:11px}
.dbd .dbd-activity-child .dbd-btn{margin-top:7px}
.dbd .dbd-activity-history-note{font-size:11px;color:var(--dbd-muted);margin-top:8px}
.dbd .dbd-activity-copy{display:block;width:100%;min-height:130px;margin-top:8px;background:var(--dbd-bg);color:var(--dbd-ink);border:1px solid var(--dbd-line);border-radius:6px;padding:8px;font-size:11px;resize:vertical}
.dbd .dbd-activity-copy-status{color:var(--dbd-accent);font-size:11px}
@container dbd-settings (max-width:650px){.dbd .dbd-activity-event{padding:12px;gap:8px}.dbd .dbd-activity-detail-panel{padding:10px}}
@container dbd-settings (max-width:390px){.dbd .dbd-activity-event-head{gap:4px 7px}.dbd .dbd-activity-time{flex-basis:100%;margin-left:0}.dbd .dbd-activity-detail-line{flex-wrap:wrap;gap:2px}.dbd .dbd-activity-detail-line>span:first-child{min-width:0;flex-basis:100%}}
@media(pointer:coarse){.dbd .dbd-activity-details>summary{min-height:44px}.dbd .dbd-activity-detail-actions .dbd-btn,.dbd .dbd-activity-child .dbd-btn{min-height:40px}}
/* Compact successes and an aligned action column for records needing attention. */
.dbd .dbd-activity-event[data-compact=true]{padding-top:10px;padding-bottom:10px;align-items:center}
.dbd .dbd-activity-event[data-compact=true] .dbd-activity-event-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;column-gap:18px}
.dbd .dbd-activity-compact-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;grid-column:1}
.dbd .dbd-activity-compact-context{grid-column:2;text-align:right;color:var(--dsw-alias-label-secondary,var(--dbd-muted));font-size:11px;overflow-wrap:anywhere}
.dbd .dbd-activity-event[data-compact=true] .dbd-activity-time{grid-column:3}
.dbd .dbd-activity-event[data-compact=true] .dbd-activity-time{flex-basis:auto;margin-left:auto}
.dbd .dbd-activity-body{display:grid;grid-template-columns:minmax(0,1fr) 142px;column-gap:18px;min-width:0}
.dbd .dbd-activity-body>.dbd-activity-event-head,.dbd .dbd-activity-body>.dbd-activity-description,.dbd .dbd-activity-body>.dbd-activity-meta,.dbd .dbd-activity-body>.dbd-activity-next-hint{grid-column:1}
.dbd .dbd-activity-description[data-issue=true]{color:var(--dbd-ink)}
.dbd .dbd-activity-next-hint{font-size:11px;color:var(--dsw-alias-label-secondary,var(--dbd-muted));margin-top:6px!important;overflow-wrap:anywhere}
.dbd .dbd-activity-side{grid-column:2;grid-row:1/5;display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-start;gap:12px;padding-top:4px;min-width:0}
.dbd .dbd-activity-side .dbd-activity-time{margin:0;flex-basis:auto}
.dbd .dbd-activity-side .dbd-btn{min-height:30px;padding:4px 11px;font-size:11px;max-width:100%}
.dbd .dbd-activity-body>.dbd-activity-details{grid-column:1/-1;margin-top:4px}
.dbd .dbd-activity-body>.dbd-activity-details>summary{margin-left:auto;min-height:26px}
@container dbd-settings (max-width:560px){.dbd .dbd-activity-body{grid-template-columns:minmax(0,1fr);column-gap:0}.dbd .dbd-activity-side{grid-column:1;grid-row:auto;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;padding-top:9px}.dbd .dbd-activity-side .dbd-btn{min-height:32px}.dbd .dbd-activity-body>.dbd-activity-details>summary{margin-left:0}.dbd .dbd-activity-event[data-compact=true] .dbd-activity-event-head{grid-template-columns:minmax(0,1fr) auto;column-gap:10px}.dbd .dbd-activity-event[data-compact=true] .dbd-activity-compact-context{grid-column:1/-1;grid-row:2;text-align:left}.dbd .dbd-activity-event[data-compact=true] .dbd-activity-time{grid-column:2;grid-row:1}}
@media(pointer:coarse){.dbd .dbd-activity-side .dbd-btn{min-height:40px}.dbd .dbd-activity-body>.dbd-activity-details>summary{min-height:40px}}
.dbd-chip{font-size:12px}
.dbd-chip-trigger{font-size:12px;min-height:30px;border:0;background:transparent;border-radius:8px}
.dbd-credit-pop{font-size:12px;border-radius:12px;background:var(--dsw-alias-bg-overlay,var(--dbd-overlay))!important}
@container dbd-settings (max-width:640px){.dbd .dbd-top{gap:10px}
.dbd .dbd-brand{gap:12px}
.dbd .dbd-logo{width:48px;height:48px;border-radius:11px}
.dbd h1{font-size:18px}
.dbd .dbd-account{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'identity credits' 'probe probe' 'checkin actions';gap:8px}
.dbd-pool-checkin{justify-self:start}
.dbd .dbd-model-controls{margin-left:22px}
.dbd .dbd-model-meta,.dbd .dbd-model-tools{margin-left:22px}
.dbd .dbd-version{display:inline-block}
.dbd .dbd-tabs{gap:0}
.dbd .dbd-tab{padding:9px 10px;font-size:12px}
.dbd .dbd-diagnostic-grid{grid-template-columns:1fr}
.dbd-account-tools-note{display:none}}
@media(max-width:640px){.dbd .dbd-top{margin-bottom:18px}
.dbd .dbd-section-head{align-items:flex-start}
.dbd .dbd-section-summary{font-size:10px}
.dbd-checkin-count{font-size:10px}
.dbd .dbd-checkin-banner{padding:11px 12px;gap:8px;align-items:flex-start}
.dbd-checkin-copy p{font-size:11px}
.dbd .dbd-pool-toolbar .dbd-btn{padding:4px 10px;min-height:30px;font-size:11px}
.dbd .dbd-model{padding:12px}
.dbd .dbd-model-name{flex-basis:100%}
.dbd .dbd-savebar{gap:8px;flex-wrap:wrap}
.dbd .dbd-savebar>.dbd-actions{margin-left:auto}
.dbd .dbd-version{font-size:10px;padding:2px 7px}
.dbd .dbd-description{line-height:1.7}
.dbd .dbd-pool-identity{gap:6px}
.dbd .dbd-account{padding:11px 12px}
.dbd-pool-credits>summary{gap:5px}
.dbd-pool-credits>summary strong{font-size:14px}
.dbd-pool-credits .dbd-pool-plan{display:none}
.dbd-pool-credit-breakdown{min-width:220px}
.dbd .dbd-account-tools{padding:8px}
.dbd .dbd-account-tools .dbd-actions{gap:6px}
.dbd .dbd-account-tools .dbd-btn{padding:4px 10px;font-size:11px}
.dbd .dbd-top-right{gap:6px}}
@container dbd-settings (max-width:360px){.dbd .dbd-subtitle{font-size:10px}
.dbd .dbd-version{display:none}
.dbd .dbd-tab{padding:8px 4px;gap:5px}
.dbd .dbd-tab svg{width:13px}
.dbd .dbd-pool-rename{padding:2px 6px;font-size:10px}
.dbd .dbd-account-name{font-size:12px}
.dbd .dbd-section-summary{display:none}
.dbd-checkin-count{display:none}}
.dbd,.dbd-chip{--dbd-surface:#fff;--dbd-layer:#f6f7f8;--dbd-row:#fff;--dbd-overlay:#fff;--dbd-text-base:#111215;--dbd-text-secondary:#646971;--dbd-text-muted:#858a93;--dbd-border:#dedfe3;--dbd-divider:#ededf0;--dbd-success:var(--dsw-alias-state-success-primary,#24a950)}
@media(prefers-color-scheme:dark){.dbd,.dbd-chip{--dbd-surface:#1c1d21;--dbd-layer:#202126;--dbd-row:#24262c;--dbd-overlay:#26282e;--dbd-text-base:#e6e6e6;--dbd-text-secondary:#b6b8be;--dbd-text-muted:#999;--dbd-border:#36373b;--dbd-divider:#2c2d31;--dbd-success:var(--dsw-alias-state-success-primary,#3fb950)}}
:root[data-theme="dark"] .dbd,:root[data-theme="dark"] .dbd-chip,.dark .dbd,.dark .dbd-chip{--dbd-surface:#1c1d21;--dbd-layer:#202126;--dbd-row:#24262c;--dbd-overlay:#26282e;--dbd-text-base:#e6e6e6;--dbd-text-secondary:#b6b8be;--dbd-text-muted:#999;--dbd-border:#36373b;--dbd-divider:#2c2d31;--dbd-success:var(--dsw-alias-state-success-primary,#3fb950)}
:root[data-theme="light"] .dbd,:root[data-theme="light"] .dbd-chip{--dbd-surface:#fff;--dbd-layer:#f6f7f8;--dbd-row:#fff;--dbd-overlay:#fff;--dbd-text-base:#111215;--dbd-text-secondary:#646971;--dbd-text-muted:#858a93;--dbd-border:#dedfe3;--dbd-divider:#ededf0;--dbd-success:var(--dsw-alias-state-success-primary,#24a950)}
.dbd .dbd-pool-probe .dbd-health{color:var(--dbd-muted)}.dbd .dbd-pool-probe .dbd-health:has(.dbd-dot-good){color:var(--dbd-success)}.dbd .dbd-pool-probe .dbd-health:has(.dbd-dot-bad){color:#b57b20}.dbd .dbd-pool-probe{min-width:0}.dbd .dbd-pool-session{overflow-wrap:anywhere;min-width:0}.dbd .dbd-pool-credit-breakdown{box-sizing:border-box}.dbd .dbd-pool-credits>summary .dbd-quota-error{color:var(--dbd-error)}


.dbd .dbd-account-switch-label{display:inline-flex;align-items:center;gap:9px;white-space:nowrap;cursor:pointer;color:var(--dbd-ink);font-size:12px}.dbd .dbd-auto-switch{appearance:none;position:relative;flex:none;width:38px;height:22px;min-height:22px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-border-l2,var(--dbd-border));cursor:pointer;transition:background .18s}.dbd .dbd-auto-switch:after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0002;transition:transform .18s}.dbd .dbd-auto-switch[aria-checked=true]{background:var(--dbd-accent)}.dbd .dbd-auto-switch[aria-checked=true]:after{transform:translateX(16px)}.dbd .dbd-auto-switch:disabled{cursor:default;opacity:.5}.dbd .dbd-routing-note{font-size:12px;color:var(--dbd-muted);margin:-2px 0 14px;line-height:1.7}.dbd .dbd-routing-note[data-enabled=true]{color:var(--dsw-alias-label-secondary,var(--dbd-text-secondary))}@container dbd-settings (max-width:360px){.dbd .dbd-account-switch-label{font-size:11px;gap:7px}.dbd .dbd-routing-note{font-size:11px}}

.dbd .dbd-pool-title{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.dbd .dbd-pool-member-count{font-size:11px;color:var(--dbd-muted);font-weight:400}.dbd input.dbd-pool-member{width:14px;height:14px;min-height:14px;margin:0;padding:0;flex:none;accent-color:var(--dbd-accent);cursor:pointer}.dbd input.dbd-pool-member:disabled{cursor:default;opacity:.5}.dbd .dbd-routing-last-switch{font-size:11px;color:var(--dbd-muted);line-height:1.7;margin:-4px 0 12px}
`
    // Shared icon artwork, copied unchanged from CodeArts Dock (MIT).
    const BRAND_ICON = 'data:image/png;base64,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4IOLf/0HT6jQMEwMgoDQIJRRwhSAI/NmGFBaqIydOqNCbSWcMAx6+zJhoKvVBoMWQjrpHChev2n13PxkVoxmUinboLNT84jyyPSvXF03jESnTI9BAwpAmC8flsJClMyKYvcRAEEkU/3YyX11mkkZsJ3Fi9vZGQlQmLZfbUweOHH+8eekZZMUSGRalg+WmUx95P13fO6Tvwdkfun7T3/9zoOHzzfASRqjA9uvWX7VdcuWr83Wm6o41wzLdSYUlpnLO0Y6KVJpM5lM9OUD15+6MNZseqtXjaTSqfm5GdMURPa5s9XHHj567vz8NTdd9XvveoNqlZ986oUbr7+qf2jlPXeftixLszY1DYQsDMCALAd0iwavmbn89aX5annKXTw0P798IFc/Dn/9jic9F01LhGEIiALNqGcHgRCl22oRCQDq7Stsu2zzYw8+lclmKuXS//ny3w+Prnr0/kecRGrlhsuLM2erxcUv/sc3SDv+sYFXXXXZ1EL5+JSarD12YPInSAaD7qQiojI1RBRkEhFxVJxGcesQokgm+9s9GtjONTIhceQcxfWvUbUppQaHF85emHz2gDQtKSUIsuxEIxBr1iz/2t996M23X3vn3Qf+9zee3neyJqXpOLJVyC3fNfT224Z2FpJun5XIW8VFt2c4m05abrHSmi36lRYGAYUessZQ9awdqi9Wps6PDw4NrhxZOTM9p7VOJExE++yZ6uMPHAaBf/BHb101lE8kjEx++aOPjkkpQw4yrr1seTO/s1w7nE1mOFTB1X84nu5vnilNnipV0eZCM/e/f++p4oxvJ0krRSTiutgI40IACL/67a8rgEMvHBaGuOMNr5wan7kwNkVITjo5OTF9/OCR5es2DK/b8tyDv7rh5muVcp+7c/YVO17R12M8crhS9k89ceprZMpcPm0a0nESpmGFYRjlgiDqtdNMzGEQsGatNGsNDCLp9C9V6UDcooSI7e5uJikRUCE5uVyrUhGCjHSSSACRcNKNAG+8dvu3v/SxfE/hr75473/9+qyrKekQArguNgh33jCQGMovA40hnQbILE/37hwevXJ09GWr+zb2SwxqEwtesQGBDypszFdEwEKI2amZZDK1YcO6+blF2RCmkpYQGuiF58ePHp547VteftnuzSdOzjz73GwULmUbMreyZfV6zWNJaVFubfHq352drMyfrCyUXH+Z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'
    function BrandIcon({ size = 18 }) {
      return h('img', { src: BRAND_ICON, width: size, height: size, alt: '', draggable: false, style: { display: 'block', objectFit: 'contain' } })
    }
    const ICONS = {
      accounts: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.87a4 4 0 0 1 0 7.75',
      models: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5',
      activity: 'M3 12h4l3-8 4 16 3-8h4',
      diagnostics: 'M9.17 4.83a4 4 0 0 1 5.66 0l4.34 4.34a4 4 0 0 1 0 5.66l-4.34 4.34a4 4 0 0 1-5.66 0l-4.34-4.34a4 4 0 0 1 0-5.66l4.34-4.34ZM12 8v4m0 4h.01',
      plus: 'M12 5v14M5 12h14', upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5', close: 'm6 6 12 12M6 18 18 6', check: 'm5 12 4 4L19 6',
      download: 'M12 4v12m0 0 5-5m-5 5-5-5M4 16v4h16v-4',
      refresh: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5',
      arrow: 'M7 17 17 7M7 7h10v10', shield: 'm12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7l8-4Zm-4 9 3 3 5-5',
      search: 'M21 21l-5-5m2-6a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
      copy: 'M9 9h12v12H9zM15 5V3H3v12h2', info: 'M12 10v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
      chevron: 'm9 5 7 7-7 7', clock: 'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
    }
    function Icon({ name, size = 16, ...props }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...props }, h('path', { d: ICONS[name] || ICONS.info }))
    }
    const healthNames = { available: '登录有效', credentials: '需要重新登录', rate_limited: '请求受限', network: '网络异常', error: '检查异常', unknown: '尚未检查' }
    const actionNames = { 'account.login': '登录豆包账号', 'account.rename': '修改账号名称', 'account.activate': '切换账号', 'account.autoswitch': '自动切换账号', 'account.switchsettings': '自动切换设置', 'account.remove': '移除账号', 'account.save': '保存账号', 'account.import': '导入账号备份', 'account.export': '导出账号备份', 'models.save': '保存模型配置', 'models.discover': '同步工作模型目录', 'models.test': '测试工作模型', 'model.request': '模型请求异常', 'models.request': '模型请求异常', 'connection.check': '检查账号登录', 'quota.refresh': '刷新工作额度', 'checkin.manual': '手动签到', 'checkin.auto': '自动签到', 'checkin.unavailable': '检查签到活动', 'checkin.settings': '自动签到设置', 'plugin.start': '插件已启动' }
    const isLoggingIn = (login) => login?.state === 'starting' || login?.state === 'waiting'
    function prettyTime(value) {
      const date = new Date(value)
      return Number.isFinite(date.getTime()) ? date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '未记录'
    }
    function formatCredits(value) {
      return Number.isFinite(value) ? value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—'
    }
    function checkinToday(account) {
      const today = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
      return account?.checkin?.date === today
    }
    function checkinFailureMessage(value) {
      const message = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
      return message ? message.length > 160 ? message.slice(0, 160) + '…' : message : '未返回失败原因，请在豆包官方页面检查。'
    }
    function validateAccountBackup(backup) {
      if (!backup || typeof backup !== 'object' || Array.isArray(backup) || backup.format !== 'dsh-dpoubaogongzuo.accounts' || backup.version !== 1 || typeof backup.exportedAt !== 'string' || !Number.isFinite(Date.parse(backup.exportedAt))) throw new Error('账号备份格式或版本不受支持，请选择豆包工作导出的 JSON 文件。')
      if (!Array.isArray(backup.accounts) || !backup.accounts.length || backup.accounts.length > 50) throw new Error('账号备份必须包含 1–50 个账号。')
      if (backup.accounts.some((account) => !account || typeof account !== 'object' || Array.isArray(account) || typeof account.label !== 'string' || !account.label.trim() || !account.session || typeof account.session !== 'object' || Array.isArray(account.session))) throw new Error('账号备份内容不完整，请重新导出后再导入。')
      return backup
    }
    async function readAccountBackup(file) {
      if (!file || typeof file.text !== 'function' || !Number.isFinite(file.size) || file.size <= 0 || file.size > ACCOUNT_BACKUP_MAX_BYTES) throw new Error('请选择不超过 2 MiB 的账号 JSON 备份文件。')
      let content
      try { content = await file.text() } catch { throw new Error('无法读取账号备份文件，请重新选择文件。') }
      let backup
      try { backup = JSON.parse(content) } catch { throw new Error('账号备份不是有效的 JSON 文件。') }
      return validateAccountBackup(backup)
    }
    function downloadAccountBackup(backup) {
      validateAccountBackup(backup)
      const blob = new Blob([JSON.stringify(backup, null, 2) + '\n'], { type: 'application/json;charset=utf-8' })
      if (blob.size > ACCOUNT_BACKUP_MAX_BYTES) throw new Error('账号备份超过 2 MiB，请分别导出账号。')
      const url = URL.createObjectURL(blob), anchor = document.createElement('a')
      const filename = `dsh-dpoubaogongzuo-accounts-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
      try {
        anchor.href = url; anchor.download = filename
        document.body.appendChild(anchor); anchor.click()
      } finally {
        anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      return filename
    }
    function accountImportFeedback(result) {
      const added = Number.isInteger(result.added) ? result.added : 0
      const updated = Number.isInteger(result.updated) ? result.updated : 0
      const failures = (result.results || []).filter((row) => !row.ok)
      const failed = Number.isInteger(result.failed) ? result.failed : failures.length
      const details = failures.slice(0, 3).map((row) => `${row.label || `第 ${row.index + 1} 项`}：${row.error || '登录状态验证失败'}`).join('；')
      return { text: `账号导入完成：新增 ${added} 个，更新 ${updated} 个，失败 ${failed} 个。${details}${failures.length > 3 ? `；另有 ${failures.length - 3} 项失败。` : ''}`, error: failed > 0 }
    }
    const accountListeners = new Set()
    function accountsChanged(source) { for (const listener of accountListeners) if (listener !== source) listener() }
    function ComposerAccountChip(props) {
      const [snapshot, setSnapshot] = useState(null)
      const [open, setOpen] = useState(false)
      const [busy, setBusy] = useState(false)
      const [problem, setProblem] = useState('')
      const [switchingId, setSwitchingId] = useState(null)
      const [position, setPosition] = useState(undefined)
      const container = useRef(null)
      const popup = useRef(null)
      const sequence = useRef(0)
      const loadController = useRef(null)
      const actionBusy = useRef(false)
      const projection = typeof props?.useProjection === 'function' ? props.useProjection('modelSelection') : undefined
      const selected = projection?.next ?? projection?.lastUsed
      const selectedProvider = typeof selected?.provider === 'string' ? selected.provider : undefined
      const ownsSelection = selectedProvider === undefined || selectedProvider === 'doubao'
      const load = useCallback(async (refresh = false) => {
        const current = ++sequence.current
        loadController.current?.abort()
        const controller = new AbortController()
        loadController.current = controller
        try {
          let result = await request(refresh ? '/quotas/refresh' : '/state', refresh ? {} : undefined, controller.signal)
          if (current !== sequence.current) return null
          setSnapshot(result)
          if (!refresh && result.activeAccountId) {
            try {
              const quota = await request('/quota', undefined, controller.signal)
              if (quota.accountId === result.activeAccountId) result = { ...result, accounts: result.accounts.map((account) => account.id === quota.accountId ? { ...account, quota: quota.quota } : account) }
            } catch (error) { result = { ...result, errors: { [result.activeAccountId]: error.message } } }
          }
          if (current !== sequence.current) return null
          setSnapshot(result)
          const errors = Object.values(result.errors || {}).filter(Boolean)
          setProblem(errors.length ? errors[0] : '')
          return result
        } catch (error) {
          if (current === sequence.current) setProblem(error.message)
          return null
        }
      }, [])
      useEffect(() => {
        if (!ownsSelection) { setOpen(false); return undefined }
        void load(false)
        const sync = () => { if (!actionBusy.current) void load(false) }
        accountListeners.add(sync)
        const interval = setInterval(sync, 60 * 1000)
        return () => { clearInterval(interval); accountListeners.delete(sync); sequence.current += 1; loadController.current?.abort() }
      }, [load, ownsSelection])
      useEffect(() => {
        if (!open) return undefined
        const win = globalThis.window
        if (typeof win?.addEventListener !== 'function') return undefined
        const place = () => {
          const rect = container.current?.getBoundingClientRect()
          if (!rect) return
          if (rect.bottom < 0 || rect.top > win.innerHeight) { setOpen(false); return }
          const width = Math.min(360, win.innerWidth - 28)
          const above = rect.top - 24, below = win.innerHeight - rect.bottom - 24
          const up = above >= 180 || above >= below
          setPosition({ position: 'fixed', width, left: Math.max(14, Math.min(rect.right - width, win.innerWidth - width - 14)), right: 'auto', bottom: up ? win.innerHeight - rect.top + 10 : 'auto', top: up ? 'auto' : rect.bottom + 10, maxHeight: Math.max(80, up ? above : below), overflowY: 'auto' })
        }
        place()
        const onScroll = (event) => { if (!popup.current?.contains(event.target)) place() }
        const observer = typeof globalThis.ResizeObserver === 'function' ? new globalThis.ResizeObserver(place) : undefined
        if (globalThis.document?.body) observer?.observe(globalThis.document.body)
        win.addEventListener('resize', place)
        win.addEventListener('scroll', onScroll, true)
        return () => { observer?.disconnect(); win.removeEventListener('resize', place); win.removeEventListener('scroll', onScroll, true) }
      }, [open])
      useEffect(() => {
        const doc = globalThis.document
        if (!open || typeof doc?.addEventListener !== 'function') return undefined
        popup.current?.querySelector('button:not(:disabled)')?.focus({ preventScroll: true })
        const onDown = (event) => { if (container.current && !container.current.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false) }
        const onKey = (event) => { if (event.key === 'Escape') { setOpen(false); container.current?.querySelector('.dbd-chip-trigger')?.focus() } }
        doc.addEventListener('mousedown', onDown)
        doc.addEventListener('keydown', onKey)
        return () => { doc.removeEventListener('mousedown', onDown); doc.removeEventListener('keydown', onKey) }
      }, [open])
      const refresh = async () => {
        if (actionBusy.current) return
        actionBusy.current = true; setBusy(true)
        try { await load(true); accountsChanged(load) }
        finally { actionBusy.current = false; setBusy(false) }
      }
      const activate = async (account) => {
        if (!account || account.id === snapshot?.activeAccountId || actionBusy.current) return
        actionBusy.current = true; sequence.current += 1
        loadController.current?.abort()
        setBusy(true); setSwitchingId(account.id); setProblem('')
        try {
          await request('/accounts/activate', { id: account.id })
          // The prior headline belongs to the old account even if the next read fails.
          setSnapshot((previous) => previous ? { ...previous, activeAccountId: account.id } : previous)
          await load(false)
          accountsChanged(load)
        } catch (error) { setProblem(error.message) }
        finally { actionBusy.current = false; setBusy(false); setSwitchingId(null) }
      }
      if (!ownsSelection) return null
      const accounts = Array.isArray(snapshot?.accounts) ? snapshot.accounts : []
      const active = accounts.find((account) => account.id === snapshot?.activeAccountId)
      const balance = active?.quota?.available
      return h('div', { className: 'dbd-chip', ref: container },
        h('button', { type: 'button', className: 'dbd-chip-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': open, onClick: () => { setOpen((value) => !value); if (!open && !actionBusy.current) void load(false) } },
          h('span', { className: 'dbd-chip-mark', 'aria-hidden': true }, '◈'),
          accounts.length ? `积分 ${formatCredits(balance)}` : snapshot ? '未添加豆包账号' : '豆包积分'),
        open ? createPortal(h('section', { className: 'dbd-credit-pop', ref: popup, style: position, role: 'dialog', 'aria-label': '豆包账号与积分' },
          h('div', { className: 'dbd-credit-head' },
            h('strong', { className: 'dbd-credit-title' }, '豆包账号与积分'),
            h('button', { type: 'button', disabled: busy, title: '刷新所有账号积分', 'aria-label': '刷新所有账号积分', onClick: refresh },
              h(Icon, { name: 'refresh', size: 14, className: `dbd-credit-refresh-icon${busy && !switchingId ? ' dbd-credit-spin' : ''}` }), '刷新'),
            h('button', { type: 'button', className: 'dbd-credit-manage', onClick: () => { setOpen(false); props?.openSettings?.() } }, '⚙ 设置')),
          accounts.length ? h('table', { className: 'dbd-credit-table' },
            h('thead', null, h('tr', null, h('th', { scope: 'col' }, '账号'), h('th', { scope: 'col' }, '积分'))),
            h('tbody', null, accounts.map((account) => {
              const current = account.id === snapshot?.activeAccountId
              const points = account.quota?.available
              const expiring = account.quota?.expiringSoon
              return h('tr', { key: account.id },
                h('td', null, h('button', { type: 'button', className: 'dbd-credit-account', disabled: current || busy, 'aria-busy': switchingId === account.id, title: current ? '当前使用账号' : `切换到${account.label}`, onClick: () => activate(account) },
                  h('span', { className: `dbd-credit-dot${current ? ' dbd-credit-dot-current' : ''}`, 'aria-hidden': true }),
                  h('span', { className: 'dbd-credit-account-name' }, h('strong', null, account.label), switchingId === account.id ? h('span', { className: 'dbd-credit-current', role: 'status' }, '正在切换…') : current ? h('span', { className: 'dbd-credit-current' }, '当前选用') : null))),
                h('td', { className: 'dbd-credit-value' }, formatCredits(points), snapshot.errors?.[account.id] ? h('span', { className: 'dbd-credit-expiring', title: snapshot.errors[account.id] }, Number.isFinite(points) ? '刷新失败 · 上次结果' : '暂未获取') : null, Number.isFinite(expiring) && expiring > 0 ? h('span', { className: 'dbd-credit-expiring', title: '未来 7 天内到期的活动积分' }, `${formatCredits(expiring)} 积分即将到期`) : null))
            }))) : h('p', { className: 'dbd-credit-empty' }, snapshot ? '还没有已连接的豆包账号。' : problem ? '暂时无法读取账号信息，请刷新重试。' : '正在读取账号信息…'),
          problem ? h('p', { className: 'dbd-credit-meta dbd-credit-error', role: 'status' }, problem) : null,
          active?.quota?.updatedAt ? h('p', { className: 'dbd-credit-meta' }, `当前账号积分更新于 ${prettyTime(active.quota.updatedAt)} · 来自豆包工作服务`) : null,
        ), globalThis.document?.body) : null)
    }
    function parseQuery(value) {
      let query
      try { query = JSON.parse(value) } catch { throw new Error('请求查询参数必须是有效的 JSON 对象。') }
      if (!query || typeof query !== 'object' || Array.isArray(query)) throw new Error('请求查询参数必须是 JSON 对象。')
      if (!query.aid || !query.device_id || Object.values(query).some((v) => typeof v !== 'string' || !v.trim())) throw new Error('请填写同一次豆包工作请求的 aid、device_id，所有参数值都必须是字符串。')
      return query
    }
    function formatModelTokens(value) {
      const count = Number(value)
      if (!Number.isFinite(count)) return '—'
      const unit = count >= 1_000_000 ? 1_000_000 : count >= 1_000 ? 1_000 : 1
      return `${Number((count / unit).toFixed(1))}${unit === 1_000_000 ? 'M' : unit === 1_000 ? 'K' : ''}`
    }
    function modelBadges(model) {
      return [...new Set(String(model?.badge || '').split(' · ').map((text) => text.trim()).filter(Boolean))].map((text) => ({ text, promo: /新上线|限时优惠|小额免费/.test(text) }))
    }
    function modelCreditCost(model) {
      const match = String(model?.badge || '').match(/(\d+(?:\.\d+)?)\s*(?:x|×)/i)
      if (!match) return modelBadges(model).some((tag) => /^(免费|free)$/i.test(tag.text)) ? { value: 0, label: '免费', free: true } : null
      const value = Number(match[1])
      return Number.isFinite(value) ? { value, label: `${match[1]}x`, free: false } : null
    }
    function validateModels(models) {
      const ids = new Set()
      for (const model of models) {
        if (!model.id?.trim() || !model.modelItemKey?.trim()) return '请填写模型 ID 和工作模型 Key。'
        if (!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(model.id) || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(model.modelItemKey)) return '模型 ID 和 Key 只能包含字母、数字及 . _ : / -。'
        if (ids.has(model.id.trim())) return `模型 ID 重复：${model.id}`
        ids.add(model.id.trim())
        if (!model.name?.trim()) return '请填写模型显示名称。'
        if (!Number.isInteger(Number(model.contextWindow)) || Number(model.contextWindow) < MIN_CONTEXT_WINDOW || Number(model.contextWindow) > MAX_CONTEXT_WINDOW) return '上下文长度必须为 81,920–1,000,000 之间的整数。'
        if (!Number.isInteger(Number(model.maxTokens)) || Number(model.maxTokens) < 1 || Number(model.maxTokens) > 8192) return '最大输出必须为 1–8,192 之间的整数。'
        if (model.mode !== 'work' || !['remote', 'fallback', 'manual'].includes(model.source)) return '工作模型来源无效。'
        if (!['auto', 'enabled', 'disabled'].includes(model.thinking)) return '请选择有效的思考模式。'
        if (model.defaultReasoningEffort !== undefined && (!model.reasoning || !model.reasoningLevels?.some((level) => level.id === model.defaultReasoningEffort))) return '请选择目录提供的默认推理强度。'
      }
      return null
    }
    async function request(path, body, signal) {
      const method = body === undefined ? 'GET' : 'POST'
      let response
      try {
        response = await fetch(ROUTE + path, { method, credentials: 'same-origin', headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), ...(signal ? { signal } : {}) })
      } catch (error) { if (error?.name === 'AbortError') throw error; throw new Error('无法连接插件服务，请检查插件是否已启用。') }
      const mediaType = response.headers?.get?.('content-type')?.split(';', 1)[0].trim().toLowerCase()
      const contentType = mediaType && /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(mediaType) ? mediaType : '未提供'
      const detail = `${method} ${(ROUTE + path).split(/[?#]/, 1)[0]}；HTTP ${Number.isInteger(response.status) ? response.status : '未知'}；Content-Type: ${contentType}`
      const unloaded = () => new Error(`插件接口尚未加载（${detail}）。请在插件管理中重新加载豆包工作。`)
      let result
      try { result = await response.json() } catch (error) {
        if (error?.name === 'AbortError') throw error
        if (response.status === 404) throw unloaded()
        if (contentType === 'text/html' || contentType === 'application/xhtml+xml') throw new Error(`插件 API 返回了网页（${detail}）。请检查宿主路由或登录状态。`)
        throw new Error(`插件服务未返回有效 JSON（${detail}），请检查宿主日志。`)
      }
      if (response.status === 404) throw unloaded()
      if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error(`插件服务返回的 JSON 格式无效（${detail}）。`)
      if (!response.ok || result.ok === false) throw new Error(result.error || `请求失败（HTTP ${response.status}）。`)
      return result
    }
    function Button({ children, icon, variant, className = '', busy, ...props }) {
      return h('button', { type: 'button', ...props, className: `dbd-btn ${variant ? `dbd-btn-${variant}` : ''} ${className}` }, busy ? h(Icon, { name: 'refresh', size: 13, className: 'dbd-spinning' }) : icon ? h(Icon, { name: icon, size: 13 }) : null, children)
    }
    function Field({ label, hint, children }) { return h('label', { className: 'dbd-field' }, label, children, hint ? h('span', null, hint) : null) }
    function Empty({ icon, title, text, action }) { return h('div', { className: 'dbd-empty' }, h('div', { className: 'dbd-empty-icon' }, h(Icon, { name: icon, size: 22 })), h('h3', null, title), h('p', null, text), action) }
    function Modal({ title, description, busy, onClose, children }) {
      const ref = useRef(null)
      const current = useRef(null)
      current.current = { busy, onClose }
      useEffect(() => {
        const previous = document.activeElement
        const node = ref.current
        const focusable = () => Array.from(node?.querySelectorAll('input,textarea,select,button,[href],[tabindex="0"]') || []).filter((el) => !el.disabled)
        ;(focusable().find((el) => el.tagName === 'INPUT') || node)?.focus()
        const keydown = (event) => {
          if (event.key === 'Escape') { event.preventDefault(); if (!current.current.busy) current.current.onClose(); return }
          if (event.key !== 'Tab') return
          const els = focusable()
          if (current.current.busy || !els.length) { event.preventDefault(); node?.focus(); return }
          if (!els.includes(document.activeElement)) { event.preventDefault(); (event.shiftKey ? els.at(-1) : els[0]).focus() }
          else if (event.shiftKey && document.activeElement === els[0]) { event.preventDefault(); els.at(-1).focus() }
          else if (!event.shiftKey && document.activeElement === els.at(-1)) { event.preventDefault(); els[0].focus() }
        }
        document.addEventListener('keydown', keydown)
        return () => { document.removeEventListener('keydown', keydown); previous?.focus?.() }
      }, [])
      useEffect(() => { if (busy || !ref.current?.contains(document.activeElement)) ref.current?.focus() }, [busy])
      return h('div', { className: 'dbd-modal-backdrop', onMouseDown: (e) => { if (e.target === e.currentTarget && !busy) onClose() } }, h('section', { className: 'dbd-modal', role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'dbd-modal-title', tabIndex: -1, ref }, h('div', { className: 'dbd-modal-heading' }, h('div', null, h('h2', { id: 'dbd-modal-title' }, title), description ? h('p', { className: 'dbd-description' }, description) : null), h('button', { type: 'button', className: 'dbd-icon-btn', 'aria-label': '关闭弹窗', disabled: busy, onClick: onClose }, h(Icon, { name: 'close', size: 18 }))), children))
    }
    function AccountForm({ account, onSave, onClose, busy }) {
      const [label, setLabel] = useState(account.label || '')
      const [error, setError] = useState('')
      const submit = async (event) => {
        event.preventDefault()
        const data = { id: account.id, label: label.trim() }
        if (!data.label) { setError('请填写账号名称。'); return }
        setError('')
        await onSave(data, setError)
      }
      return h(Modal, { title: '修改账号名称', description: '只修改本机显示名称，不修改豆包账号。', onClose, busy }, h('form', { className: 'dbd-form', onSubmit: submit },
        h(Field, { label: '账号名称' }, h('input', { value: label, onChange: (e) => setLabel(e.target.value), placeholder: '例如：日常开发 / 备用账号', maxLength: 80, autoComplete: 'off', disabled: busy, required: true })),
        error ? h('div', { className: 'dbd-flash dbd-flash-error', role: 'alert' }, error) : null,
        h('div', { className: 'dbd-modal-actions' }, h(Button, { onClick: onClose, disabled: busy }, '取消'), h(Button, { type: 'submit', variant: 'primary', busy, disabled: busy }, busy ? '处理中…' : '保存名称'))))
    }
    function solveKind(errorCode, detail) {
      const code = String(errorCode || '')
      const text = String(detail || '')
      if (['RISK_CONTROL', 'RISK_CHALLENGE', 'RISK', '710022004'].includes(code) || /710022004|风控|人机|验证|captcha|challenge/i.test(text)) return 'risk'
      if (['SESSION_EXPIRED', 'AUTH', 'IDENTITY_INCOMPLETE', 'IDENTITY_UNCONFIRMED'].includes(code) || /登录已过期|重新登录|未接受当前登录会话|浏览器指纹/.test(text)) return 'session'
      if (['RATE_LIMITED', 'ACCOUNT_RATE_LIMITED', 'QUOTA_EXHAUSTED', 'QUOTA_EXCEEDED'].includes(code) || /额度不足|请求受限|限流|rate limited/i.test(text)) return 'quota'
      if (['NETWORK_TIMEOUT', 'NETWORK', 'SERVER'].includes(code) || /网络|超时|timeout/i.test(text)) return 'network'
      return 'generic'
    }
    const SOLVE_GUIDES = {
      risk: { title: '解决风控 / 人机验证', icon: 'shield', summary: '豆包要求验证或暂时限制了这次请求。完成页面验证、重新登录取到浏览器指纹后通常会自动恢复。', steps: [
        '打开豆包网页并登录同一个账号。',
        '如果页面出现验证题，按提示完成人机验证。',
        '切到「工作」模式发一条消息，确认能正常回复。',
        '回到 DSH，在「账号」页重新添加该账号以刷新浏览器指纹（fp），然后重试。',
        '连续失败时静置 3-5 分钟再试，避免触发账号限流。',
      ] },
      session: { title: '解决登录失效', icon: 'accounts', summary: '当前登录会话已失效或缺少浏览器指纹。重新登录即可恢复。', steps: [
        '打开豆包网页，确认账号处于登录状态。',
        '回到 DSH「账号」页，移除旧账号后重新添加并登录。',
        '登录时在弹出的豆包窗口里切到「工作」发一条消息，让插件取到浏览器指纹（fp）。',
        '完成后重新发起刚才失败的操作。',
      ] },
      quota: { title: '解决额度不足 / 请求受限', icon: 'info', summary: '豆包工作额度不足，或该账号暂时被限流。', steps: [
        '打开豆包网页，在「工作」页查看当前账号的剩余额度。',
        '如果是限流，静置 3-5 分钟后再试，期间不要连续重试。',
        '额度不足时更换有额度的账号，或等待额度恢复。',
        '回到 DSH 点击活动记录页的「刷新」，再重试。',
      ] },
      network: { title: '解决网络 / 服务异常', icon: 'refresh', summary: '连接豆包时超时或服务暂时不可用。', steps: [
        '检查本机网络与代理设置。',
        '在豆包网页确认能正常打开和回复。',
        '回到 DSH 点击活动记录页的「刷新」，再重试。',
      ] },
      generic: { title: '处理异常', icon: 'info', summary: '这条异常没有匹配到已知类型，可先按下面的步骤排查。', steps: [
        '打开豆包网页，确认账号登录、能正常回复。',
        '在 DSH「账号」页检查登录状态，必要时重新添加账号。',
        '在 DSH「模型」页检查模型是否启用、配置是否正确。',
        '仍失败时，展开该记录的「技术详情」并复制详情反馈。',
      ] },
    }
    function SolveModal({ record, errorCode, onGoAccounts, onGoModels, onClose }) {
      const code = String(errorCode || record?.errorCode || '')
      const detail = record?.detail || ''
      const guide = SOLVE_GUIDES[solveKind(code, detail)]
      return h(Modal, { title: guide.title, description: '异常详情与处理步骤', onClose },
        h('div', { className: 'dbd-notice', style: { marginBottom: 14 } }, h(Icon, { name: guide.icon, size: 16 }), h('div', null, h('strong', null, code ? '错误代码：' + code : '未记录错误代码'), h('p', null, guide.summary))),
        record?.title ? h('p', { className: 'dbd-description', style: { marginBottom: 6 } }, '失败操作：' + (record.title || actionNames[record.action] || record.action)) : null,
        detail ? h('p', { className: 'dbd-description', style: { marginBottom: 10, overflowWrap: 'anywhere' } }, '详情：' + detail) : null,
        h('ol', { style: { margin: '10px 0 16px', paddingLeft: 22, fontSize: 12, lineHeight: 1.9 } }, guide.steps.map((step, index) => h('li', { key: index }, step))),
        h('div', { className: 'dbd-modal-actions', style: { flexWrap: 'wrap', justifyContent: 'flex-start' } },
          h('a', { className: 'dbd-btn', href: 'https://www.doubao.com/chat/', target: '_blank', rel: 'noreferrer', style: { textDecoration: 'none' } }, h(Icon, { name: 'arrow', size: 13 }), '打开豆包网页'),
          h(Button, { onClick: onGoAccounts }, '去账号页'),
          h(Button, { onClick: onGoModels }, '去模型页'),
          h(Button, { variant: 'primary', onClick: onClose }, '知道了')))
    }
    function SettingsPage() {
      const [tab, setTab] = useState('accounts')
      const [state, setState] = useState(null)
      const [models, setModels] = useState([])
      const [modelSaveStatus, setModelSaveStatus] = useState(null)
      const [modelTestResults, setModelTestResults] = useState({})
      const [modelTestRun, setModelTestRun] = useState(null)
      const [login, setLogin] = useState({ state: 'idle' })
      const [quota, setQuota] = useState(null)
      const [quotaError, setQuotaError] = useState('')
      const [quotaLoading, setQuotaLoading] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [flash, setFlash] = useState(null)
      const [busy, setBusy] = useState('')
      const [exportingAccountId, setExportingAccountId] = useState(null)
      const [modal, setModal] = useState(null)
      const [search, setSearch] = useState('')
      const [modelFilter, setModelFilter] = useState('all')
      const [activityOnlyErrors, setActivityOnlyErrors] = useState(false)
      const [activityCopy, setActivityCopy] = useState(null)
      const [diagnostic, setDiagnostic] = useState(null)
      const mounted = useRef(true)
      const busyRef = useRef(false)
      const openingCheckStarted = useRef(false)
      const loginRef = useRef(login)
      loginRef.current = login
      const stateRevision = useRef(0)
      const quotaRevision = useRef(0)
      // Every state refresh must see edits made while its request was pending.
      const modelDraftDirty = useRef(false)
      const modelTestController = useRef(null)
      const accountImportInput = useRef(null)
      const modalRef = useRef(null)
      modalRef.current = modal
      const applyState = useCallback((data, replaceModels = false) => {
        const adoptModels = replaceModels || !modelDraftDirty.current
        setState(data)
        if (adoptModels) setModels(data.models.map((model) => ({ ...model })))
        loginRef.current = data.login || { state: 'idle' }
        setLogin(loginRef.current)
      }, [])
      const initialLoad = useCallback(async (signal) => {
        const revision = stateRevision.current
        try { const data = await request('/state', undefined, signal); if (!mounted.current || signal?.aborted || revision !== stateRevision.current) return false; applyState(data); setLoadError(''); return true }
        catch (error) { if (error?.name !== 'AbortError' && !signal?.aborted && mounted.current && revision === stateRevision.current) setLoadError(error.message); return false }
      }, [applyState])
      useEffect(() => { mounted.current = true; const controller = new AbortController(); void initialLoad(controller.signal); return () => { mounted.current = false; controller.abort(); modelTestController.current?.abort(); modalRef.current = null } }, [initialLoad])
      useEffect(() => {
        let disposed = false, controller
        const listener = async () => {
          if (busyRef.current) return
          controller?.abort()
          controller = new AbortController()
          const current = controller, revision = stateRevision.current
          try {
            const next = await request('/state', undefined, current.signal)
            if (disposed || !mounted.current || current.signal.aborted || revision !== stateRevision.current) return
            applyState(next); setLoadError('')
            setQuota(next.accounts.find((account) => account.id === next.activeAccountId)?.quota || null)
          } catch { /* The next explicit settings action can retry a failed read. */ }
        }
        accountListeners.add(listener)
        const interval = setInterval(listener, 60 * 1000)
        window.addEventListener?.('focus', listener)
        return () => { disposed = true; clearInterval(interval); controller?.abort(); accountListeners.delete(listener); window.removeEventListener?.('focus', listener) }
      }, [applyState])
      useEffect(() => {
        if (!isLoggingIn(login)) return
        let disposed = false, timer
        const controller = new AbortController()
        const poll = async () => {
          try {
            const response = await request('/login/status', undefined, controller.signal)
            if (disposed || !mounted.current) return
            const next = response.login || response
            // Reload before publishing the terminal state: changing login.state first
            // would dispose this polling effect and abort its own state refresh.
            if (next.state === 'success') {
              const refreshed = await initialLoad(controller.signal)
              if (!mounted.current) return
              if (refreshed) { setFlash({ text: '豆包账号已连接，可前往「模型」页查看或同步模型目录。', error: false }); accountsChanged(); return }
              if (disposed) return
            } else {
              setLogin(next)
              if (!isLoggingIn(next)) return
            }
          } catch (error) { if (disposed || error?.name === 'AbortError') return }
          if (!disposed) timer = setTimeout(poll, 2000)
        }
        timer = setTimeout(poll, 2000)
        return () => { disposed = true; clearTimeout(timer); controller.abort() }
      }, [login.state, login.startedAt, initialLoad])
      useEffect(() => {
        setQuota(null); setQuotaError(''); setModelTestResults({}); modelTestController.current?.abort()
        if (!state?.activeAccountId) return
        let disposed = false
        const controller = new AbortController()
        const revision = quotaRevision.current
        setQuotaLoading(true)
        void request('/quota', undefined, controller.signal).then((result) => {
          if (disposed || revision !== quotaRevision.current || result.accountId !== state.activeAccountId) return
          setQuota(result.quota)
          setState((previous) => ({ ...previous, accounts: previous.accounts.map((account) => account.id === result.accountId ? { ...account, quota: result.quota } : account) }))
        }).catch((error) => { if (!disposed && revision === quotaRevision.current && error?.name !== 'AbortError') setQuotaError(error.message) }).finally(() => { if (!disposed) setQuotaLoading(false) })
        return () => { disposed = true; controller.abort() }
      }, [state?.activeAccountId])
      const dirty = state ? JSON.stringify(models) !== JSON.stringify(state.models) : false
      const activeQuota = quota || state?.accounts.find((account) => account.id === state.activeAccountId)?.quota || null
      modelDraftDirty.current = dirty
      const closeModal = useCallback(() => { if (!busyRef.current) { modalRef.current = null; setModal(null) } }, [])
      const run = async (path, data, success, replaceModels = false, signal) => {
        if (busyRef.current || (path === '/login/start' && isLoggingIn(loginRef.current))) return null
        busyRef.current = true; stateRevision.current += 1; setBusy(path); setFlash(null)
        if (path.startsWith('/quota') || path === '/accounts/check' || path === '/checkin/all' || path === '/checkin/settings') quotaRevision.current += 1
        const reportSuccess = (result) => { if (success) { const feedback = typeof success === 'function' ? success(result) : success; setFlash(typeof feedback === 'string' ? { text: feedback, error: false } : feedback) } }
        try {
          const result = await request(path, data, signal)
          if (!mounted.current || signal?.aborted) return null
          if (result.login) { loginRef.current = result.login; setLogin(result.login) }
          if (result.login?.state === 'error') throw new Error(result.login.message || '登录验证失败，请重新登录。')
          // Confirmed transitions need no state read; polling loads the saved account.
          if ((path === '/login/start' && isLoggingIn(result.login)) || (path === '/login/cancel' && result.login?.state === 'cancelled')) { reportSuccess(result); return result }
          const next = (path === '/quotas/refresh' || path === '/checkin/all' || path === '/checkin/settings' || path === '/accounts/auto-switch') && Array.isArray(result.accounts) ? result : await request('/state', undefined, signal)
          if (!mounted.current || signal?.aborted) return null
          applyState(next, replaceModels)
          if (path.startsWith('/accounts/') || path.startsWith('/quota') || path === '/checkin/all' || path === '/checkin/settings') accountsChanged()
          if ((path === '/accounts/check' || path === '/quotas/refresh' || path === '/checkin/all' || path === '/checkin/settings') && Array.isArray(next.accounts)) { setQuota(next.accounts.find((account) => account.id === next.activeAccountId)?.quota || null); setQuotaError(next.errors?.[next.activeAccountId] || '') }
          if (result.quota) { setQuota(result.quota); setQuotaError('') }
          reportSuccess(result)
          return result
        } catch (error) { if (mounted.current && !signal?.aborted) setFlash({ text: error.message, error: true }); return null }
        finally { busyRef.current = false; if (mounted.current) setBusy('') }
      }
      useEffect(() => {
        if (!state || openingCheckStarted.current) return
        openingCheckStarted.current = true
        if (!state.accounts.length || isLoggingIn(loginRef.current)) return
        const now = Date.now()
        const needsCheck = state.accounts.some((account) => {
          const age = now - Date.parse(account.health?.checkedAt || '')
          return !account.health || account.health.state === 'unknown' || !Number.isFinite(age) || age < 0 || age >= ACCOUNT_CHECK_INTERVAL_MS
        })
        if (!needsCheck) return
        const controller = new AbortController()
        void run('/accounts/check', { automatic: true }, null, false, controller.signal)
        return () => controller.abort()
      }, [Boolean(state)])
      const saveAccount = async (data, setError) => {
        const result = await run('/accounts/save', data, '账号名称已保存。')
        if (result) setModal(null)
        else setError('保存失败，请查看页面错误提示后重试。')
      }
      const importAccounts = async (event) => {
        const input = event.currentTarget || event.target
        const file = input.files?.[0]
        input.value = ''
        if (!file || busyRef.current || isLoggingIn(login)) return null
        busyRef.current = true; stateRevision.current += 1; setBusy('/accounts/import-file'); setFlash(null)
        try {
          const backup = await readAccountBackup(file)
          if (!mounted.current) return null
          const result = await request('/accounts/import-file', { backup })
          if (!mounted.current) return null
          if (!Array.isArray(result.accounts) || !Array.isArray(result.models)) throw new Error('导入结果无法识别，请刷新账号列表确认导入结果。')
          applyState(result)
          setQuota(result.accounts.find((account) => account.id === result.activeAccountId)?.quota || null); setQuotaError('')
          setFlash(accountImportFeedback(result)); accountsChanged()
          return result
        } catch (error) { if (mounted.current) setFlash({ text: error.message, error: true }); return null }
        finally { busyRef.current = false; if (mounted.current) setBusy('') }
      }
      const exportAccounts = async (account) => {
        if (busyRef.current || !state?.accounts.length) return
        if (!window.confirm(`导出${account ? `「${account.label}」` : '全部账号'}的 JSON 备份将包含 Cookie 等明文登录凭据。请仅保存在可信设备，不要分享或上传。继续导出？`)) return
        busyRef.current = true; stateRevision.current += 1; setBusy('/accounts/export'); setExportingAccountId(account?.id || null); setFlash(null)
        try {
          const result = await request('/accounts/export', account ? { id: account.id } : {})
          if (!mounted.current) return
          downloadAccountBackup(result.backup)
          setFlash({ text: '账号备份已导出，文件包含明文登录凭据，请妥善保管。', error: false })
        } catch (error) { if (mounted.current) setFlash({ text: error.message, error: true }) }
        finally { busyRef.current = false; if (mounted.current) { setBusy(''); setExportingAccountId(null) } }
      }
      const startLogin = () => run('/login/start', {}, '登录已启动，请在浏览器中完成豆包登录。')
      const refreshQuota = () => run('/quotas/refresh', {}, (result) => {
        const errors = Object.values(result.errors || {}).filter(Boolean)
        return { text: errors.length ? `工作额度已刷新，${errors.length} 个账号未能更新，已保留上次结果。${errors[0]}` : '工作额度已刷新。', error: errors.length > 0 }
      })
      const checkinAll = () => {
        const accounts = state?.accounts || []
        if (busyRef.current || !state?.checkinEnabled || !accounts.length) return
        void run('/checkin/all', {}, (result) => {
          const rows = Array.isArray(result.results) ? result.results : []
          const count = (status) => rows.filter((row) => row.ok && row.checkin?.status === status).length
          const failedRows = rows.filter((row) => !row.ok)
          const labels = failedRows.slice(0, 5).map((row) => result.accounts?.find((account) => account.id === row.accountId)?.label || '账号')
          const remainder = failedRows.length > labels.length ? `等 ${failedRows.length} 个账号` : ''
          const reasons = [...new Set(failedRows.map((row) => checkinFailureMessage(row.error)))]
          const failureDetails = reasons.slice(0, 3).map((reason) => reason.replace(/[。；;]+$/, '')).join('；') + (reasons.length > 3 ? '；其余原因请查看对应账号行' : '')
          return { text: `多账号签到完成：新增领取 ${count('success')} 个，今日已签到 ${count('already')} 个，无可领取活动 ${count('unavailable')} 个，失败 ${failedRows.length} 个。${failedRows.length ? `未完成：${labels.join('、')}${remainder}。失败原因：${failureDetails}。请核对结果后再点击一键签到；已完成账号会自动跳过。` : ''}`, error: failedRows.length > 0 }
        })
      }
      const editModel = (id, property, value) => {
        setModelSaveStatus(null)
        setModels((list) => list.map((m) => m.id === id ? { ...m, [property]: value, ...(property === 'reasoning' && !value ? { defaultReasoningEffort: undefined } : {}) } : m))
        setModelTestResults((previous) => { const next = { ...previous }; delete next[id]; return next })
      }
      const saveModels = async () => {
        if (busyRef.current || !dirty) return
        const error = validateModels(models)
        if (error) { setModelSaveStatus({ state: 'error', text: error }); return }
        const submitted = models.map((m) => ({ ...m, contextWindow: Number(m.contextWindow), maxTokens: Number(m.maxTokens), images: Boolean(m.images) }))
        busyRef.current = true; stateRevision.current += 1; setBusy('/models/save'); setFlash(null)
        setModelSaveStatus({ state: 'saving', text: '正在保存模型配置…' })
        let saved = false
        try {
          await request('/models/save', { models: submitted })
          saved = true
          if (!mounted.current) return
          // The POST confirms persistence; a failed follow-up read must not imply another save is needed.
          setState((previous) => ({ ...previous, models: submitted }))
          setModels(submitted.map((m) => ({ ...m })))
          setModelSaveStatus({ state: 'saving', text: '配置已保存，正在刷新列表…' })
          const next = await request('/state')
          if (!mounted.current) return
          applyState(next, true)
          setModelSaveStatus({ state: 'success', text: '工作模型配置已保存，已通知 Harness 更新列表。' })
        } catch (error) {
          if (mounted.current) setModelSaveStatus({ state: saved ? 'warning' : 'error', text: saved ? `配置已保存，但页面状态刷新失败。请重新加载页面确认。${error.message}` : `保存失败：${error.message}` })
        } finally { busyRef.current = false; if (mounted.current) setBusy('') }
      }
      const discover = () => { if (dirty && !window.confirm('同步目录将重新载入模型列表，未保存的修改会丢失。继续？')) return; setModelSaveStatus(null); setModelTestResults({}); void run('/models/discover', {}, (r) => `工作模型目录已同步${r.count !== undefined ? ` · ${r.count} 个模型` : ''}。`, true) }
      const testModels = async (targets, batch = false) => {
        if (busyRef.current || !targets.length || !state?.accounts.some((account) => account.id === state.activeAccountId)) return
        if ((batch && dirty) || targets.some((model) => JSON.stringify(model) !== JSON.stringify(state.models.find((saved) => saved.id === model.id)))) {
          setFlash({ text: '请先保存模型配置，再进行测试。', error: true }); return
        }
        const controller = new AbortController()
        modelTestController.current = controller
        busyRef.current = true; stateRevision.current += 1; setBusy('/models/test'); setFlash(null)
        setModelTestRun({ batch, completed: 0, total: targets.length })
        setModelTestResults((previous) => ({ ...previous, ...Object.fromEntries(targets.map((model) => [model.id, { state: 'waiting' }])) }))
        const results = []
        try {
          for (const model of targets) {
            if (!mounted.current || controller.signal.aborted) return
            setModelTestResults((previous) => ({ ...previous, [model.id]: { state: 'testing' } }))
            let result
            try {
              const response = await request('/models/test', { id: model.id }, controller.signal)
              result = { state: 'success', latencyMs: response.latencyMs }
            } catch (error) {
              if (error?.name === 'AbortError' || controller.signal.aborted || !mounted.current) return
              result = { state: 'error', error: error.message }
            }
            if (!mounted.current || controller.signal.aborted) return
            results.push({ model, ...result })
            setModelTestResults((previous) => ({ ...previous, [model.id]: result }))
            setModelTestRun({ batch, completed: results.length, total: targets.length })
          }
          let refreshError = ''
          try {
            const next = await request('/state', undefined, controller.signal)
            if (!mounted.current || controller.signal.aborted) return
            applyState(next)
          } catch (error) {
            if (error?.name === 'AbortError' || controller.signal.aborted || !mounted.current) return
            refreshError = `测试结果已保留，但刷新状态失败：${error.message}`
          }
          const passed = results.filter((result) => result.state === 'success').length
          const failed = results.length - passed
          const first = results[0]
          const text = batch ? `启用模型测试完成：${passed} 个通过，${failed} 个失败。` : passed ? `模型测试通过 · ${first.model.name}${Number.isFinite(first.latencyMs) ? ` · ${first.latencyMs} ms` : ''}。` : `「${first.model.name}」测试失败：${first.error}`
          setFlash({ text: `${text}${refreshError ? ` ${refreshError}` : ''}`, error: failed > 0 || !!refreshError })
        } finally {
          if (modelTestController.current === controller) modelTestController.current = null
          busyRef.current = false
          if (mounted.current) { setBusy(''); setModelTestRun(null) }
        }
      }
      const copyDiagnostic = async () => {
        if (busyRef.current) return
        busyRef.current = true; setBusy('diagnostics')
        try { const result = await request('/diagnostics'); const report = JSON.stringify(result.report, null, 2); if (!mounted.current) return; setDiagnostic(report); try { await navigator.clipboard.writeText(report); setFlash({ text: '已复制脱敏诊断信息。', error: false }) } catch { setFlash({ text: '自动复制未成功，请从下方手动复制诊断信息。', error: false }) } }
        catch (error) { if (mounted.current) setFlash({ text: error.message, error: true }) }
        finally { busyRef.current = false; if (mounted.current) setBusy('') }
      }
      const accountPanel = () => h(React.Fragment, null,
        h('input', { ref: accountImportInput, type: 'file', hidden: true, accept: '.json,application/json', 'aria-label': '账号备份文件', disabled: !!busy || isLoggingIn(login), onChange: importAccounts }),
        h('div', { className: 'dbd-section-head' },
          h('div', null, h('div', { className: 'dbd-pool-title' }, h('h2', null, '账号池'), state.autoSwitch === true ? h('span', { className: 'dbd-pool-member-count' }, '已入池 ' + (state.accountPoolIds || []).length + ' / ' + state.accounts.length) : null)),
          h('label', { className: 'dbd-account-switch-label' }, '自动切换', h('button', { type: 'button', role: 'switch', className: 'dbd-auto-switch', 'aria-label': '账号自动切换', 'aria-checked': state.autoSwitch === true, 'aria-busy': busy === '/accounts/auto-switch', 'aria-describedby': 'dbd-pool-routing-description dbd-pool-routing-hint', disabled: !!busy || isLoggingIn(login) || !state.accounts.length, onClick: () => { const enabled = state.autoSwitch !== true; return run('/accounts/auto-switch', { enabled }, enabled ? '已开启自动切换。' : '已关闭自动切换。') } }))),
        h('p', { id: 'dbd-pool-routing-description', className: 'dbd-routing-note', 'data-enabled': state.autoSwitch === true }, '仅在尚未开始回复、推理或工具处理时，遇到明确的账号额度不足或账号级限流才从勾选账号中重试；每个账号每轮最多尝试一次。'),
        h('p', { id: 'dbd-pool-routing-hint', className: 'dbd-routing-note' }, !state.accounts.length ? '请先添加账号，再开启自动切换。' : state.autoSwitch !== true ? '关闭时使用手动选择的当前账号；开启后可勾选参与账号，检查和签到仍覆盖全部账号。' : !(state.accountPoolIds || []).includes(state.activeAccountId) ? '当前账号未入池，新请求仅使用勾选账号；已运行请求保持原账号，自动选择不会改变手动当前账号。' : '仅使用勾选账号，池内当前账号优先；至少保留一个成员，新增账号默认不入池。自动选择不会改变手动当前账号。'),
        state.lastAccountSwitch ? h('p', { className: 'dbd-routing-last-switch', title: prettyTime(state.lastAccountSwitch.at) }, '上次自动选择：' + (state.accounts.find(a => a.id === state.lastAccountSwitch.fromId)?.label || '原账号') + ' → ' + (state.accounts.find(a => a.id === state.lastAccountSwitch.toId)?.label || '备用账号') + ' · ' + ({ selection: '当前账号未入池', insufficient: '账号额度不足', rate_limited: '账号级限流' }[state.lastAccountSwitch.reason] || '账号选择')) : null,
        h('div', { className: 'dbd-actions dbd-pool-toolbar' },
          h(Button, { disabled: !!busy || !state.accounts.length, busy: busy === '/accounts/check', onClick: () => run('/accounts/check', {}, '只读检查已完成，请查看各账号状态。') }, '检查全部账号'),
          state.checkinEnabled === true && state.accounts.length > 0 ? h(Button, { disabled: !!busy || isLoggingIn(login), busy: busy === '/checkin/all', 'aria-busy': busy === '/checkin/all', onClick: checkinAll }, busy === '/checkin/all' ? '逐个签到中…' : '一键签到') : null,
          h(Button, { icon: 'refresh', disabled: !!busy || !state.accounts.length || quotaLoading, busy: busy === '/quotas/refresh', onClick: refreshQuota }, '刷新额度'),
          state.checkinEnabled === true ? h('label', { className: 'dbd-account-switch-label' }, '自动签到', h('button', { type: 'button', role: 'switch', className: 'dbd-auto-switch', 'aria-label': '自动签到', 'aria-checked': state.autoCheckin === true, 'aria-busy': busy === '/checkin/settings', 'aria-describedby': 'dbd-auto-checkin-hint', disabled: !!busy || isLoggingIn(login) || !state.accounts.length, onClick: () => { if (busyRef.current || isLoggingIn(loginRef.current) || !state.accounts.length) return null; const enabled = state.autoCheckin !== true; return run('/checkin/settings', { enabled }, enabled ? '已开启自动签到，将自动补签今日未完成的账号。' : '已关闭自动签到。') } })) : null),
        state.checkinEnabled === true ? h('p', { id: 'dbd-auto-checkin-hint', className: 'dbd-routing-note', 'data-enabled': state.autoCheckin === true }, '默认关闭。开启后立即补签今日未完成的账号；插件运行期间按北京时间每日为全部账号签到，已签到账号自动跳过。') : null,
        state.accounts.length ? h('div', { className: 'dbd-account-list' }, state.accounts.map((account) => {
          const active = account.id === state.activeAccountId, health = account.health || { state: 'unknown' }
          const accountQuota = active ? activeQuota : account.quota
          const accountQuotaError = (active ? quotaError : '') || state.errors?.[account.id]
          const checkin = checkinToday(account) ? account.checkin : null
          const signed = checkin && ['success', 'already'].includes(checkin.status)
          const checkinLabel = signed ? '今日已签' : checkin?.status === 'error' ? '签到失败' : checkin?.status === 'unavailable' ? '暂无活动' : '待签到'
          return h('article', { className: 'dbd-account', 'data-account-id': account.id, 'data-active': active, key: account.id },
            h('div', { className: 'dbd-pool-identity' },
              state.autoSwitch === true ? h('input', { type: 'checkbox', className: 'dbd-pool-member', 'aria-label': '将' + account.label + '加入自动切换账号池', 'aria-describedby': 'dbd-pool-routing-description dbd-pool-routing-hint', checked: (state.accountPoolIds || []).includes(account.id), disabled: !!busy || isLoggingIn(login) || ((state.accountPoolIds || []).length === 1 && (state.accountPoolIds || []).includes(account.id)), onChange: event => { const included = event.target.checked; const accountIds = included ? [...new Set([...(state.accountPoolIds || []), account.id])] : (state.accountPoolIds || []).filter(id => id !== account.id); return run('/accounts/auto-switch', { accountIds }, `${account.label} 已${included ? '加入' : '移出'}自动切换账号池。`) } }) : null,
              active ? h('span', { className: 'dbd-pool-current' }, '当前') : null,
              h('span', { className: 'dbd-account-name' }, account.label),
              h(Button, { className: 'dbd-pool-rename', disabled: !!busy, 'aria-label': '修改名称 ' + account.label, onClick: () => { if (!busyRef.current && !modalRef.current) setModal({ type: 'account', account }) } }, '修改名称')),
            h('details', { className: 'dbd-pool-credits', 'aria-label': account.label + '的积分明细', onKeyDown: event => { if (event.key === 'Escape') event.currentTarget.open = false } },
              h('summary', { title: '展开积分明细' }, h('span', null, '积分'), h('strong', null, Number.isFinite(accountQuota?.available) ? formatCredits(accountQuota.available) : active && quotaLoading ? '读取中' : '—'), h('span', { className: 'dbd-pool-plan' }, accountQuota?.planName || '工作模式'), accountQuotaError ? h(Icon, { name: 'info', size: 12, className: 'dbd-quota-error', title: '积分刷新失败 · ' + accountQuotaError }) : null, h(Icon, { name: 'chevron', size: 11 })),
              h('div', { className: 'dbd-pool-credit-breakdown' }, h('h3', null, '工作积分明细'),
                h('div', { className: 'dbd-quota-windows' }, (accountQuota?.windows || []).map((window, index) => h('div', { className: 'dbd-quota-window', key: index }, window.name,
                  h('strong', null, Number.isFinite(window.remaining) ? '剩余 ' + formatCredits(window.remaining) + (Number.isFinite(window.total) ? ' / ' + formatCredits(window.total) : '') + ' ' + (window.unit || '积分') : Number.isFinite(window.used) ? '已用 ' + formatCredits(window.used) + (Number.isFinite(window.total) ? ' / ' + formatCredits(window.total) : '') + ' ' + (window.unit || '积分') : '暂未获取数值'),
                  window.resetAt ? h('span', null, prettyTime(window.resetAt) + ' 重置') : null))),
                accountQuotaError ? h('p', { className: 'dbd-description dbd-quota-error', role: 'status' }, '积分刷新失败 · ' + accountQuotaError) : null,
                h('p', { className: 'dbd-description' }, accountQuota?.updatedAt ? '缓存 · 更新于 ' + prettyTime(accountQuota.updatedAt) : Number.isFinite(accountQuota?.available) ? '缓存 · 未记录更新时间' : '暂未获取额度，请点击「刷新额度」重试。'))),
            h('div', { className: 'dbd-pool-probe' },
              h('span', { className: 'dbd-health', title: health.message || '' }, h('span', { className: 'dbd-dot ' + (health.state === 'available' ? 'dbd-dot-good' : health.state === 'unknown' ? '' : 'dbd-dot-bad') }), healthNames[health.state] || '尚未检查'),
              h('span', null, health.checkedAt ? prettyTime(health.checkedAt) : '未检查'),
              h('span', { className: 'dbd-mono dbd-pool-session' }, account.sessionHint || '登录会话已保存')),
            state.checkinEnabled === true ? h('div', { className: 'dbd-pool-checkin' }, h('span', { className: 'dbd-checkin-pill', 'data-success': !!signed, title: checkin?.message || '点击上方「一键签到」领取积分' }, signed ? h(Icon, { name: 'check', size: 11 }) : null, checkinLabel)) : null,
            state.checkinEnabled === true && checkin?.status === 'error' ? h('p', { className: 'dbd-description dbd-checkin-error', role: 'status', 'aria-label': account.label + '的签到失败原因' }, checkinFailureMessage(checkin.message)) : null,
            h('div', { className: 'dbd-actions dbd-pool-actions' },
              h(Button, { disabled: !!busy || active, 'aria-label': '切换至 ' + account.label, onClick: () => run('/accounts/activate', { id: account.id }, '当前工作账号已切换，后续请求使用新账号。') }, '切换'),
              h(Button, { className: 'dbd-btn-danger', disabled: !!busy, 'aria-label': '移除账号 ' + account.label, onClick: () => { if (window.confirm('移除「' + account.label + '」及其本机登录会话？不会注销你的豆包账号。')) void run('/accounts/remove', { id: account.id }, '本机账号与登录会话已移除。') } }, '移除')))
        })) : h(Empty, { icon: 'accounts', title: '添加你的第一个豆包账号', text: '使用独立的 Chrome 或 Edge 窗口登录，连接后即可同步工作模型目录并查看额度。' }),
        h('div', { className: 'dbd-account-tools' },
          h('div', { className: 'dbd-actions' },
            h(Button, { variant: 'primary', icon: 'plus', disabled: !!busy || isLoggingIn(login), busy: busy === '/login/start', onClick: startLogin }, '添加账号'),
            h(Button, { disabled: !!busy || isLoggingIn(login), busy: busy === '/accounts/import-file', 'aria-busy': busy === '/accounts/import-file', onClick: () => { if (!busyRef.current && !modalRef.current && !isLoggingIn(login)) accountImportInput.current?.click() } }, '导入'),
            h(Button, { disabled: !!busy || !state.accounts.length, busy: busy === '/accounts/export' && !exportingAccountId, onClick: () => exportAccounts() }, '导出全部')),
          h('span', { className: 'dbd-account-tools-note' }, h(Icon, { name: 'shield', size: 12 }), '会话仅保存在本机')),
        isLoggingIn(login) || login.state === 'error' || login.state === 'cancelled' ? h('div', { className: `dbd-notice dbd-login-status ${login.state === 'error' ? 'dbd-notice-warning' : ''}`, role: 'status' }, h(Icon, { name: isLoggingIn(login) ? 'refresh' : 'info', size: 17, className: isLoggingIn(login) ? 'dbd-spinning' : '' }), h('div', { className: 'dbd-login-hint' }, h('strong', null, isLoggingIn(login) ? '在浏览器中完成豆包登录' : login.state === 'cancelled' ? '登录已取消' : '登录未完成'), h('p', null, login.message || '请在独立窗口扫码或使用手机号登录。'), isLoggingIn(login) ? h('p', null, '登录后切到「工作」模式；如提示缺少工作请求信息，请在该窗口手动发送一条消息。') : null), isLoggingIn(login) ? h(Button, { disabled: !!busy, onClick: () => run('/login/cancel', {}, '登录已取消。') }, '取消登录') : h(Button, { disabled: !!busy, onClick: startLogin }, '重新登录')) : null,
        h('div', { className: 'dbd-footnote' }, h(Icon, { name: 'info', size: 13 }), h('span', null, '自动登录检查按账号每 24 小时最多一次，也可随时手动检查。点击积分可查看套餐明细。检查账号和刷新额度不会发送模型对话；模型测试会发送实际请求，可能消耗工作额度。账号备份含明文登录凭据，请妥善保管。')))
      const modelsPanel = () => {
        const filtered = models.filter((model) => `${model.name} ${model.id} ${model.modelItemKey}`.toLowerCase().includes(search.toLowerCase()) && (modelFilter === 'all' || model.enabled))
        const enabledModels = models.filter((model) => model.enabled)
        const hasAccount = state.accounts.some((account) => account.id === state.activeAccountId)
        return h(React.Fragment, null,
          h('div', { className: 'dbd-section-head' }, h('div', null, h('h2', null, '工作模型'), h('p', { className: 'dbd-description' }, `已勾选 ${enabledModels.length} / ${models.length} 个 · 保存后更新 Harness 模型列表`)), h('div', { className: 'dbd-actions' }, h(Button, { icon: 'check', disabled: !!busy || dirty || !enabledModels.length || !hasAccount, busy: !!modelTestRun?.batch, title: dirty ? '请先保存模型配置再测试' : !hasAccount ? '请先登录并选择账号' : !enabledModels.length ? '请先启用并保存需要测试的模型' : '依次测试所有已启用模型，可能消耗工作额度', onClick: () => testModels(enabledModels, true) }, modelTestRun?.batch ? `测试中 ${modelTestRun.completed}/${modelTestRun.total}` : '测试启用模型'), h(Button, { icon: 'refresh', disabled: !!busy || !state.accounts.length, busy: busy === '/models/discover', onClick: discover }, '同步在线目录'),)),
          h('div', { className: 'dbd-toolbar' }, h('div', { className: 'dbd-search' }, h(Icon, { name: 'search', size: 15 }), h('input', { type: 'search', 'aria-label': '搜索模型名称', placeholder: '搜索模型名称…', value: search, onChange: (e) => setSearch(e.target.value) })), h('label', { className: 'dbd-filter-switch-label' }, '仅显示已启用', h('button', { type: 'button', role: 'switch', className: 'dbd-filter-switch', 'aria-label': '仅显示已启用模型', 'aria-checked': modelFilter === 'enabled', onClick: () => setModelFilter(modelFilter === 'enabled' ? 'all' : 'enabled') }))),
          h('p', { className: 'dbd-description' }, '豆包目录目前未返回真实上下文长度或最大输出限制；卡片中的上下文与输出数值是本插件的请求预算。'),
          models.length ? filtered.length ? h('div', { className: 'dbd-model-list' }, filtered.map((model) => {
            const levels = model.reasoningLevels || []
            const savedModel = state.models.find((saved) => saved.id === model.id)
            const changed = JSON.stringify(model) !== JSON.stringify(savedModel)
            const testResult = modelTestResults[model.id]
            const contexts = [...new Set([81920, 102400, 128000, 256000, 512000, MAX_CONTEXT_WINDOW, Number(model.contextWindow)])].filter((value) => Number.isInteger(value) && value >= MIN_CONTEXT_WINDOW && value <= MAX_CONTEXT_WINDOW).sort((a, b) => a - b)
            return h('article', { className: 'dbd-model', 'data-enabled': model.enabled, key: model.id },
              h('div', { className: 'dbd-model-heading' },
                h('div', { className: 'dbd-model-name' },
                  h('input', { type: 'checkbox', id: `dbd-model-check-${model.id}`, className: 'dbd-model-check', 'aria-label': `启用 ${model.name}`, checked: model.enabled, disabled: !!busy, onChange: (e) => editModel(model.id, 'enabled', e.target.checked) }),
                  h('label', { className: 'dbd-model-title', htmlFor: `dbd-model-check-${model.id}` }, h('strong', null, model.name)),
                  modelBadges(model).map((tag) => h('span', { className: 'dbd-badge dbd-model-badge', 'data-promo': tag.promo, key: tag.text }, tag.text))),
                h('div', { className: 'dbd-model-controls' },
                  h('label', { className: 'dbd-model-flag', 'data-checked': !!model.images, title: !model.enabled ? '请先启用该模型再开启图片输入' : '勾选允许该模型接收图片输入' }, h('input', { type: 'checkbox', checked: !!model.images, disabled: !!busy || !model.enabled, 'aria-label': `图片输入 — ${model.name}`, onChange: (e) => editModel(model.id, 'images', e.target.checked) }), '图片'),
                  h('label', { className: 'dbd-model-flag', 'data-checked': model.reasoning && model.thinking !== 'disabled', title: model.reasoning ? '勾选请求开启思考，取消请求关闭思考；实际效果由模型决定' : '当前目录未标记该模型支持思考' }, h('input', { type: 'checkbox', checked: model.reasoning && model.thinking !== 'disabled', disabled: !!busy || !model.enabled || !model.reasoning, 'aria-label': `开启思考 — ${model.name}`, onChange: (e) => editModel(model.id, 'thinking', e.target.checked ? 'enabled' : 'disabled') }), '开启思考'))),
              h('div', { className: 'dbd-model-meta' },
                h('span', null, `上下文预算 ${formatModelTokens(model.contextWindow)}`),
                h('span', null, `默认输出 ${formatModelTokens(model.maxTokens)}`),
                model.reasoning && levels.length ? h('label', { className: 'dbd-model-option' }, h('span', null, '默认推理强度'), h('select', { className: 'dbd-model-select', 'aria-label': `默认推理强度 — ${model.name}`, value: model.defaultReasoningEffort || '', disabled: !!busy || !model.enabled || model.thinking === 'disabled', onChange: (e) => editModel(model.id, 'defaultReasoningEffort', e.target.value || undefined) }, h('option', { value: '' }, `默认（${levels.at(-1).name}）`), levels.map((level) => h('option', { key: level.id, value: level.id }, level.name)))) : null),
              h('div', { className: 'dbd-model-tools' },
                h('label', { className: 'dbd-model-option' }, h('span', null, '上下文长度'), h('select', { className: 'dbd-model-select', 'aria-label': `上下文长度 — ${model.name}`, value: model.contextWindow, disabled: !!busy, onChange: (e) => editModel(model.id, 'contextWindow', Number(e.target.value)) }, contexts.map((value) => h('option', { key: value, value }, value === 128000 ? `默认（${formatModelTokens(value)}）` : formatModelTokens(value))))),
                h(Button, { className: 'dbd-model-test-button', 'aria-label': `测试模型 — ${model.name}`, 'aria-busy': testResult?.state === 'testing', disabled: !!busy || changed || !hasAccount, busy: testResult?.state === 'testing', title: changed ? '请先保存该模型配置再测试' : !hasAccount ? '请先登录并选择账号' : `测试「${model.name}」，可能消耗工作额度`, onClick: () => testModels([model]) }, testResult?.state === 'testing' ? '测试中…' : '测试模型')),
              testResult ? h('p', { className: 'dbd-model-test-result', role: 'status', 'aria-label': `测试结果 — ${model.name}`, 'data-state': testResult.state }, testResult.state === 'waiting' ? '等待测试…' : testResult.state === 'testing' ? '正在测试…' : testResult.state === 'success' ? `测试通过${Number.isFinite(testResult.latencyMs) ? ` · ${testResult.latencyMs} ms` : ''}` : `测试失败：${testResult.error}`) : null)
          })) : h(Empty, { icon: 'search', title: '没有符合条件的模型', text: '换个关键词，或清除筛选。', action: h(Button, { onClick: () => { setSearch(''); setModelFilter('all') } }, '清除筛选') }) : h(Empty, { icon: 'models', title: '同步你的工作模型目录', text: '登录豆包后读取工作模式的模型菜单。查看当前账号可见的模型，并勾选需要在 Harness 中使用的模型。', action: h(Button, { icon: 'refresh', variant: 'primary', disabled: !!busy || !state.accounts.length, onClick: discover }, '同步在线目录') }),
          h('p', { className: 'dbd-footnote' }, '模型列表来自豆包「工作」菜单，目录可见不代表一定有调用权限。上下文与输出数值为配置值，实际限制以豆包服务为准。修改后请先保存再测试；测试会发送实际请求，可能消耗工作额度。'),
          h('div', { className: 'dbd-savebar' }, h('span', { className: 'dbd-savebar-text', role: 'status', 'aria-label': '模型保存状态', 'aria-live': 'polite', 'aria-atomic': true, 'data-dirty': dirty, 'data-state': modelSaveStatus?.state || 'idle' }, modelSaveStatus ? h(Icon, { name: modelSaveStatus.state === 'success' ? 'check' : modelSaveStatus.state === 'saving' ? 'refresh' : 'info', size: 14, className: modelSaveStatus.state === 'saving' ? 'dbd-spinning' : '' }) : null, h('span', null, modelSaveStatus?.text || (dirty ? '● 有尚未保存的修改' : ''))), h('div', { className: 'dbd-actions' }, h(Button, { disabled: !!busy || !dirty, onClick: () => { setModels(state.models.map((model) => ({ ...model }))); setModelSaveStatus(null); setFlash({ text: '未保存的模型修改已放弃。', error: false }) } }, '放弃修改'), h(Button, { variant: 'primary', icon: 'check', className: !dirty && ['success', 'warning'].includes(modelSaveStatus?.state) ? 'dbd-btn-saved' : '', disabled: !!busy || !dirty, busy: busy === '/models/save', 'aria-busy': busy === '/models/save', onClick: saveModels }, busy === '/models/save' ? '保存中…' : !dirty && ['success', 'warning'].includes(modelSaveStatus?.state) ? '已保存' : '保存模型配置'))))
      }
      const activitiesPanel = () => {
        const outcomeNames = { success: '已完成', error: '失败', partial: '部分完成', info: '已记录', already: '当日已签', unavailable: '无可领取活动' }
        const categoryOf = (record) => record.category || ({ models: 'model', checkin: 'checkin', account: 'account', quota: 'quota', connection: 'connection' }[String(record.action || '').split('.')[0]] || 'account')
        const activities = (Array.isArray(state.activities) ? state.activities : []).filter((record) => record && typeof record === 'object').map((record) => ({ ...record, items: Array.isArray(record.items) ? record.items.filter((item) => item && typeof item === 'object') : [] }))
        const outcomeOf = (record) => {
          const outcome = ['success', 'error', 'partial', 'info'].includes(record.outcome) ? record.outcome : record.status === 'error' ? 'error' : 'success'
          if (['error', 'partial'].includes(outcome)) return outcome
          if (record.status === 'error') return 'error'
          const failed = (record.items || []).filter((item) => item.outcome === 'error').length
          return failed ? failed === record.items.length ? 'error' : 'partial' : outcome
        }
        const records = activities.filter((record) => !activityOnlyErrors || ['error', 'partial'].includes(outcomeOf(record))).map((record) => ({ record, items: record.items }))
        const validDate = (value) => { if (!['string', 'number'].includes(typeof value) || value === '') return null; const date = new Date(value); return Number.isFinite(date.getTime()) ? date : null }
        const dayKey = (value) => { const date = validDate(value); return date ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) : 'unknown' }
        const formatTime = (value, full = false) => { const date = validDate(value); return !date ? '未记录' : full ? date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) + ' · 北京时间' : date.toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit' }) }
        const today = dayKey(Date.now()), yesterday = dayKey(Date.now() - 86400000)
        const groups = []
        for (const entry of records) {
          const key = dayKey(entry.record.time)
          let group = groups.find((item) => item.key === key)
          if (!group) { group = { key, label: key === today ? '今天' : key === yesterday ? '昨天' : key === 'unknown' ? '时间未记录' : key, entries: [] }; groups.push(group) }
          group.entries.push(entry)
        }
        const errorCount = activities.filter((record) => ['error', 'partial'].includes(outcomeOf(record))).length
        const openModelSettings = () => { setTab('models'); setFlash(null) }
        const copyRecord = async (record) => {
          const pick = (value, keys) => Object.fromEntries(keys.filter((key) => value[key] !== undefined).map((key) => [key, value[key]]))
          const content = pick(record, ['id', 'time', 'action', 'status', 'category', 'title', 'detail', 'outcome', 'source', 'accountId', 'accountLabel', 'modelName', 'durationMs', 'reward', 'repeatCount', 'errorCode', 'suggestion', 'fromId', 'toId', 'fromLabel', 'toLabel', 'switchReason', 'requestResult'])
          if (record.items.length) content.items = record.items.map((item) => pick(item, ['id', 'accountId', 'accountLabel', 'outcome', 'detail', 'reward', 'errorCode', 'suggestion']))
          const text = JSON.stringify(content, null, 2)
          try { if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) throw new Error('clipboard unavailable'); await navigator.clipboard.writeText(text); if (mounted.current) setActivityCopy({ id: record.id, ok: true, text: '' }) }
          catch { if (mounted.current) setActivityCopy({ id: record.id, ok: false, text }) }
        }
        const detailLine = (label, value) => value ? h('div', { className: 'dbd-activity-detail-line', key: label }, h('span', null, label), h('span', null, value)) : null
        const renderEvent = ({ record, items }) => {
          const outcome = outcomeOf(record), category = categoryOf(record), isBatch = record.items.length > 0, isCheckinBatch = isBatch && category === 'checkin'
          const hasSwitch = record.action === 'account.autoswitch' && (record.fromLabel || record.toLabel)
          const isIssue = ['error', 'partial'].includes(outcome)
          const isCompact = !isIssue && ['success', 'info', 'already', 'unavailable'].includes(outcome) && !(record.items || []).some((item) => item.outcome === 'error')
          const time = h('time', { className: 'dbd-activity-time', dateTime: validDate(record.time)?.toISOString(), title: formatTime(record.time, true) }, formatTime(record.time))
          const icon = isIssue ? 'info' : hasSwitch ? 'refresh' : 'check'
          if (isCompact) {
            const context = []
            let status = record.action === 'checkin.unavailable' ? '无可领取活动' : outcomeNames[outcome] || '已记录'
            if (isBatch) {
              context.push(items.length === 1 ? items[0].accountLabel || record.accountLabel || '1 个账号' : record.items.length + ' 个账号')
              if (isCheckinBatch) {
                if (items.every((item) => item.outcome === 'already')) status = '当日已签'
                else if (items.every((item) => item.outcome === 'unavailable')) status = '无可领取活动'
                const claimed = items.filter((item) => item.outcome === 'success')
                const known = claimed.filter((item) => Number.isFinite(item.reward))
                if (known.length) {
                  const reward = known.reduce((sum, item) => sum + item.reward, 0)
                  if (reward > 0) context.push((known.length === claimed.length ? '+' : '已确认 +') + reward + ' 积分')
                }
                if (claimed.length && items.some((item) => item.outcome === 'already')) context.push(items.filter((item) => item.outcome === 'already').length + ' 个当日已签')
                if (items.some((item) => item.outcome === 'unavailable') && !items.every((item) => item.outcome === 'unavailable')) context.push(items.filter((item) => item.outcome === 'unavailable').length + ' 个无活动')
              }
            } else {
              if (record.accountLabel) context.push(record.accountLabel)
              if (record.modelName) context.push(record.modelName)
              if (outcome === 'success' && Number.isFinite(record.reward) && record.reward > 0) context.push('+' + record.reward + ' 积分')
            }
            return h('article', { className: 'dbd-activity-event', key: record.id, 'data-activity-id': record.id, 'data-compact': true, 'aria-label': (record.title || actionNames[record.action] || record.action) + '，' + status },
              h('span', { className: 'dbd-activity-icon', 'data-outcome': outcome, role: 'img', 'aria-label': status }, h(Icon, { name: icon, size: 14 })),
              h('div', { className: 'dbd-activity-event-head' }, h('div', { className: 'dbd-activity-compact-title' }, h('strong', { className: 'dbd-activity-event-title' }, record.title || actionNames[record.action] || record.action), status !== '已完成' ? h('span', { className: 'dbd-activity-status' }, status) : null), context.length ? h('span', { className: 'dbd-activity-compact-context' }, context.join(' · ')) : null, time))
          }
          const failures = (record.items || []).filter((item) => item.outcome === 'error')
          const focusedFailure = items.find((item) => item.outcome === 'error') || failures[0] || record
          const errorCode = focusedFailure.errorCode || record.errorCode
          const actor = focusedFailure.accountLabel || record.accountLabel
          const reason = errorCode === 'SESSION_EXPIRED' ? (category === 'checkin' ? '登录已过期，签到未完成。' : '登录已过期，操作未完成。') : errorCode === 'NETWORK_TIMEOUT' ? (category === 'quota' ? '网络连接超时，额度未更新。' : '网络连接超时，操作未完成。') : focusedFailure.detail || record.detail || '操作未完成，请展开详情检查。'
          const failureReason = (isBatch ? '批次异常 · ' : '') + (actor ? actor + '：' : '') + reason
          const suggestion = errorCode === 'SESSION_EXPIRED' ? (category === 'checkin' ? '重新登录后，再检查签到状态。' : '重新登录后，再执行此操作。') : errorCode === 'NETWORK_TIMEOUT' ? (category === 'quota' ? '检查网络后，可在账号页重新刷新额度。' : '检查网络后，再执行此操作。') : focusedFailure.suggestion || record.suggestion
          const title = isCheckinBatch ? (record.source === 'auto' ? '自动签到' : '一键签到') : isIssue ? actionNames[record.action] || record.title || record.action : record.title || actionNames[record.action] || record.action
          const count = (value) => (record.items || []).filter((item) => item.outcome === value).length
          const batchSummary = isBatch ? ['共 ' + record.items.length + ' 个账号', count('success') ? (isCheckinBatch ? '新增领取 ' : '成功 ') + count('success') : '', count('already') ? '当日已签 ' + count('already') : '', count('unavailable') ? '无活动 ' + count('unavailable') : '', count('error') ? '失败 ' + count('error') : ''].filter(Boolean).join(' · ') : ''
          const target = record.followup || (isIssue ? category === 'model' ? 'model' : 'account' : null)
          const actionLabel = '检查模型配置'
          return h('article', { className: 'dbd-activity-event', key: record.id, 'data-activity-id': record.id, 'data-compact': false, 'aria-label': title },
            h('span', { className: 'dbd-activity-icon', 'data-outcome': outcome }, h(Icon, { name: icon, size: 14 })),
            h('div', { className: 'dbd-activity-body' },
              h('div', { className: 'dbd-activity-event-head' }, h('strong', { className: 'dbd-activity-event-title' }, title), h('span', { className: 'dbd-activity-status', 'data-outcome': outcome }, outcomeNames[outcome] || '已记录')),
              h('p', { className: 'dbd-activity-description', 'data-issue': isIssue }, isIssue ? failureReason : (record.fromLabel || '原账号') + ' → ' + (record.toLabel || '备用账号') + ' · ' + (record.switchReason || '自动选择账号')),
              h('div', { className: 'dbd-activity-meta' },
                batchSummary ? h('span', null, batchSummary) : null,
                record.modelName ? h('span', null, record.modelName) : null,
                record.source ? h('span', null, record.source === 'auto' ? '自动触发' : '手动操作') : null,
                record.repeatCount > 1 ? h('span', null, '已连续发生 ' + record.repeatCount + ' 次') : null),
              isIssue && suggestion ? h('p', { className: 'dbd-activity-next-hint' }, suggestion) : null,
              h('div', { className: 'dbd-activity-side' }, time, isIssue ? h(Button, { icon: 'shield', onClick: () => setModal({ type: 'solve', record, errorCode }) }, '解决') : null, target === 'model' ? h(Button, { onClick: openModelSettings }, actionLabel) : null),
              h('details', { className: 'dbd-activity-details' },
                h('summary', null, h(Icon, { name: 'chevron', size: 12 }), isBatch ? '查看 ' + record.items.length + ' 个账号明细' : hasSwitch ? '查看切换经过' : '技术详情'),
                h('div', { className: 'dbd-activity-detail-panel' },
                  isBatch ? items.map((item) => h('div', { className: 'dbd-activity-child', key: item.id || item.accountId || item.accountLabel, 'data-outcome': item.outcome },
                    h('div', { className: 'dbd-activity-child-head' }, h('span', { className: 'dbd-activity-child-name' }, item.accountLabel || '未记录账号'), h('span', { className: 'dbd-activity-status', 'data-outcome': item.outcome === 'already' || item.outcome === 'unavailable' ? 'info' : item.outcome }, outcomeNames[item.outcome] || '已记录')),
                    item.outcome === 'error' ? h(React.Fragment, null, h('p', null, item.detail), item.errorCode ? h('p', { className: 'dbd-activity-suggestion' }, '错误代码：' + item.errorCode) : null, item.suggestion ? h('p', { className: 'dbd-activity-suggestion' }, item.suggestion) : null) : isCheckinBatch && item.outcome === 'success' && Number.isFinite(item.reward) && item.reward > 0 ? h('p', null, '+' + item.reward + ' 积分') : null)) : null,
                  hasSwitch ? h(React.Fragment, null, detailLine('本次请求', (record.fromLabel || '原账号') + ' → ' + (record.toLabel || '备用账号')), detailLine('切换原因', record.switchReason || '未记录'), detailLine('后续结果', record.requestResult || '未记录后续结果'), h('p', { className: 'dbd-activity-history-note' }, '自动选择只影响本次请求，不改变手动选择的当前账号。')) : null,
                  !isBatch && !hasSwitch ? h(React.Fragment, null, detailLine('关联账号', record.accountLabel || '未记录账号'), detailLine('关联模型', record.modelName), detailLine('完整记录', record.detail), detailLine('错误代码', record.errorCode), detailLine('发生次数', record.repeatCount > 1 ? record.repeatCount + ' 次（同类记录已合并）' : null)) : null,
                  detailLine('记录时间', formatTime(record.time, true)),
                  h('div', { className: 'dbd-activity-detail-actions' }, h(Button, { icon: 'copy', onClick: () => copyRecord(record), 'aria-label': '复制活动详情：' + (record.title || actionNames[record.action] || record.action) }, '复制详情'), activityCopy?.id === record.id ? h('span', { className: 'dbd-activity-copy-status', role: 'status' }, activityCopy.ok ? '活动详情已复制' : '请选择下方内容手动复制') : null),
                  activityCopy?.id === record.id && !activityCopy.ok ? h('textarea', { className: 'dbd-activity-copy', readOnly: true, 'aria-label': '可手动复制的活动详情', value: activityCopy.text }) : null))))
        }
        return h(React.Fragment, null,
          h('div', { className: 'dbd-section-head' }, h('div', null,
            h('div', { className: 'dbd-activity-heading' }, h('h2', null, '活动记录'), errorCount ? h('span', { className: 'dbd-activity-alert' }, h(Icon, { name: 'info', size: 12 }), errorCount + ' 条异常') : null),
            h('p', { className: 'dbd-description' }, '查看账号、签到和模型操作的具体结果。仅本机记录，不含登录凭据或对话内容。')),
            h('div', { className: 'dbd-actions' }, h('label', { className: 'dbd-filter-switch-label' }, '仅看异常', h('button', { type: 'button', role: 'switch', className: 'dbd-filter-switch', 'aria-label': '仅看异常', 'aria-checked': activityOnlyErrors, onClick: () => setActivityOnlyErrors((value) => !value) })), h(Button, { icon: 'refresh', disabled: !!busy, onClick: async () => { if (busyRef.current) return; busyRef.current = true; setBusy('refresh'); setFlash(null); try { const next = await request('/state'); if (mounted.current) { applyState(next); setFlash({ text: '活动记录已刷新。', error: false }) } } catch (e) { if (mounted.current) setFlash({ text: e.message, error: true }) } finally { busyRef.current = false; if (mounted.current) setBusy('') } } }, '刷新'), h(Button, { disabled: !!busy || !activities.length, onClick: () => { if (window.confirm('清空本机全部活动记录？此操作无法撤销。')) { setActivityCopy(null); void run('/activities/clear', {}, '活动记录已清空。') } } }, '清空记录'))),
          records.length ? groups.map((group) => h('section', { className: 'dbd-activity-day', key: group.key, 'aria-label': group.label + '的活动记录' }, h('h3', { className: 'dbd-activity-day-title' }, group.label, h('span', null, group.entries.length + ' 条')), h('div', { className: 'dbd-activity-list' }, group.entries.map(renderEvent)))) : h(Empty, { icon: 'activity', title: activityOnlyErrors ? '暂无异常记录' : '这里会记录你的操作', text: activityOnlyErrors ? '当前没有失败或部分完成的操作。' : '账号登录、签到和模型配置完成后会显示在这里。' }))
      }
      const diagnosticsPanel = () => h(React.Fragment, null,
        h('div', { className: 'dbd-section-head' }, h('div', null, h('h2', null, '状态与诊断'), h('p', { className: 'dbd-description' }, '查看本机配置和已记录状态，复制不含登录凭据的诊断信息。')), h(Button, { icon: 'copy', disabled: !!busy, busy: busy === 'diagnostics', onClick: copyDiagnostic }, '复制脱敏诊断')),
        h('div', { className: 'dbd-diagnostic-grid' }, h('div', { className: 'dbd-diagnostic-card' }, h('h3', null, '凭证来源'), h('strong', null, state.accounts.length ? '已保存豆包登录会话' : '尚未添加账号'), h('p', null, `${state.accounts.length} 个本机账号 · 常规状态查询不返回登录凭据`)), h('div', { className: 'dbd-diagnostic-card' }, h('h3', null, '模型路由'), h('strong', { className: 'dbd-mono' }, 'doubao'), h('p', null, `${state.models.filter((m) => m.enabled).length} 个已启用工作模型 · Harness 工具桥接`)), h('div', { className: 'dbd-diagnostic-card' }, h('h3', null, '本机配置目录'), h('strong', { className: 'dbd-mono', style: { fontSize: 11 } }, state.configDir || '由宿主环境决定'), h('p', null, '登录会话存于本机文件，请妥善保护。')), h('div', { className: 'dbd-diagnostic-card' }, h('h3', null, '插件版本'), h('strong', { className: 'dbd-mono' }, state.version), h('p', null, '第三方插件 · 通过豆包登录会话接入工作模式'))),
        h('div', { className: 'dbd-notice', style: { marginTop: 19 } }, h(Icon, { name: 'info', size: 16 }), h('div', null, h('strong', null, '遇到登录失效或验证提示？'), h('p', null, '在「账号」页重新登录，并在独立浏览器窗口中完成验证。模型目录和额度以豆包服务返回为准；服务更新后可能需要更新插件。'))), diagnostic ? h('pre', { tabIndex: 0, 'aria-label': '脱敏诊断信息' }, diagnostic) : null)
      return h('main', { className: 'dbd' },
        h('header', { className: 'dbd-top' }, h('div', { className: 'dbd-brand' }, h('div', { className: 'dbd-logo' }, h(BrandIcon, { size: 42 })), h('div', null, h('h1', null, '豆包工作'), h('p', { className: 'dbd-subtitle' }, '豆包工作模型 · 账号与积分管理'))), h('div', { className: 'dbd-top-right' }, h('a', { className: 'dbd-link-button', href: 'https://github.com/fa7679/dsh-dpoubaogongzuo/stargazers', target: '_blank', rel: 'noreferrer' }, '点个 Star', h('span', { className: 'dbd-star', 'aria-hidden': 'true' }, '★')), h('span', { className: 'dbd-version' }, `v${state?.version || '0.4.0'}`))),
        h('div', { className: 'dbd-tabs', role: 'tablist', 'aria-label': '豆包工作设置' }, [['accounts', 'accounts', '账号'], ['models', 'models', '模型'], ['activities', 'activity', '活动记录'], ['diagnostics', 'diagnostics', '诊断']].map(([id, icon, label], index, list) => h('button', { type: 'button', role: 'tab', id: `dbd-tab-${id}`, 'aria-selected': tab === id, 'aria-controls': `dbd-panel-${id}`, tabIndex: tab === id ? 0 : -1, className: 'dbd-tab', key: id, onClick: () => setTab(id), onKeyDown: (event) => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length; setTab(list[next][0]); event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next]?.focus() } }, h(Icon, { name: icon, size: 15 }), label, state && (id === 'accounts' || id === 'models') ? h('span', { className: 'dbd-tab-count' }, id === 'accounts' ? state.accounts.length : state.models.filter((m) => m.enabled).length) : null))),
        state?.preview ? h('div', { className: 'dbd-notice dbd-notice-warning dbd-preview-notice' }, h(Icon, { name: 'info', size: 15 }), h('div', null, h('strong', null, '独立预览模式'), h('p', null, '此页面用于本地开发预览，不代表已在 Harness 中启用插件。'))) : null,
        flash ? h('div', { className: `dbd-flash ${flash.error ? 'dbd-flash-error' : ''}`, role: flash.error ? 'alert' : 'status' }, h(Icon, { name: flash.error ? 'info' : 'check', size: 15 }), h('span', null, flash.text), h('button', { className: 'dbd-icon-btn', type: 'button', 'aria-label': '关闭提示', onClick: () => setFlash(null) }, h(Icon, { name: 'close', size: 13 }))) : null,
        loadError ? h(Empty, { icon: 'diagnostics', title: '暂时无法读取插件状态', text: loadError, action: h(Button, { icon: 'refresh', onClick: () => initialLoad() }, '重新连接') }) : !state ? h('div', { role: 'status', 'aria-label': '正在加载插件设置' }, h('div', { className: 'dbd-skeleton' }), h('div', { className: 'dbd-skeleton' })) : h('section', { role: 'tabpanel', id: `dbd-panel-${tab}`, 'aria-labelledby': `dbd-tab-${tab}` }, tab === 'accounts' ? accountPanel() : tab === 'models' ? modelsPanel() : tab === 'activities' ? activitiesPanel() : diagnosticsPanel()),
        modal?.type === 'account' ? h(AccountForm, { account: modal.account, onSave: saveAccount, onClose: closeModal, busy: !!busy }) : modal?.type === 'solve' ? h(SolveModal, { record: modal.record, errorCode: modal.errorCode, onGoAccounts: () => { setModal(null); setTab('accounts'); setFlash(null) }, onGoModels: () => { setModal(null); setTab('models'); setFlash(null) }, onClose: closeModal }) : null)
    }
    function apply(ctx) {
      ctx.effect(() => { const id = 'dsh-dpoubaogongzuo-styles'; let tag = document.getElementById(id); if (!tag) { tag = document.createElement('style'); tag.id = id; document.head.appendChild(tag) }; tag.textContent = CSS; return () => tag.remove() }, 'doubao: settings stylesheet')
      ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'dsh-dpoubaogongzuo', order: 37, label: () => '豆包' }, SettingsPage))
      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({ name: 'settings.section.icon', id: 'dsh-dpoubaogongzuo' }, () => h(BrandIcon, { size: 18 })))
      const openSettings = () => {
        try {
          const slots = typeof ctx.get === 'function' ? ctx.get('slots') : undefined
          const seat = slots?.entries?.('sidebar.settings')?.[0]?.store
          const openSection = seat?.create?.()?.actions?.openSection
          if (typeof openSection === 'function') { openSection('dsh-dpoubaogongzuo'); return }
        } catch { /* The host settings shell may not be mounted yet. */ }
        try {
          const panelSelector = '[data-shortcut-modal="settings"]'
          const panel = document.querySelector(panelSelector)
          if (!panel) {
            const trigger = Array.from(document.querySelectorAll('button[aria-haspopup="dialog"][aria-expanded]')).find((button) => button.getAttribute('aria-expanded') !== 'true')
            trigger?.click()
          }
          window.setTimeout(() => {
            const scope = document.querySelector(panelSelector) || document
            Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.trim() === '豆包')?.click()
          }, 0)
        } catch { /* Leave the composer usable when settings navigation is unavailable. */ }
      }
      ctx.slots.inject('conversation.input.right', () => ctx.slots.register({ name: 'conversation.input.right', id: 'dsh-dpoubaogongzuo-credits', order: 6, inject: () => ({ openSettings }) }, ComposerAccountChip))
    }
    return { name: 'dsh-dpoubaogongzuo-client', inject: ['slots'], apply, __test: { SettingsPage, AccountForm, ComposerAccountChip, CSS, request, validateModels, parseQuery, modelBadges, modelCreditCost, isLoggingIn, prettyTime, readAccountBackup, downloadAccountBackup, accountImportFeedback, ACCOUNT_BACKUP_MAX_BYTES, ROUTE } }
  },
})
