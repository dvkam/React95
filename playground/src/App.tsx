import {
  AppBar,
  Button,
  Frame,
  TextInput,
  Toolbar,
  type TreeLeaf,
  TreeView,
  Window,
  WindowHeader
} from 'kit95';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  Accessibility,
  PreviewPreferences,
  useAccessibility
} from './components/Accessibility';
import { CommandPalette } from './components/CommandPalette';
import { focusMainFallback } from './components/focus';
import {
  EdgeDrawer,
  ModalDialog,
  StartMenuPopover,
  TrayAlertStack
} from './components/Overlays';
import { PlaygroundTheme } from './PlaygroundTheme';
import {
  FEATURED_THEME_KEYS,
  getThemeByKey,
  THEME_ENTRIES,
  type ThemeKey
} from './themes';
import type {
  AlertKind,
  DrawerState,
  ExampleId,
  ModalConfig,
  PlaygroundStatus,
  StressMode,
  TrayAlert,
  ViewId,
  WorkbenchComponentId
} from './types';
import { CatalogView } from './views/CatalogView';
import { WorkbenchView } from './views/WorkbenchView';

import focusCss from './focus.css?inline';

const DocsView = lazy(async () => {
  try {
    return { default: (await import('./views/DocsView')).DocsView };
  } catch {
    return { default: ViewUnavailable };
  }
});

const ThemesView = lazy(async () => {
  try {
    return { default: (await import('./views/ThemesView')).ThemesView };
  } catch {
    return { default: ViewUnavailable };
  }
});

function ViewUnavailable() {
  return (
    <p role='alert'>
      Could not load this page. Reload the playground to try again.
    </p>
  );
}

const AdaptersView = lazy(async () => {
  try {
    return await import('./views/AdaptersView');
  } catch {
    return { default: ExamplesUnavailable };
  }
});

const ExamplesView = lazy(async () => {
  try {
    const examples = await import('./views/ExamplesView');
    return { default: examples.ExamplesView };
  } catch {
    return { default: ExamplesUnavailable };
  }
});

