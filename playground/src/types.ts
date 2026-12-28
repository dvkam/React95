export type ViewId =
  | 'workbench'
  | 'adapters'
  | 'examples'
  | 'catalog'
  | 'themes'
  | 'docs';

export type PlaygroundStatus =
  | string
  | { kind: 'retry'; text: string; id: string; attemptId: number }
  | { kind: 'outcome'; text: string };

export type WorkbenchComponentId =
  | 'button'
  | 'textInput'
  | 'select'
  | 'progressBar'
  | 'tabs'
  | 'choice';

export type StressMode = 'demo' | 'worst' | 'empty' | 'many';

export type AlertKind = 'info' | 'success' | 'warning' | 'error';

export type TrayAlert = {
  id: number;
  kind: AlertKind;
  title: string;
  body: string;
  closing?: boolean;
};

export type ModalConfig = {
  kind: 'modal' | 'alert';
  title: string;
  heading: string;
  body: string;
  confirmLabel: string;
};

export type DrawerState =
  | { open: false }
  | { open: true; mode: 'inspector'; focusComponent?: string }
  | { open: true; mode: 'mobile-nav' };

export type ExampleId = 'sync' | 'share';

export type CatalogItem = {
  example?: ExampleId;
  name: string;
  group: 'Inputs' | 'Navigation' | 'Layout' | 'Feedback' | 'Data';
  keyProps: string;
  keyboardModel: string;
  workbenchId?: WorkbenchComponentId;
};
