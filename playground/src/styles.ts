import { createGlobalStyle } from 'styled-components';
import { styleReset } from 'react95';
import msSansSerif from '../../src/assets/fonts/dist/ms_sans_serif.woff2';
import msSansSerifBold from '../../src/assets/fonts/dist/ms_sans_serif_bold.woff2';
import { getReadableSelectedColors, getReadableSidebarColors } from './themes';

export const PlaygroundGlobalStyles = createGlobalStyle`
  ${styleReset}

  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${msSansSerif}') format('woff2');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }

  @font-face {
    font-family: 'ms_sans_serif';
    src: url('${msSansSerifBold}') format('woff2');
    font-weight: 700;
    font-style: normal;
    font-display: swap;
  }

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
  .pg-desktop button[aria-expanded='true']:not(.pg-stage *),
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
`;
