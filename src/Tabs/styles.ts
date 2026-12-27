import tabsListCss from './Tabs.css?raw';
import tabRules from './Tab.css?raw';
import tabBodyRules from './TabBody.css?raw';

export { tabsListCss };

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

export const tabBodyCss = `.react95-tab-body {
${tabSurfaceDeclarations}
}

${tabBodyRules}`;

export const tabCss = `.react95-tab {
${tabSurfaceDeclarations}
}

${tabRules}`;

export const tabsStyles = {
  tabs: tabsListCss,
  tabBody: tabBodyCss,
  tab: tabCss,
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
