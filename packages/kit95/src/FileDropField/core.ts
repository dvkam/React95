export type FileRejection = {
  id: string;
  name: string;
  size: number;
  reason: string;
};

export type FileValidationOptions = {
  accept?: readonly string[];
  maxBytes?: number;
  multiple?: boolean;
  existingNames?: readonly string[];
  allowDuplicates?: boolean;
  validate?: (file: File) => string | null | undefined;
};

export type FilePickResult = {
  accepted: File[];
  rejected: FileRejection[];
  summary: string;
};

const COUNTS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten'
];

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  return `${Number((bytes / 1024 ** 2).toFixed(1))} MB`;
}

function describeFormats(accept: readonly string[]) {
  const labels = new Set(
    accept.map(token => {
      if (token === 'image/png') return 'PNG';
      if (token === 'application/pdf') return 'PDF';
      return token.startsWith('.') ? token.slice(1).toUpperCase() : token;
    })
  );
  return new Intl.ListFormat('en', { type: 'disjunction' }).format(labels);
}

function normalize(accept: readonly string[] = []) {
  return accept.map(token => token.trim().toLowerCase()).filter(Boolean);
}

export function getFileHint({ accept, maxBytes }: FileValidationOptions) {
  const format = describeFormats(normalize(accept)) || 'Any file type';
  return maxBytes === undefined
    ? format
    : `${format} · Up to ${formatByteSize(maxBytes)} per file`;
}

function matches(file: File, token: string) {
  if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
  const type = file.type.toLowerCase();
  return token.endsWith('/*')
    ? type.startsWith(token.slice(0, -1))
    : type === token;
}

// Distinguish repeated rejections of the same filename in a controlled list.
let nextRejection = 0;

export function validateFiles(
  files: readonly File[],
  options: FileValidationOptions = {}
): FilePickResult {
  const accept = normalize(options.accept);
  const seen = new Set(options.existingNames?.map(name => name.toLowerCase()));
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];

  function reason(file: File) {
    if (options.multiple === false && accepted.length)
      return `${file.name} was skipped. Choose one file at a time.`;
    if (accept.length && !accept.some(token => matches(file, token))) {
      const formats = describeFormats(accept);
      return `${file.name} is not a ${formats} file.`;
    }
    if (options.maxBytes !== undefined && file.size > options.maxBytes) {
      return `${file.name} is ${formatByteSize(file.size)}. Choose a file of ${formatByteSize(options.maxBytes)} or less.`;
    }
    if (!options.allowDuplicates && seen.has(file.name.toLowerCase()))
      return `${file.name} is already in the queue.`;
    const error = options.validate?.(file);
    return error ? `${file.name}: ${error}` : null;
  }

  for (const file of files) {
    const error = reason(file);
    if (error) {
      rejected.push({
        id: `rejection-${++nextRejection}`,
        name: file.name,
        size: file.size,
        reason: error
      });
    } else {
      seen.add(file.name.toLowerCase());
      accepted.push(file);
    }
  }

  const parts: string[] = [];
  if (accepted.length)
    parts.push(
      `${COUNTS[accepted.length] ?? accepted.length} ${accepted.length === 1 ? 'file' : 'files'} added.`
    );
  if (rejected.length)
    parts.push(`${COUNTS[rejected.length] ?? rejected.length} rejected.`);
  return { accepted, rejected, summary: parts.join(' ') };
}

export type FileDropOptions = Omit<
  FileValidationOptions,
  'accept' | 'multiple'
> & {
  onPick: (result: FilePickResult) => void;
  onDragChange?: (over: boolean) => void;
};

/** The input supplies accept and multiple. Its FileList is cleared after each pick. */
export function attachFileDropField(
  well: HTMLElement,
  input: HTMLInputElement,
  options: FileDropOptions | (() => FileDropOptions)
): () => void {
  const view = input.ownerDocument.defaultView;
  const current = () => (typeof options === 'function' ? options() : options);
  let depth = 0;

  function pick(files: readonly File[]) {
    if (!files.length || input.matches(':disabled')) return;
    const config = current();
    config.onPick(
      validateFiles(files, {
        ...config,
        accept: input.accept.split(','),
        multiple: input.multiple
      })
    );
  }

  function change() {
    const files = Array.from(input.files ?? []);
    const picker = input;
    picker.value = '';
    pick(files);
  }

  function reset() {
    if (depth) {
      depth = 0;
      well.removeAttribute('data-drag-over');
      current().onDragChange?.(false);
    }
  }

  function drag(event: DragEvent) {
    const data = event.dataTransfer;
    if (!data || (!data.types.includes('Files') && !data.files.length)) return;
    event.preventDefault();
    if (input.matches(':disabled')) {
      data.dropEffect = 'none';
      reset();
    } else if (event.type === 'dragenter') {
      if (++depth === 1) {
        well.setAttribute('data-drag-over', 'true');
        current().onDragChange?.(true);
      }
    } else if (event.type === 'dragover') {
      data.dropEffect = 'copy';
    } else {
      reset();
      pick(Array.from(data.files));
    }
  }

  function leave() {
    if (depth > 1) depth -= 1;
    else reset();
  }

  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') reset();
  }

  input.addEventListener('change', change);
  well.addEventListener('dragenter', drag);
  well.addEventListener('dragover', drag);
  well.addEventListener('drop', drag);
  well.addEventListener('dragleave', leave);
  view?.addEventListener('keydown', escape);
  view?.addEventListener('dragend', reset);
  view?.addEventListener('drop', reset);
  view?.addEventListener('blur', reset);

  return () => {
    input.removeEventListener('change', change);
    well.removeEventListener('dragenter', drag);
    well.removeEventListener('dragover', drag);
    well.removeEventListener('drop', drag);
    well.removeEventListener('dragleave', leave);
    view?.removeEventListener('keydown', escape);
    view?.removeEventListener('dragend', reset);
    view?.removeEventListener('drop', reset);
    view?.removeEventListener('blur', reset);
    reset();
  };
}
