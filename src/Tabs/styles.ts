import tabRules from './Tab.css?raw';
import tabBodyRules from './TabBody.css?raw';
import tabsListCss from './Tabs.css?raw';

export { tabsListCss };

const tabSurfaceDeclarations = `  box-sizing: border-box;
  position: relative;
  background: var(--kit95-material);
  color: var(--kit95-material-text);
  font-size: 1rem;
  border: 2px solid var(--kit95-border-darkest);
  border-left-color: var(--kit95-border-lightest);
  border-top-color: var(--kit95-border-lightest);
  box-shadow: inset 1px 1px 0 1px var(--kit95-border-light),
    inset -1px -1px 0 1px var(--kit95-border-dark);`;

export const tabBodyCss = `.kit95-tab-body {
${tabSurfaceDeclarations}
}

${tabBodyRules}`;

export const tabCss = `.kit95-tab {
${tabSurfaceDeclarations}
}

${tabRules}`;

export const tabsStyles = {
  tabs: tabsListCss,
  tabBody: tabBodyCss,
  tab: tabCss,
  all: `${tabsListCss}

.kit95-tab,
.kit95-tab-body {
${tabSurfaceDeclarations}
}

${tabBodyRules}

${tabRules}
`
};

export const tabsCss = tabsStyles.all;
