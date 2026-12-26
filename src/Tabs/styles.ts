const tabsListCss = `.react95-tabs {
  position: relative;
  overflow-x: auto;
  padding-block: 4px 6px;
  margin-block: -4px -6px;
  scroll-padding-inline: 8px;
}

.react95-tab-row {
  position: relative;
  display: flex;
  text-align: start;
  margin-inline-start: 8px;
  width: calc(100% - 8px);
  min-width: min-content;
}

.react95-tab-row:not(:first-child)::before {
  content: '';
  position: absolute;
  inset: 0;
  border-right: 2px solid var(--react95-border-darkest);
  border-left: 2px solid var(--react95-border-lightest);
}

.react95-tabs[data-multi-row='true'] > .react95-tab-row > .react95-tab {
  flex-grow: 1;
}

.react95-tabs[data-multi-row='true']
  > .react95-tab-row
  > .react95-tab:last-child::before {
  border-inline-end: 2px solid var(--react95-border-dark);
}`;

const tabSurfaceDeclarations = `  box-sizing: border-box;
  position: relative;
  background: var(--react95-material);
  color: var(--react95-material-text);
  font-size: 1rem;
  border: 2px solid var(--react95-border-darkest);
  border-left-color: var(--react95-border-lightest);
  border-top-color: var(--react95-border-lightest);
  box-shadow: inset 1px 1px 0 1px var(--react95-border-light),
    inset -1px -1px 0 1px var(--react95-border-dark);`;

const tabBodyRules = `.react95-tab-body:where(:not([hidden])) {
  display: block;
  height: 100%;
  padding: 16px;
}

.react95-tab-body:where([hidden]) {
  display: none;
}`;

const tabRules = `.react95-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  white-space: normal;
  overflow-wrap: normal;
  min-width: min-content;
  line-height: 1.25;
  padding: 6px 8px;
  border-bottom: none;
  border-radius: 5px 5px 0 0;
  margin: 0 0 -2px;
  cursor: default;
  user-select: none;
  font-family: inherit;
}

.react95-tab:where([hidden]) {
  display: none;
}

.react95-tab:focus {
  outline: none;
}

.react95-tab:is(:focus, :active)::after {
  content: '';
  position: absolute;
  inset: 0;
  outline: 2px dotted var(--react95-material-text);
  outline-offset: -6px;
}

@media (forced-colors: active) {
  .react95-tab:is(:focus, :active)::after {
    outline-color: ButtonText;
  }
}

.react95-tab:where([aria-selected='true']) {
  z-index: 1;
  min-height: 40px;
  top: -4px;
  margin-bottom: -6px;
  padding: 8px 16px;
  margin-inline-start: -8px;
}

.react95-tab:where([aria-selected='true']:not(:last-child)) {
  margin-inline-end: -8px;
}

.react95-tab::before {
  content: '';
  position: absolute;
  width: calc(100% - 4px);
  height: 6px;
  background: var(--react95-material);
  bottom: -4px;
  left: 2px;
}`;

export const tabsStyles = {
  tabs: tabsListCss,
  tabBody: `.react95-tab-body {
${tabSurfaceDeclarations}
}

${tabBodyRules}`,
  tab: `.react95-tab {
${tabSurfaceDeclarations}
}

${tabRules}`,
  all: `${tabsListCss}

.react95-tab,
.react95-tab-body {
${tabSurfaceDeclarations}
}

${tabBodyRules}

${tabRules}
`
};

export const tabsCss = tabsStyles.all;
