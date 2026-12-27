import { styleReset } from 'kit95';
import { createGlobalStyle } from 'styled-components';

import { getReadableSelectedColors, getReadableSidebarColors } from './themes';

export const PlaygroundGlobalStyles = createGlobalStyle`
  ${styleReset}

  :root {
    --r95-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --r95-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
    --r95-dur-fast: 150ms;
    --r95-dur-modal: 200ms;
    --r95-dur-drawer: 320ms;
    --r95-taskbar-h: 46px;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  fieldset {
    min-width: 0;
    max-width: 100%;
  }

  .pg-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .pg-sidebar-tree,
  .pg-drawer-nav-tree {
    background: ${({ theme }) => getReadableSidebarColors(theme).bg} !important;
    color: ${({ theme }) => getReadableSidebarColors(theme).fg} !important;
  }

  .pg-sidebar-tree *,
  .pg-drawer-nav-tree * {
    color: inherit;
  }

  .pg-desktop button[aria-current='page']:not(.pg-stage *),
  .pg-desktop button[aria-checked='true']:not(.pg-stage *),
  .pg-desktop button[aria-selected='true']:not(.pg-stage *),
  .pg-desktop button[aria-pressed='true']:not(.pg-stage *),
  .pg-desktop button[aria-expanded='true']:not(.pg-stage *):not(.pg-presence-disclosure),
  .pg-catalog button:focus-visible,
  .pg-taskbar-active {
    background: ${({ theme }) => getReadableSelectedColors(theme).bg} !important;
    background-image: none !important;
    color: ${({ theme }) => getReadableSelectedColors(theme).fg} !important;
  }

  html,
  body,
  #root {
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
  }

  body {
    font-family: 'ms_sans_serif', 'Segoe UI', Tahoma, sans-serif;
    font-size: 14px;
    background: ${({ theme }) => theme.desktopBackground};
    color: ${({ theme }) => theme.materialText};
  }

  [data-reduced-motion='true'] {
    --r95-dur-fast: 60ms;
    --r95-dur-modal: 70ms;
    --r95-dur-drawer: 80ms;
  }

  @media (prefers-reduced-motion: reduce) {
    :root {
      --r95-dur-fast: 60ms;
      --r95-dur-modal: 70ms;
      --r95-dur-drawer: 80ms;
    }
  }

  .pg-tabular {
    font-variant-numeric: tabular-nums;
  }

  .pg-desktop {
    height: 100%;
    width: 100%;
    padding: 10px 10px calc(var(--r95-taskbar-h) + 10px) 10px;
    display: flex;
    justify-content: center;
    align-items: stretch;
    background: ${({ theme }) => theme.desktopBackground};
  }

  .pg-app-window {
    width: 100%;
    max-width: 1360px;
    height: 100%;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
  }

  .pg-window-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }

  .pg-window-title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-window-actions {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }

  .pg-menubar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 2px 6px;
    border-bottom: 1px solid ${({ theme }) => theme.borderDark};
    flex-shrink: 0;
  }

  .pg-menubar-items {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-wrap: wrap;
  }

  .pg-toolbar-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px;
    border-bottom: 1px solid ${({ theme }) => theme.borderDark};
    flex-shrink: 0;
    flex-wrap: wrap;
  }

  .pg-toolbar-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .pg-kbd {
    display: inline-block;
    padding: 1px 4px;
    margin-left: 4px;
    font-size: 11px;
    line-height: 1.2;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    border: 1px solid ${({ theme }) => theme.borderDark};
  }

  .pg-workspace {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 8px;
    padding: 8px;
    overflow: hidden;
  }

  .pg-sidebar {
    width: 244px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
  }

  .pg-sidebar-tree {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 8px;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
  }

  .pg-main {
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    padding: 2px 4px 16px 2px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pg-main > * {
    flex-shrink: 0;
  }

  .pg-page-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .pg-page-head h1 {
    margin: 0 0 4px 0;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
  }

  .pg-page-head p {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    max-width: 65ch;
  }

  .pg-segmented {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .pg-workbench-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 12px;
    align-items: start;
  }

  .pg-workbench-grid > * {
    min-width: 0;
    max-width: 100%;
  }

  .pg-stage-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    max-width: 100%;
  }

  .pg-code-group {
    min-width: 0;
    max-width: 100%;
  }

  .pg-stage-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding: 6px 8px;
  }

  .pg-stage {
    min-height: 180px;
    padding: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    overflow: visible;
    position: relative;
    z-index: 2;
    max-width: 100%;
  }

  .pg-stage[data-zoom='true'] {
    overflow-x: auto;
    overflow-y: visible;
    justify-content: flex-start;
    align-items: flex-start;
  }

  .pg-stage[data-zoom='true'][data-component='select'] {
    padding-bottom: 180px;
  }

  .pg-stage-inner {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    transform-origin: center top;
  }

  .pg-stage[data-zoom='true'] .pg-stage-inner {
    zoom: 2;
    width: max-content;
    min-width: 100%;
    max-width: none;
    align-items: flex-start;
  }

  .pg-tabs-demo {
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .pg-code-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }

  .pg-code-box,
  .pg-code-block {
    margin: 0;
    padding: 10px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.5;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    overflow-x: auto;
    white-space: pre;
    width: 100%;
    max-width: 100%;
    display: block;
  }

  .pg-grid-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .pg-grid-3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .pg-table-wrap {
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .pg-catalog > div {
    min-width: 39rem;
  }

  .pg-catalog th:has(button),
  .pg-catalog td:first-child {
    padding: 0;
  }

  .pg-catalog tbody tr,
  .pg-catalog button {
    cursor: pointer;
  }

  .pg-catalog button {
    position: relative;
    width: 100%;
    padding: 0 8px;
    background: transparent;
    border: 0;
    color: inherit;
    font: inherit;
    white-space: nowrap;
  }

  .pg-catalog td button {
    font-weight: 700;
    text-align: start;
  }

  .pg-catalog button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -4px;
  }

  .pg-statusbar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border-top: 1px solid ${({ theme }) => theme.borderDark};
    flex-shrink: 0;
    font-size: 12px;
  }

  .pg-status-grow {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-mobile-nav-btn {
    display: none;
  }

  .pg-native-select {
    height: 32px;
    padding: 0 8px;
    font-family: inherit;
    font-size: 13px;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    border: 2px solid ${({ theme }) => theme.borderDark};
    min-width: 136px;
  }

  .pg-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 55;
    padding: 8px;
  }

  .pg-backdrop[data-kind='cmdk'] {
    z-index: 60;
  }

  .pg-backdrop[data-kind='alert'] {
    z-index: 70;
  }

  .pg-modal-window {
    width: 100%;
    max-width: 440px;
    max-height: calc(100vh - 16px);
    max-height: calc(100dvh - 16px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: pg-modal-in var(--r95-dur-modal) var(--r95-ease-out) both;
  }

  @keyframes pg-modal-in {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  .pg-cmdk-window {
    width: 100%;
    max-width: 560px;
    max-height: calc(100vh - 16px);
    max-height: calc(100dvh - 16px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .pg-cmdk-embedded {
    max-width: 100%;
    max-height: none;
  }

  .pg-cmdk-pathbar {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .pg-cmdk-path {
    flex: 1;
    min-width: 0;
    padding: 3px 8px;
    font-size: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-cmdk-input-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .pg-cmdk-group + .pg-cmdk-group {
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid ${({ theme }) => theme.borderDark};
  }

  .pg-cmdk-group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 6px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: ${({ theme }) => theme.canvasText};
    opacity: 0.78;
    user-select: none;
  }

  .pg-cmdk-group-meta {
    font-size: 11px;
    font-weight: 400;
  }

  .pg-cmdk-inline-btn {
    background: transparent;
    border: 0;
    padding: 0 2px;
    color: inherit;
    font-family: inherit;
    font-size: 11px;
    text-decoration: underline;
    cursor: pointer;
  }

  .pg-cmdk-option {
    display: flex;
    align-items: center;
    gap: 8px;
    height: auto !important;
    min-height: 30px;
    padding: 5px 8px !important;
    line-height: 1.3 !important;
    text-align: left !important;
    justify-content: space-between !important;
  }

  .pg-cmdk-option[data-active='false']:hover {
    background: transparent !important;
    color: inherit !important;
  }

  .pg-cmdk-option-main {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
    text-align: left;
  }

  .pg-cmdk-swatch {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    border: 1px solid ${({ theme }) => theme.borderDarkest};
    display: inline-block;
  }

  .pg-cmdk-option-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1px;
    min-width: 0;
    flex: 1;
    text-align: left;
  }

  .pg-cmdk-option-label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-cmdk-option-desc {
    max-width: 100%;
    font-size: 11px;
    font-weight: 400;
    line-height: 1.25;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-cmdk-option-right {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    gap: 4px;
    max-width: 100%;
  }

  .pg-cmdk-option-right .pg-kbd {
    margin-left: 0;
  }

  .pg-cmdk-hint {
    font-size: 11px;
    font-weight: 400;
  }

  .pg-cmdk-mark {
    background: transparent;
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 2px;
    padding: 0;
  }

  .pg-cmdk-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 10px;
    font-size: 13px;
  }

  .pg-cmdk-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pg-cmdk-footer-keys {
    opacity: 0.85;
    font-size: 11px;
  }

  .pg-drawer-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.32);
    z-index: 50;
    display: flex;
    justify-content: flex-end;
    align-items: stretch;
  }

  .pg-drawer-backdrop[data-side='left'] {
    justify-content: flex-start;
  }

  .pg-drawer-panel {
    width: 340px;
    max-width: 90vw;
    height: calc(100% - var(--r95-taskbar-h));
    display: flex;
    flex-direction: column;
    animation: pg-drawer-right var(--r95-dur-drawer) var(--r95-ease-drawer) both;
  }

  .pg-drawer-backdrop[data-side='left'] .pg-drawer-panel {
    width: 280px;
    animation: pg-drawer-left var(--r95-dur-drawer) var(--r95-ease-drawer) both;
  }

  @keyframes pg-drawer-right {
    from {
      opacity: 0;
      transform: translateX(24px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes pg-drawer-left {
    from {
      opacity: 0;
      transform: translateX(-24px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  .pg-start-popover {
    position: fixed;
    left: 6px;
    bottom: calc(var(--r95-taskbar-h) + 2px);
    z-index: 30;
    transform-origin: bottom left;
    animation: pg-popover-in var(--r95-dur-fast) var(--r95-ease-out) both;
  }

  .pg-taskbar-toolbar {
    justify-content: space-between;
    gap: 6px;
    min-height: 42px;
    padding: 2px 6px;
  }

  .pg-taskbar-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1 1 auto;
  }

  .pg-taskbar-start {
    flex-shrink: 0;
  }

  .pg-taskbar-window-btn {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
  }

  .pg-taskbar-window-label {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pg-taskbar-tray {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 3px 10px;
    font-size: 12px;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .pg-taskbar-tray-btn {
    background: transparent;
    border: 0;
    padding: 0;
    color: inherit;
    cursor: pointer;
    font-family: inherit;
    font-size: 12px;
    white-space: nowrap;
  }

  .pg-taskbar-clock {
    white-space: nowrap;
  }

  @keyframes pg-popover-in {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  .pg-toast-stack {
    position: fixed;
    right: 12px;
    bottom: calc(var(--r95-taskbar-h) + 12px);
    width: 320px;
    max-width: calc(100vw - 24px);
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 45;
    pointer-events: none;
  }

  .pg-toast-item {
    pointer-events: auto;
    touch-action: none;
    user-select: none;
    transition: transform var(--r95-dur-drawer) var(--r95-ease-out),
      opacity var(--r95-dur-drawer) var(--r95-ease-out);
    animation: pg-toast-in var(--r95-dur-drawer) var(--r95-ease-out) both;
  }

  .pg-toast-item[data-closing='true'] {
    pointer-events: none;
    opacity: 0;
    transform: translateY(14px);
  }

  @keyframes pg-toast-in {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .pg-split {
    display: flex;
    min-height: 120px;
    border: 2px solid ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
  }

  .pg-split-pane {
    padding: 10px;
    min-width: 0;
    overflow: hidden;
  }

  .pg-split-handle {
    width: 16px;
    flex-shrink: 0;
    cursor: col-resize;
    touch-action: none;
    user-select: none;
    background: ${({ theme }) => theme.material};
    border-left: 1px solid ${({ theme }) => theme.borderLightest};
    border-right: 1px solid ${({ theme }) => theme.borderDark};
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Sync conflicts study (FilterBar + VersionCompare) */
  .pg-sc-root {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .pg-sc-study-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .pg-sc-closed-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
  }

  .pg-sc-window-shell {
    width: 100%;
    min-width: 0;
  }

  .pg-sc-window {
    width: 100%;
    min-width: 0;
  }

  .pg-sc-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px !important;
  }

  .pg-sc-banner {
    display: block;
    padding: 6px 10px;
    font-size: 12px;
    line-height: 1.45;
  }

  .pg-sc-banner[data-tone='warning'] {
    border-inline-start: 4px solid ${({ theme }) => theme.borderDarkest};
    font-weight: 700;
  }

  .pg-filterbar {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid ${({ theme }) => theme.borderDark};
    min-width: 0;
  }

  .pg-filterbar-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .pg-filterbar-heading {
    font-weight: 700;
    font-size: 13px;
    margin-inline-end: 2px;
  }

  .pg-filterbar-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    list-style: none;
    margin: 0;
    padding: 0;
    min-width: 0;
  }

  .pg-filterbar-item {
    display: flex;
    max-width: 100%;
  }

  .pg-filter-chip {
    min-height: 28px;
    height: auto !important;
    padding: 3px 8px !important;
    display: inline-flex !important;
    align-items: center;
    gap: 6px;
    white-space: normal !important;
    text-align: start;
    overflow-wrap: anywhere;
    max-width: 100%;
  }

  .pg-filter-chip-text {
    line-height: 1.25;
  }

  .pg-filter-chip-x {
    font-weight: 700;
    flex-shrink: 0;
  }

  .pg-filter-add-btn,
  .pg-filter-clear-btn {
    min-height: 28px;
  }

  .pg-filter-popover {
    border: 2px solid ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.material};
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .pg-filter-popover[data-opened-by='pointer'] {
    transform-origin: top left;
    animation: pg-filter-pop 150ms var(--r95-ease-out) both;
  }

  [dir='rtl'] .pg-filter-popover[data-opened-by='pointer'] {
    transform-origin: top right;
  }

  @keyframes pg-filter-pop {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  .pg-filter-popover-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .pg-filter-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 120px;
    flex: 1 1 120px;
    font-size: 12px;
  }

  .pg-filter-popover-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pg-filterbar-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
  }

  .pg-filterbar-count {
    font-weight: 700;
  }

  .pg-filterbar-updating {
    font-weight: 400;
  }

  .pg-sc-panes {
    display: grid;
    grid-template-columns: minmax(14rem, 1fr) minmax(0, 2fr);
    gap: 12px;
    align-items: start;
    min-width: 0;
  }

  .pg-sc-root[data-narrow='true'] .pg-sc-panes {
    grid-template-columns: minmax(0, 1fr);
  }

  .pg-sc-list-pane,
  .pg-sc-detail-pane {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pg-sc-list-pane[hidden],
  .pg-sc-detail-pane[hidden] {
    display: none;
  }

  .pg-sc-pane-title {
    font-weight: 700;
    font-size: 13px;
  }

  .pg-sc-file-well {
    padding: 4px;
    background: ${({ theme }) => getReadableSidebarColors(theme).bg} !important;
    color: ${({ theme }) => getReadableSidebarColors(theme).fg} !important;
  }

  .pg-sc-file-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .pg-sc-file-btn {
    width: 100%;
    min-height: 32px;
    padding: 5px 8px;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    text-align: start;
    cursor: pointer;
    display: grid;
    grid-template-columns: 14px minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
  }

  .pg-sc-file-btn:focus-visible {
    outline: 2px dotted ${({ theme }) => getReadableSidebarColors(theme).fg};
    outline-offset: -3px;
  }

  .pg-sc-file-btn[aria-current='true'] {
    background: ${({ theme }) => getReadableSelectedColors(theme).bg};
    color: ${({ theme }) => getReadableSelectedColors(theme).fg};
    font-weight: 700;
  }

  .pg-sc-file-btn[aria-current='true']:focus-visible {
    outline: 2px dotted ${({ theme }) => getReadableSelectedColors(theme).fg};
    outline-offset: -3px;
  }

  .pg-sc-file-marker {
    font-weight: 700;
    text-align: center;
  }

  .pg-sc-file-name {
    overflow-wrap: anywhere;
  }

  .pg-sc-file-tag {
    font-size: 11px;
    opacity: 0.9;
    white-space: nowrap;
  }

  .pg-sc-back-row {
    display: flex;
  }

  .pg-sc-detail-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  .pg-sc-detail-heading {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-sc-detail-heading:focus {
    outline: 2px dotted ${({ theme }) => theme.materialText};
    outline-offset: 2px;
  }

  .pg-sc-detail-owner {
    font-size: 12px;
  }

  .pg-sc-stale-notice {
    display: block;
    padding: 8px 10px;
    font-size: 12px;
    line-height: 1.45;
    border-inline-start: 4px solid ${({ theme }) => theme.borderDarkest};
  }

  /* VersionCompare */
  .pg-vc {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .pg-vc-header {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 700;
  }

  .pg-vc-endpoints {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pg-vc-frame-wrap {
    padding: 4px;
    width: 100%;
    overflow: hidden;
  }

  .pg-vc-stage {
    position: relative;
    width: 100%;
    max-height: 320px;
    margin-inline: auto;
    background: ${({ theme }) => theme.canvas};
    overflow: hidden;
    user-select: none;
    touch-action: none;
    cursor: ew-resize;
  }

  .pg-vc-stage[data-drag-disabled='true'] {
    cursor: default;
  }

  .pg-vc-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    pointer-events: none;
  }

  .pg-vc-divider {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 4px;
    margin-inline-start: -2px;
    background: ${({ theme }) => theme.borderDarkest};
    border-inline: 1px solid ${({ theme }) => theme.borderLightest};
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .pg-vc-grip {
    background: ${({ theme }) => theme.material};
    color: ${({ theme }) => theme.materialText};
    border: 2px solid ${({ theme }) => theme.borderDarkest};
    padding: 2px 4px;
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
  }

  .pg-vc-range-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .pg-vc-step-btn {
    min-width: 28px !important;
    min-height: 28px !important;
    padding: 0 8px !important;
    font-weight: 700;
  }

  .pg-vc-range {
    flex: 1 1 120px;
    min-width: 96px;
    min-height: 28px;
    cursor: pointer;
    accent-color: ${({ theme }) => getReadableSelectedColors(theme).bg};
  }

  .pg-vc-readout {
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
  }

  .pg-vc-desc-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pg-vc-description {
    display: block;
    padding: 6px 8px;
    font-size: 12px;
    line-height: 1.45;
  }

  .pg-vc-mismatch {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pg-vc-note {
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
  }

  .pg-vc-pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 8px;
  }

  .pg-vc-figure {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .pg-vc-caption {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    font-size: 12px;
  }

  .pg-vc-fitted-frame {
    padding: 6px;
    min-height: 140px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .pg-vc-fitted-img {
    max-width: 100%;
    max-height: 200px;
    width: auto;
    height: auto;
    object-fit: contain;
    display: block;
  }

  .pg-vc-error-box,
  .pg-vc-error {
    padding: 10px;
    font-size: 12px;
    line-height: 1.45;
  }

  .pg-vc-error-list {
    margin: 0 0 10px 0;
    padding-inline-start: 18px;
  }

  /* Document text comparison */
  .pg-sc-doc-compare {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pg-sc-doc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 8px;
  }

  .pg-sc-doc-card {
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
  }

  .pg-sc-doc-title {
    font-weight: 700;
    font-size: 13px;
  }

  .pg-sc-doc-meta {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .pg-sc-doc-meta > div {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .pg-sc-doc-meta dt {
    font-weight: 700;
  }

  .pg-sc-doc-meta dd {
    margin: 0;
    text-align: end;
  }

  .pg-sc-doc-summary {
    margin: 4px 0 0 0;
    line-height: 1.4;
  }

  .pg-sc-resolved-box {
    display: block;
    padding: 8px 10px;
    font-size: 12px;
    line-height: 1.45;
  }

  .pg-sc-fieldset {
    margin: 0;
    padding: 8px 10px;
    border: 1px solid ${({ theme }) => theme.borderDark};
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .pg-sc-legend {
    font-weight: 700;
    font-size: 12px;
    padding: 0 4px;
  }

  .pg-sc-radio-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    cursor: pointer;
    font-size: 13px;
  }

  .pg-sc-radio-label {
    font-weight: 700;
  }

  .pg-sc-radio-meta {
    font-size: 12px;
    margin-inline-start: auto;
  }

  .pg-sc-review {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .pg-sc-review-intro {
    margin: 0;
    font-size: 12px;
    line-height: 1.45;
  }

  .pg-sc-review-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .pg-sc-review-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    border: 1px solid ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    font-size: 12px;
  }

  .pg-sc-review-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .pg-sc-empty {
    padding: 14px;
    font-size: 13px;
  }

  .pg-sc-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid ${({ theme }) => theme.borderDark};
  }

  .pg-sc-footer-status {
    padding: 4px 8px;
    font-size: 12px;
    flex: 1 1 160px;
  }

  [data-reduced-motion='true'] .pg-filter-popover[data-opened-by='pointer'] {
    animation: pg-fade-only 80ms linear both;
  }

  @media (pointer: coarse) {
    .pg-filter-chip,
    .pg-filter-add-btn,
    .pg-filter-clear-btn,
    .pg-sc-file-btn,
    .pg-vc-step-btn,
    .pg-sc-radio-row {
      min-height: 44px;
    }

    .pg-vc-step-btn {
      min-width: 44px !important;
    }
  }

  @media (forced-colors: active) {
    .pg-sc-file-btn[aria-current='true'] {
      background: Highlight;
      color: HighlightText;
      border-color: Highlight;
    }

    .pg-sc-file-btn:focus-visible {
      outline: 2px solid CanvasText;
    }

    .pg-vc-divider {
      background: CanvasText;
      border-color: Canvas;
    }

    .pg-vc-grip {
      background: ButtonFace;
      color: ButtonText;
      border-color: ButtonText;
    }
  }

  [data-reduced-motion='true'] .pg-modal-window,
  [data-reduced-motion='true'] .pg-drawer-panel,
  [data-reduced-motion='true'] .pg-start-popover,
  [data-reduced-motion='true'] .pg-toast-item {
    animation: pg-fade-only var(--r95-dur-fast) linear both;
  }

  @keyframes pg-fade-only {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @media (max-width: 860px) {
    .pg-desktop {
      padding: 4px 4px calc(var(--r95-taskbar-h) + 4px) 4px;
    }

    .pg-menubar,
    .pg-sidebar,
    .pg-hide-sm {
      display: none !important;
    }

    .pg-mobile-nav-btn {
      display: inline-flex !important;
    }

    .pg-toolbar-row {
      flex-wrap: nowrap;
      padding: 4px;
      gap: 4px;
    }

    .pg-toolbar-group {
      flex-wrap: nowrap;
      gap: 4px;
    }

    .pg-toolbar-theme {
      flex: 1;
      min-width: 0;
    }

    .pg-toolbar-theme .pg-native-select {
      width: 100%;
      min-width: 0;
    }

    .pg-workspace {
      padding: 4px;
    }

    .pg-main {
      gap: 8px;
      padding: 2px 2px 12px 2px;
    }

    .pg-page-head h1 {
      font-size: 15px;
    }

    .pg-page-head p {
      display: none;
    }

    .pg-workbench-grid,
    .pg-grid-2,
    .pg-grid-3 {
      grid-template-columns: minmax(0, 1fr);
    }

    .pg-comp-selector {
      flex-wrap: nowrap;
      overflow-x: auto;
      width: 100%;
      padding-bottom: 2px;
    }

    .pg-comp-selector > * {
      flex-shrink: 0;
    }

    .pg-stage {
      order: 1;
      min-height: 144px;
      padding: 14px;
    }

    .pg-stage-bar {
      order: 2;
      padding: 4px 6px;
    }

    .pg-code-group {
      order: 3;
    }

    .pg-toast-stack {
      left: 6px;
      right: 6px;
      width: auto;
      max-width: none;
      bottom: calc(var(--r95-taskbar-h) + 6px);
    }

    .pg-drawer-backdrop[data-side='right'] {
      align-items: flex-end;
    }

    .pg-drawer-backdrop[data-side='right'] .pg-drawer-panel {
      width: 100%;
      max-width: 100%;
      height: auto;
      max-height: 74vh;
      margin-bottom: var(--r95-taskbar-h);
      animation: pg-toast-in var(--r95-dur-drawer) var(--r95-ease-drawer) both;
    }

    .pg-cmdk-window .pg-window-header {
      height: auto !important;
      min-height: 33px;
      line-height: 1.25 !important;
      padding-top: 4px;
      padding-bottom: 4px;
    }

    .pg-cmdk-window .pg-window-title {
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
      overflow-wrap: break-word;
    }

    .pg-cmdk-content {
      padding: 8px !important;
    }

    .pg-cmdk-option {
      flex-wrap: wrap;
      row-gap: 2px;
      column-gap: 8px;
      padding: 5px 6px !important;
      white-space: normal !important;
    }

    .pg-cmdk-option-main {
      flex: 1 1 auto;
      max-width: 100%;
    }

    .pg-cmdk-option-label {
      white-space: normal;
      overflow: visible;
      text-overflow: clip;
      overflow-wrap: break-word;
    }

    .pg-cmdk-option-right {
      margin-left: auto;
    }

    .pg-taskbar-toolbar {
      gap: 4px;
      padding: 2px 4px;
    }

    .pg-taskbar-left {
      gap: 4px;
    }

    .pg-taskbar-tray {
      gap: 6px;
      padding: 3px 6px;
    }
  }

  /* Share access study (TokenField + PresenceGroup, example only) */
  .pg-share-study {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pg-share-sim-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .pg-share-container {
    width: 100%;
    max-width: 640px;
    container-type: inline-size;
  }

  .pg-share-container-narrow {
    max-width: 320px;
  }

  .pg-share-window {
    width: 100%;
    max-width: 100%;
  }

  .pg-share-window-modal {
    max-width: 560px;
    max-height: calc(100vh - 24px);
    display: flex;
    flex-direction: column;
    margin: auto;
    container-type: inline-size;
  }

  .pg-share-window-modal .pg-share-content {
    overflow-y: auto;
    min-height: 0;
  }

  .pg-share-backdrop {
    position: fixed;
    inset: 0;
    z-index: 45;
    background: rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    overflow-y: auto;
    padding: 12px;
  }

  .pg-share-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 33px;
    height: auto;
    padding-block: 4px;
  }

  .pg-share-title {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-share-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 12px !important;
  }

  .pg-share-path {
    font-size: 13px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-share-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .pg-share-section-title {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    padding-bottom: 4px;
    border-bottom: 1px solid ${({ theme }) => theme.borderDark};
  }

  /* PresenceGroup */
  .pg-presence-group {
    padding: 8px;
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderDark}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.material};
    color: ${({ theme }) => theme.materialText};
  }

  .pg-presence-group:focus-visible,
  .pg-presence-group:focus {
    outline: 2px dotted ${({ theme }) => theme.materialText};
    outline-offset: -4px;
  }

  .pg-presence-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .pg-presence-label {
    font-size: 12px;
    font-weight: 700;
    margin-inline-end: 4px;
  }

  .pg-presence-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .pg-presence-list-expanded {
    flex-basis: 100%;
    flex-direction: column;
    gap: 6px;
    padding-top: 4px;
  }

  .pg-presence-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    min-width: 0;
  }

  .pg-presence-avatar {
    width: 24px;
    height: 24px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    background: ${({ theme }) => getReadableSidebarColors(theme).bg};
    color: ${({ theme }) => getReadableSidebarColors(theme).fg};
    border: 1px solid ${({ theme }) => theme.borderDark};
    overflow: hidden;
  }

  .pg-presence-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .pg-presence-text {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .pg-presence-name {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-presence-state {
    white-space: nowrap;
  }

  .pg-presence-glyph {
    display: inline-block;
    width: 12px;
    text-align: center;
  }

  .pg-presence-reconnecting {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .pg-presence-unknown-glyph {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    font-weight: 700;
    border: 1px solid ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => getReadableSidebarColors(theme).bg};
    color: ${({ theme }) => getReadableSidebarColors(theme).fg};
    flex-shrink: 0;
  }

  .pg-presence-empty {
    font-size: 12px;
    flex: 1 1 auto;
  }

  .pg-presence-actions {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-inline-start: auto;
  }

  /* TokenField */
  .pg-token-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    position: relative;
    min-width: 0;
  }

  .pg-token-labels {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  .pg-token-search-label {
    font-size: 13px;
    font-weight: 700;
  }

  .pg-token-count {
    font-size: 12px;
  }

  .pg-token-well {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px;
    min-height: 40px;
    background: ${({ theme }) => getReadableSidebarColors(theme).bg};
    color: ${({ theme }) => getReadableSidebarColors(theme).fg};
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderDark}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDark};
    box-shadow: inset 1px 1px 0 ${({ theme }) => theme.borderDarkest};
    cursor: text;
  }

  .pg-token-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-width: 100%;
  }

  .pg-token-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-width: 100%;
  }

  .pg-token-plate {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding-inline-start: 6px;
    padding-inline-end: 2px;
    min-height: 28px;
    background: ${({ theme }) => theme.material};
    color: ${({ theme }) => theme.materialText};
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderLightest};
    font-size: 12px;
    max-width: 100%;
  }

  .pg-token-item-error .pg-token-plate {
    outline: 2px solid ${({ theme }) => theme.borderDarkest};
    outline-offset: -4px;
  }

  .pg-token-name {
    overflow-wrap: anywhere;
  }

  .pg-token-remove {
    appearance: none;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 700;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  .pg-token-remove:focus-visible,
  .pg-token-remove:focus {
    outline: 2px dotted ${({ theme }) => theme.materialText};
    outline-offset: -2px;
  }

  .pg-token-item-reason {
    font-size: 11px;
    line-height: 1.35;
    padding: 2px 4px;
    border-inline-start: 2px solid ${({ theme }) => theme.borderDarkest};
    overflow-wrap: anywhere;
  }

  .pg-token-input {
    flex: 1 1 150px;
    min-width: 120px;
    min-height: 28px;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    padding: 2px 4px;
    outline: none;
  }

  .pg-token-input:focus-visible,
  .pg-token-input:focus {
    outline: 2px dotted ${({ theme }) => getReadableSidebarColors(theme).fg};
    outline-offset: -2px;
  }

  .pg-token-listbox {
    position: absolute;
    top: calc(100% + 2px);
    left: 0;
    right: 0;
    z-index: 20;
    list-style: none;
    margin: 0;
    padding: 2px;
    max-height: 210px;
    overflow-y: auto;
    background: ${({ theme }) => getReadableSidebarColors(theme).bg};
    color: ${({ theme }) => getReadableSidebarColors(theme).fg};
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderLightest};
    box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.2);
  }

  .pg-token-option {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
    min-height: 36px;
    cursor: pointer;
    font-size: 13px;
    border: 1px solid transparent;
  }

  .pg-token-option-active {
    background: ${({ theme }) => getReadableSelectedColors(theme).bg};
    color: ${({ theme }) => getReadableSelectedColors(theme).fg};
    outline: 2px dotted ${({ theme }) => getReadableSelectedColors(theme).fg};
    outline-offset: -3px;
  }

  .pg-token-option-marker {
    width: 14px;
    flex-shrink: 0;
    text-align: center;
    font-weight: 700;
  }

  .pg-token-option-main {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 8px;
    row-gap: 2px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .pg-token-option-name {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-token-option-email {
    font-size: 12px;
    overflow-wrap: anywhere;
  }

  .pg-token-option-meta {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    font-size: 12px;
  }

  .pg-token-option-badge {
    padding: 1px 4px;
    border: 1px solid currentColor;
    font-size: 11px;
  }

  .pg-token-feedback {
    position: absolute;
    top: calc(100% + 2px);
    left: 0;
    right: 0;
    z-index: 20;
    font-size: 12px;
    padding: 6px 8px;
    background: ${({ theme }) => theme.canvas};
    color: ${({ theme }) => theme.canvasText};
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderDarkest}
      ${({ theme }) => theme.borderLightest};
    box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.2);
  }

  .pg-token-error-panel {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 8px;
    font-size: 12px;
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderDark}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.material};
    color: ${({ theme }) => theme.materialText};
  }

  /* Permission row & Current access */
  .pg-share-perm-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pg-share-perm-label {
    font-size: 13px;
  }

  .pg-share-select {
    min-height: 32px;
    padding: 4px 8px;
    font: inherit;
    font-size: 13px;
    background: ${({ theme }) => getReadableSidebarColors(theme).bg};
    color: ${({ theme }) => getReadableSidebarColors(theme).fg};
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderDark}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDark};
  }

  .pg-share-select:focus-visible,
  .pg-share-select:focus {
    outline: 2px dotted ${({ theme }) => getReadableSidebarColors(theme).fg};
    outline-offset: -3px;
  }

  .pg-share-access-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pg-share-access-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.material};
  }

  .pg-share-access-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pg-share-access-person {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .pg-share-access-name {
    font-size: 13px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .pg-share-access-meta {
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .pg-share-access-controls {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .pg-share-access-role {
    font-size: 12px;
    font-weight: 700;
  }

  .pg-share-confirm-box {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border: 2px solid;
    border-color: ${({ theme }) => theme.borderDark}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderLightest}
      ${({ theme }) => theme.borderDark};
    background: ${({ theme }) => theme.material};
  }

  .pg-share-confirm-label {
    font-size: 12px;
    font-weight: 700;
  }

  .pg-share-confirm-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .pg-share-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid ${({ theme }) => theme.borderDark};
  }

  .pg-share-footer-status {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 4px 8px;
    font-size: 12px;
    flex: 1 1 200px;
    min-width: 0;
  }

  .pg-share-footer-detail {
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .pg-share-footer-actions {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  /* Container-query narrow reflow (< 30rem) */
  @container (max-width: 30rem) {
    .pg-share-perm-row,
    .pg-share-access-row,
    .pg-share-footer {
      flex-direction: column;
      align-items: stretch;
    }

    .pg-presence-actions {
      margin-inline-start: 0;
    }

    .pg-token-option {
      flex-direction: column;
      align-items: flex-start;
    }

    .pg-token-option-main {
      flex-direction: column;
      gap: 2px;
    }

    .pg-share-footer-actions {
      justify-content: flex-end;
    }
  }

  @media (pointer: coarse) {
    .pg-token-remove {
      min-width: 44px;
      min-height: 44px;
    }

    .pg-token-option,
    .pg-share-select {
      min-height: 44px;
    }
  }

  @media (forced-colors: active) {
    .pg-token-well,
    .pg-token-plate,
    .pg-token-listbox,
    .pg-presence-group,
    .pg-share-access-item,
    .pg-share-select {
      border-color: ButtonText;
    }

    .pg-token-option-active {
      background: Highlight;
      color: HighlightText;
      outline: 2px solid HighlightText;
    }
  }
`;