function ExamplesUnavailable() {
  return (
    <p role='alert'>
      Could not load the examples. Reload the playground to try again.
    </p>
  );
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const ALERT_MESSAGES: Record<AlertKind, { title: string; body: string }> = {
  info: {
    title: 'System notice',
    body: 'Theme colors updated.'
  },
  success: {
    title: 'Build complete',
    body: 'Playground components rendered with active Kit95 theme.'
  },
  warning: {
    title: 'Contrast check',
    body: 'Open Theme studio to verify WCAG 2.1 contrast ratios.'
  },
  error: {
    title: 'Action required',
    body: 'Dismiss this alert by clicking x or swiping right.'
  }
};

export function App() {
  const [themeKey, setThemeKey] = useState<ThemeKey>('original');
  const [activeView, setActiveView] = useState<ViewId>('workbench');
  const [example, setExample] = useState<ExampleId | null>(null);
  const openExample = useCallback((id: ExampleId) => {
    setExample(id);
    setActiveView('examples');
  }, []);
  const [activeComponent, setActiveComponent] =
    useState<WorkbenchComponentId>('button');
  const [workbenchStress, setWorkbenchStress] = useState<StressMode>('demo');
  const [workbenchRtl, setWorkbenchRtl] = useState(false);
  const [workbenchZoom200, setWorkbenchZoom200] = useState(false);
  const [workbenchResetKey, setWorkbenchResetKey] = useState(0);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const access = useAccessibility();
  const { settings, reduceMotion } = access;
  const [status, setStatusText] = useState<PlaygroundStatus>(
    'Ready. Press Ctrl+K to open Run / Command.'
  );
  const [startOpen, setStartOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [cmdkInitialQuery, setCmdkInitialQuery] = useState('');
  const [cmdkInitialPageId, setCmdkInitialPageId] = useState('root');
  const [modal, setModal] = useState<ModalConfig | null>(null);
  const [drawer, setDrawer] = useState<DrawerState>({ open: false });
  const [alerts, setAlerts] = useState<TrayAlert[]>([]);
  const [clock, setClock] = useState(() => formatClock(new Date()));
  const nextAlertId = useRef(1);
  const mainRef = useRef<HTMLElement | null>(null);
  const focusWorkbench = useRef(false);

  const statusText = typeof status === 'string' ? status : status.text;
  const silentStatus =
    typeof status === 'string'
      ? settings.quietStatus
      : status.kind === 'outcome';

  const activeTheme = useMemo(() => getThemeByKey(themeKey), [themeKey]);
  const activeThemeLabel = useMemo(
    () => THEME_ENTRIES.find(t => t.key === themeKey)?.label ?? themeKey,
    [themeKey]
  );

  const activeOverlay =
    modal?.kind === 'alert'
      ? 'alert'
      : cmdkOpen
        ? 'cmdk'
        : modal
          ? 'modal'
          : drawer.open
            ? 'drawer'
            : startOpen
              ? 'start'
              : null;

  useEffect(() => {
    const mainEl = mainRef.current;
    if (
      mainEl &&
      typeof (mainEl as { scrollTo?: unknown }).scrollTo === 'function'
    ) {
      mainEl.scrollTo({ top: 0, left: 0 });
    }
    if (focusWorkbench.current) {
      focusWorkbench.current = false;
      focusMainFallback();
    }
  }, [activeView]);

  useEffect(() => {
    const id = window.setInterval(
      () => setClock(formatClock(new Date())),
      30000
    );
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.keyCode === 229 ||
        (e.target instanceof Element && e.target.closest('.pg-access'))
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal?.kind === 'alert') {
          return;
        }
        setStartOpen(false);
        setCmdkInitialQuery('');
        setCmdkInitialPageId('root');
        setCmdkOpen(v => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal]);

  const handleSelectTheme = useCallback((key: ThemeKey) => {
    setThemeKey(key);
    const label = THEME_ENTRIES.find(t => t.key === key)?.label ?? key;
    setStatusText(`Theme switched to ${label}.`);
  }, []);

  const handleNavigate = useCallback((view: ViewId) => {
    setExample(null);
    setActiveView(view);
    setStartOpen(false);
    setStatusText(`Viewing ${view}.`);
  }, []);

  const handleDismissAlert = useCallback((id: number) => {
    setAlerts(prev =>
      prev.map(item => (item.id === id ? { ...item, closing: true } : item))
    );
    window.setTimeout(() => {
      setAlerts(prev => prev.filter(item => item.id !== id));
    }, 220);
  }, []);

  const handleFireAlert = useCallback(
    (kind: AlertKind) => {
      const id = nextAlertId.current++;
      const copy = ALERT_MESSAGES[kind];
      setAlerts(prev => [...prev.slice(-2), { id, kind, ...copy }]);
      setStatusText(`Tray alert sent (${kind}).`);
      window.setTimeout(
        () => handleDismissAlert(id),
        settings.longAlerts ? 30000 : 5000
      );
    },
    [handleDismissAlert, settings.longAlerts]
  );

  const openCommandPalette = useCallback(
    (query = '', pageId = 'root') => {
      if (modal?.kind === 'alert') return;
      setStartOpen(false);
      setCmdkInitialQuery(query);
      setCmdkInitialPageId(pageId);
      setCmdkOpen(true);
    },
    [modal]
  );

  const handleResetWorkbench = useCallback(() => {
    setWorkbenchStress('demo');
    setWorkbenchRtl(false);
    setWorkbenchZoom200(false);
    setWorkbenchResetKey(k => k + 1);
    setStatusText('Workbench settings reset.');
  }, []);

  const handleReset = useCallback(() => {
    setThemeKey('original');
    setExample(null);
    setActiveView('workbench');
    setActiveComponent('button');
    setWorkbenchStress('demo');
    setWorkbenchRtl(false);
    setWorkbenchZoom200(false);
    setWorkbenchResetKey(k => k + 1);
    setSidebarFilter('');
    setAlerts([]);
    setModal(null);
    setDrawer({ open: false });
    setStartOpen(false);
    setCmdkOpen(false);
    setStatusText('Playground state reset.');
  }, []);

  const navTree = useMemo<TreeLeaf<string>[]>(() => {
    const q = sidebarFilter.trim().toLowerCase();
    const views: TreeLeaf<string>[] = [
      { id: 'workbench', label: 'Component workbench' },
      { id: 'examples', label: 'Working examples' },
      { id: 'adapters', label: 'Framework adapters' },
      { id: 'catalog', label: 'Component catalog' },
      { id: 'themes', label: 'Theme studio' },
      { id: 'docs', label: 'Docs and setup' }
    ].filter(item => !q || (item.label || '').toLowerCase().includes(q));

    const components: TreeLeaf<string>[] = [
      { id: 'comp:button', label: 'Button' },
      { id: 'comp:textInput', label: 'TextInput' },
      { id: 'comp:select', label: 'Select' },
      { id: 'comp:progressBar', label: 'ProgressBar' },
      { id: 'comp:tabs', label: 'Tabs' },
      { id: 'comp:choice', label: 'Checkbox / Radio' }
    ].filter(item => !q || (item.label || '').toLowerCase().includes(q));

    const branches: TreeLeaf<string>[] = [];
    if (views.length > 0) {
      branches.push({ id: 'group-views', label: 'Playground', items: views });
    }
    if (components.length > 0) {
      branches.push({
        id: 'group-components',
        label: 'Workbench controls',
        items: components
      });
    }
    return branches;
  }, [sidebarFilter]);

  const handleSelectNavNode = useCallback((id: string) => {
    const componentLabels: Record<WorkbenchComponentId, string> = {
      button: 'Button',
      textInput: 'TextInput',
      select: 'Select',
      progressBar: 'ProgressBar',
      tabs: 'Tabs',
      choice: 'Checkbox / Radio'
    };
    const viewLabels: Record<ViewId, string> = {
      workbench: 'Component workbench',
      examples: 'Working examples',
      adapters: 'Framework adapters',
      catalog: 'Component catalog',
      themes: 'Theme studio',
      docs: 'Docs and setup'
    };
    if (id.startsWith('comp:')) {
      const compId = id.slice(5) as WorkbenchComponentId;
      setActiveComponent(compId);
      setExample(null);
      setActiveView('workbench');
      setStatusText(`Workbench switched to ${componentLabels[compId]}.`);
      return;
    }
    if (
      id === 'workbench' ||
      id === 'examples' ||
      id === 'adapters' ||
      id === 'catalog' ||
      id === 'themes' ||
      id === 'docs'
    ) {
      setExample(null);
      setActiveView(id);
      setStatusText(`Viewing ${viewLabels[id]}.`);
    }
  }, []);

  const featuredThemes = useMemo(
    () => THEME_ENTRIES.filter(t => FEATURED_THEME_KEYS.includes(t.key)),
    []
  );

  return (
    <PlaygroundTheme theme={activeTheme}>
      {settings.strongFocus && <style>{focusCss}</style>}
      <Button className='pg-skip' onClick={() => mainRef.current?.focus()}>
        Skip to main content
      </Button>
      <div className='pg-desktop'>
        <Window className='pg-app-window'>
          <WindowHeader className='pg-window-header'>
            <div className='pg-window-title'>
              <svg
                width='16'
                height='16'
                viewBox='0 0 16 16'
                aria-hidden='true'
                style={{ flexShrink: 0 }}
              >
                <rect
                  x='1'
                  y='2'
                  width='14'
                  height='12'
                  fill='#c6c6c6'
                  stroke='#000'
                  strokeWidth='1'
                />
                <rect x='2' y='3' width='12' height='3' fill='#060084' />
                <rect x='3' y='8' width='4' height='4' fill='#008080' />
                <rect x='8' y='8' width='5' height='2' fill='#848584' />
                <rect x='8' y='11' width='5' height='1' fill='#000' />
              </svg>
              <span>Kit95 Playground</span>
            </div>
            <div className='pg-window-actions'>
              <Button
                size='sm'
                className='pg-access-button'
                aria-haspopup='dialog'
                onClick={event => {
                  event.currentTarget.focus();
                  access.dialog.current?.showModal();
                }}
              >
                Accessibility
              </Button>
              <Button
                size='sm'
                square
                aria-label='Reset playground state'
                title='Reset playground state'
                onClick={handleReset}
              >
                x
              </Button>
            </div>
          </WindowHeader>

          <div
            className='pg-menubar'
            role='navigation'
            aria-label='Playground menu'
          >
            <div className='pg-menubar-items'>
              <Button
                variant='thin'
                size='sm'
                onClick={() => openCommandPalette()}
              >
                Command
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'workbench'}
                aria-current={activeView === 'workbench' ? 'page' : undefined}
                onClick={() => handleNavigate('workbench')}
              >
                Workbench
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'examples'}
                aria-current={activeView === 'examples' ? 'page' : undefined}
                onClick={() => handleNavigate('examples')}
              >
                Examples
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'adapters'}
                aria-current={activeView === 'adapters' ? 'page' : undefined}
                onClick={() => handleNavigate('adapters')}
              >
                Adapters
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'catalog'}
                aria-current={activeView === 'catalog' ? 'page' : undefined}
                onClick={() => handleNavigate('catalog')}
              >
                Catalog
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'themes'}
                aria-current={activeView === 'themes' ? 'page' : undefined}
                onClick={() => handleNavigate('themes')}
              >
                Themes
              </Button>
              <Button
                variant='thin'
                size='sm'
                active={activeView === 'docs'}
                aria-current={activeView === 'docs' ? 'page' : undefined}
                onClick={() => handleNavigate('docs')}
              >
                Docs
              </Button>
            </div>
            <Frame
              variant='status'
              style={{ padding: '2px 8px', fontSize: 12 }}
            >
              kit95 live
            </Frame>
          </div>

          <div
            className='pg-toolbar-row'
            role='group'
            aria-label='Playground quick controls'
          >
            <div className='pg-toolbar-group'>
              <Button
                size='sm'
                className='pg-mobile-nav-btn'
                aria-label='Open navigation menu'
                onClick={() => setDrawer({ open: true, mode: 'mobile-nav' })}
              >
                Menu
              </Button>
              <Button size='sm' onClick={() => openCommandPalette()}>
                <span className='pg-hide-sm'>Run / Command</span>
                <kbd className='pg-kbd'>Ctrl+K</kbd>
              </Button>
              <Button size='sm' onClick={() => handleFireAlert('info')}>
                Alert
              </Button>
              <Button
                size='sm'
                className='pg-hide-sm'
                onClick={() => setDrawer({ open: true, mode: 'inspector' })}
              >
                Inspector
              </Button>
            </div>

            <div className='pg-toolbar-group pg-toolbar-theme'>
              <label
                htmlFor='pg-quick-theme'
                className='pg-hide-sm'
                style={{ fontSize: 12, fontWeight: 700 }}
              >
                Theme
              </label>
              <select
                id='pg-quick-theme'
                className='pg-native-select'
                aria-label='Select theme'
                value={themeKey}
                onChange={e => handleSelectTheme(e.target.value as ThemeKey)}
              >
                {(activeView === 'adapters'
                  ? THEME_ENTRIES
                  : featuredThemes
                ).map(entry => (
                  <option key={entry.key} value={entry.key}>
                    {entry.label}
                  </option>
                ))}
                {activeView !== 'adapters' &&
                  !FEATURED_THEME_KEYS.includes(themeKey) && (
                    <option value={themeKey}>{activeThemeLabel}</option>
                  )}
              </select>
            </div>
          </div>

          <div className='pg-workspace'>
            <aside className='pg-sidebar' aria-label='Playground navigation'>
              <TextInput
                fullWidth
                value={sidebarFilter}
                placeholder='Filter sections...'
                aria-label='Filter playground sections'
                onChange={e => setSidebarFilter(e.target.value)}
              />
              <Frame variant='field' className='pg-sidebar-tree'>
                <TreeView
                  tree={navTree}
                  defaultExpanded={['group-views', 'group-components']}
                  selected={activeView}
                  onNodeSelect={(_e, id) => handleSelectNavNode(id)}
                />
              </Frame>
            </aside>

            <main className='pg-main' ref={mainRef} tabIndex={-1}>
              {activeView === 'workbench' && (
                <WorkbenchView
                  key={workbenchResetKey}
                  activeComponent={activeComponent}
                  onSelectComponent={setActiveComponent}
                  themeKey={themeKey}
                  stress={workbenchStress}
                  onChangeStress={setWorkbenchStress}
                  rtl={workbenchRtl}
                  onToggleRtl={() => setWorkbenchRtl(v => !v)}
                  zoom200={workbenchZoom200}
                  onToggleZoom200={() => setWorkbenchZoom200(v => !v)}
                  onStatus={setStatusText}
                />
              )}
              {activeView === 'adapters' && (
                <>
                  <div className='pg-page-head'>
                    <div>
                      <h1>Framework adapters</h1>
                      <p>
                        Switch frameworks to compare working examples and their
                        source. Change the theme to restyle a live preview.
                      </p>
                    </div>
                  </div>
                  <Suspense fallback={<p role='status'>Loading adapters...</p>}>
                    <PreviewPreferences.Provider
                      value={{
                        startAtExample: settings.startAtExample,
                        strongFocus: settings.strongFocus,
                        reduceMotion
                      }}
                    >
                      <AdaptersView themeKey={themeKey} />
                    </PreviewPreferences.Provider>
                  </Suspense>
                </>
              )}
              {activeView === 'examples' && (
                <>
                  {/* Restore keyboard focus to the heading while the examples load. */}
                  <div className='pg-page-head'>
                    <div>
                      <h1>Working examples</h1>
                      <p>
                        Composed patterns built with real Kit95 components,
                        keyboard navigation, and motion timing rules.
                      </p>
                    </div>
                  </div>

                  <Suspense fallback={<p role='status'>Loading examples...</p>}>
                    <ExamplesView
                      example={example}
                      onExampleFocused={setExample}
                      theme={activeTheme}
                      themeKey={themeKey}
                      onSelectTheme={handleSelectTheme}
                      onOpenCmdk={(q, pageId) => openCommandPalette(q, pageId)}
                      onFireAlert={handleFireAlert}
                      onOpenModal={setModal}
                      onOpenInspector={() =>
                        setDrawer({ open: true, mode: 'inspector' })
                      }
                      onStatus={setStatusText}
                      overlayActive={activeOverlay !== null}
                    />
                  </Suspense>
                </>
              )}
              {activeView === 'catalog' && (
                <CatalogView
                  onOpenWorkbench={id => {
                    focusWorkbench.current = true;
                    setActiveComponent(id);
                    setExample(null);
                    setActiveView('workbench');
                  }}
                  onOpenExample={openExample}
                  onInspectComponent={name =>
                    setDrawer({
                      open: true,
                      mode: 'inspector',
                      focusComponent: name
                    })
                  }
                  onOpenCmdk={() => openCommandPalette('', 'components')}
                />
              )}
              <Suspense fallback={<p role='status'>Loading {activeView}...</p>}>
                {activeView === 'themes' && (
                  <ThemesView
                    themeKey={themeKey}
                    activeTheme={activeTheme}
                    onSelectTheme={handleSelectTheme}
                  />
                )}
                {activeView === 'docs' && <DocsView themeKey={themeKey} />}
              </Suspense>
            </main>
          </div>

          <div className='pg-statusbar'>
            <Frame
              variant='status'
              className='pg-status-grow'
              style={{ padding: '2px 8px' }}
            >
              <span role='status' aria-live='polite'>
                {silentStatus ? null : statusText}
              </span>
              {silentStatus ? statusText : null}
            </Frame>
            <Frame
              variant='status'
              className='pg-tabular'
              style={{ padding: '2px 8px' }}
            >
              Theme: {activeThemeLabel}
            </Frame>
            <Frame
              variant='status'
              className='pg-tabular pg-hide-sm'
              style={{ padding: '2px 8px' }}
            >
              Motion: {reduceMotion ? 'reduced' : 'standard'}
            </Frame>
          </div>
        </Window>
      </div>

      <Accessibility {...access} />
      <AppBar
        position='fixed'
        className='pg-taskbar'
        style={{
          top: 'auto',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 25
        }}
      >
        <Toolbar className='pg-taskbar-toolbar'>
          <div className='pg-taskbar-left'>
            <Button
              size='sm'
              active={startOpen}
              className={`pg-taskbar-start${startOpen ? ' pg-taskbar-active' : ''}`}
              aria-haspopup='menu'
              aria-expanded={startOpen}
              style={{ fontWeight: 700 }}
              onClick={e => {
                e.stopPropagation();
                setStartOpen(v => !v);
              }}
            >
              Start
            </Button>
            <Button
              size='sm'
              active
              className='pg-taskbar-active pg-taskbar-window-btn'
              title='Kit95 Playground'
            >
              <span className='pg-taskbar-window-label'>Kit95 Playground</span>
            </Button>
            <Button
              size='sm'
              className='pg-hide-sm'
              onClick={() => openCommandPalette()}
            >
              Ctrl+K
            </Button>
          </div>
          <Frame variant='status' className='pg-taskbar-tray'>
            <button
              type='button'
              aria-label='Trigger tray alert'
              onClick={() => handleFireAlert('info')}
              className='pg-tabular pg-taskbar-tray-btn'
            >
              Alerts: {alerts.length}
            </button>
            <span className='pg-tabular pg-taskbar-clock'>{clock}</span>
          </Frame>
        </Toolbar>
      </AppBar>

      <StartMenuPopover
        open={startOpen}
        isActive={activeOverlay === 'start'}
        onClose={() => setStartOpen(false)}
        onNavigate={handleNavigate}
        onOpenCmdk={() => openCommandPalette()}
        onFireAlert={handleFireAlert}
      />

      <CommandPalette
        open={cmdkOpen}
        isActive={activeOverlay === 'cmdk'}
        theme={activeTheme}
        activeThemeKey={themeKey}
        reducedMotion={settings.reduceMotion}
        workbenchRtl={workbenchRtl}
        workbenchZoom200={workbenchZoom200}
        workbenchStress={workbenchStress}
        initialQuery={cmdkInitialQuery}
        initialPageId={cmdkInitialPageId}
        onClose={() => setCmdkOpen(false)}
        onNavigate={handleNavigate}
        onSelectComponent={setActiveComponent}
        onOpenExample={openExample}
        onInspectComponent={name =>
          setDrawer({
            open: true,
            mode: 'inspector',
            focusComponent: name
          })
        }
        onSelectTheme={handleSelectTheme}
        onFireAlert={handleFireAlert}
        onOpenInspector={() => setDrawer({ open: true, mode: 'inspector' })}
        onToggleReducedMotion={() => {
          const next = !settings.reduceMotion;
          access.update({ reduceMotion: next });
          setStatusText(
            next
              ? 'Reduced motion enabled.'
              : access.systemMotion
                ? 'System settings still reduce motion.'
                : 'Standard motion restored.'
          );
        }}
        onToggleRtl={() => {
          const next = !workbenchRtl;
          setWorkbenchRtl(next);
          setStatusText(
            next
              ? 'Workbench direction set to RTL.'
              : 'Workbench direction set to LTR.'
          );
        }}
        onToggleZoom200={() => {
          const next = !workbenchZoom200;
          setWorkbenchZoom200(next);
          setStatusText(
            next
              ? 'Workbench stage zoom set to 200%.'
              : 'Workbench stage zoom reset to 100%.'
          );
        }}
        onChangeStress={mode => {
          setWorkbenchStress(mode);
          setStatusText(`Workbench stress mode set to ${mode}.`);
        }}
        onResetWorkbench={handleResetWorkbench}
        onReset={handleReset}
      />

      <ModalDialog
        modal={modal}
        isActive={activeOverlay === 'modal' || activeOverlay === 'alert'}
        onClose={() => setModal(null)}
        onConfirm={() => {
          setStatusText(`Confirmed: ${modal?.title || 'Dialog'}.`);
          setModal(null);
        }}
      />

      <EdgeDrawer
        drawer={drawer}
        isActive={activeOverlay === 'drawer'}
        themeKey={themeKey}
        theme={activeTheme}
        navTree={navTree}
        activeView={activeView}
        onClose={() => setDrawer({ open: false })}
        onSelectNav={handleSelectNavNode}
        onOpenInspector={() => setDrawer({ open: true, mode: 'inspector' })}
        onFireAlert={handleFireAlert}
      />

      <TrayAlertStack alerts={alerts} onDismiss={handleDismissAlert} />
    </PlaygroundTheme>
  );
}
