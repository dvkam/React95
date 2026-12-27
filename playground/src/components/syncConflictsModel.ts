export type FilterField = 'state' | 'owner' | 'type';
export type FilterOperator = 'is' | 'is_not';

export type FilterCriterion = {
  id: string;
  field: FilterField;
  operator: FilterOperator;
  value: string;
  label: string;
  ariaLabel: string;
};

export type ConflictResolutionChoice =
  | 'keep_local'
  | 'keep_shared'
  | 'keep_both';

export type RevisionPreview = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type RevisionInfo = {
  revisionId: string;
  author: string;
  timestamp: string;
  sizeLabel: string;
  versionLabel: string;
  summary: string;
  preview?: RevisionPreview;
};

export type ConflictFile = {
  id: string;
  name: string;
  copyBothName: string;
  owner: string;
  kind: 'image' | 'document';
  state: 'needs_decision' | 'resolved';
  local: RevisionInfo;
  shared: RevisionInfo;
  changeDescription: string;
  resolvedOutcome?: string;
  staleNotice?: string;
};

export type DraftDecision = {
  fileId: string;
  localRevisionId: string;
  sharedRevisionId: string;
  choice: ConflictResolutionChoice;
};

export type CommitResult = {
  committedIds: string[];
  staleIds: string[];
  nextFiles: ConflictFile[];
  nextDrafts: Record<string, DraftDecision>;
};

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const POSTER_LOCAL_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <rect width="640" height="480" fill="#d8e8dc"/>
  <rect x="28" y="28" width="584" height="424" fill="#ffffff" stroke="#000000" stroke-width="4"/>
  <rect x="52" y="52" width="128" height="44" fill="#000080"/>
  <text x="116" y="81" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">KIT95</text>
  <text x="52" y="168" fill="#111111" font-family="sans-serif" font-size="44" font-weight="700">Summer offers</text>
  <text x="52" y="216" fill="#333333" font-family="sans-serif" font-size="24">Print edition · 12 Jul 2026</text>
  <rect x="52" y="274" width="220" height="110" fill="#f4f1c8" stroke="#000000" stroke-width="3"/>
  <text x="162" y="344" fill="#111111" font-family="sans-serif" font-size="48" font-weight="700" text-anchor="middle">10 EUR</text>
  <text x="52" y="424" fill="#444444" font-family="sans-serif" font-size="18">My copy · v4 · 14:26 CET</text>
</svg>
`);

export const POSTER_SHARED_V7_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <rect width="640" height="480" fill="#e6dce8"/>
  <rect x="28" y="28" width="584" height="424" fill="#ffffff" stroke="#000000" stroke-width="4"/>
  <rect x="52" y="52" width="128" height="44" fill="#000080"/>
  <text x="116" y="81" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">KIT95</text>
  <rect x="376" y="52" width="208" height="44" fill="#800000"/>
  <text x="480" y="81" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle">NEW PRICE</text>
  <text x="52" y="168" fill="#111111" font-family="sans-serif" font-size="44" font-weight="700">Summer offers</text>
  <text x="52" y="216" fill="#333333" font-family="sans-serif" font-size="24">Print edition</text>
  <rect x="364" y="274" width="220" height="110" fill="#ffd8d8" stroke="#000000" stroke-width="3"/>
  <text x="474" y="344" fill="#800000" font-family="sans-serif" font-size="48" font-weight="700" text-anchor="middle">12 EUR</text>
  <text x="52" y="424" fill="#444444" font-family="sans-serif" font-size="18">Shared copy · v7 · 14:21 CET</text>
</svg>
`);

export const POSTER_SHARED_V8_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <rect width="640" height="480" fill="#e8d8c8"/>
  <rect x="28" y="28" width="584" height="424" fill="#ffffff" stroke="#000000" stroke-width="4"/>
  <rect x="52" y="52" width="128" height="44" fill="#000080"/>
  <text x="116" y="81" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">KIT95</text>
  <rect x="352" y="52" width="232" height="44" fill="#005050"/>
  <text x="468" y="81" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle">UPDATED SHARED</text>
  <text x="52" y="168" fill="#111111" font-family="sans-serif" font-size="44" font-weight="700">Summer offers</text>
  <text x="52" y="216" fill="#333333" font-family="sans-serif" font-size="24">Print edition · Final rate</text>
  <rect x="364" y="274" width="220" height="110" fill="#d8f0ee" stroke="#000000" stroke-width="3"/>
  <text x="474" y="344" fill="#004040" font-family="sans-serif" font-size="48" font-weight="700" text-anchor="middle">14 EUR</text>
  <text x="52" y="424" fill="#444444" font-family="sans-serif" font-size="18">Shared copy · v8 · 14:29 CET</text>
</svg>
`);

export const BANNER_WIDE_LOCAL_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <rect width="640" height="360" fill="#dbe6f4"/>
  <rect x="20" y="20" width="600" height="320" fill="#ffffff" stroke="#000000" stroke-width="4"/>
  <text x="320" y="165" fill="#000080" font-family="sans-serif" font-size="38" font-weight="700" text-anchor="middle">16:9 Header Banner</text>
  <text x="320" y="218" fill="#333333" font-family="sans-serif" font-size="22" text-anchor="middle">640 x 360 px</text>
</svg>
`);

export const BANNER_WIDE_SHARED_SVG = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480">
  <rect width="480" height="480" fill="#f4e6db"/>
  <rect x="20" y="20" width="440" height="440" fill="#ffffff" stroke="#000000" stroke-width="4"/>
  <text x="240" y="220" fill="#800000" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle">1:1 Square Crop</text>
  <text x="240" y="268" fill="#333333" font-family="sans-serif" font-size="22" text-anchor="middle">480 x 480 px</text>
</svg>
`);

export const FILTER_FIELD_LABELS: Record<FilterField, string> = {
  state: 'State',
  owner: 'Owner',
  type: 'Type'
};

export const FILTER_VALUE_OPTIONS: Record<
  FilterField,
  Array<{ value: string; label: string }>
> = {
  state: [
    { value: 'needs_decision', label: 'Needs a decision' },
    { value: 'resolved', label: 'Resolved' }
  ],
  owner: [
    { value: 'Me', label: 'Me' },
    { value: 'Ada Perez', label: 'Ada Perez' },
    { value: 'Sam Lee', label: 'Sam Lee' }
  ],
  type: [
    { value: 'image', label: 'Image' },
    { value: 'document', label: 'Document' }
  ]
};

export function createFilterCriterion(
  field: FilterField,
  operator: FilterOperator,
  value: string
): FilterCriterion {
  const fieldLabel = FILTER_FIELD_LABELS[field];
  const valueLabel =
    FILTER_VALUE_OPTIONS[field].find(opt => opt.value === value)?.label ??
    value;
  const displayValue = operator === 'is_not' ? `Not ${valueLabel}` : valueLabel;
  const label = `${fieldLabel} · ${displayValue}`;
  const ariaLabel = `${fieldLabel}, ${displayValue}, remove filter`;
  return {
    id: `${field}:${operator}:${value}`,
    field,
    operator,
    value,
    label,
    ariaLabel
  };
}

export function createDefaultFilters(): FilterCriterion[] {
  return [createFilterCriterion('state', 'is', 'needs_decision')];
}

export function createInitialConflictFiles(): ConflictFile[] {
  return [
    {
      id: 'poster',
      name: 'poster.png',
      copyBothName: 'poster (2).png',
      owner: 'Me',
      kind: 'image',
      state: 'needs_decision',
      local: {
        revisionId: 'rev-local-p4',
        author: 'Me',
        timestamp: '14:26 CET',
        sizeLabel: '22 KB',
        versionLabel: 'v4',
        summary: 'Keeps the 10 EUR price and 12 Jul 2026 print date.',
        preview: {
          src: POSTER_LOCAL_SVG,
          alt: 'My copy of poster.png showing Summer offers at 10 EUR with date 12 Jul 2026',
          width: 640,
          height: 480
        }
      },
      shared: {
        revisionId: 'rev-shared-p7',
        author: 'Ada Perez',
        timestamp: '14:21 CET',
        sizeLabel: '28 KB',
        versionLabel: 'v7',
        summary: 'Adds NEW PRICE badge, changes price to 12 EUR, removes date.',
        preview: {
          src: POSTER_SHARED_V7_SVG,
          alt: 'Shared copy of poster.png showing NEW PRICE 12 EUR without date',
          width: 640,
          height: 480
        }
      },
      changeDescription:
        'Shared copy changes the price from 10 EUR to 12 EUR and removes the date.'
    },
    {
      id: 'budget',
      name: 'budget.xlsx',
      copyBothName: 'budget (2).xlsx',
      owner: 'Ada Perez',
      kind: 'document',
      state: 'needs_decision',
      local: {
        revisionId: 'rev-local-b14',
        author: 'Me',
        timestamp: '2026-12-27 14:18 CET',
        sizeLabel: '48 KB',
        versionLabel: 'v14',
        summary:
          'Q1 print run raised to 2,400 EUR; shipping line unchanged at 320 EUR.'
      },
      shared: {
        revisionId: 'rev-shared-b15',
        author: 'Ada Perez',
        timestamp: '2026-12-27 14:12 CET',
        sizeLabel: '52 KB',
        versionLabel: 'v15',
        summary:
          'Q1 print run stays at 2,100 EUR; adds 140 EUR courier surcharge and tax formula.'
      },
      changeDescription:
        'My copy raises the Q1 print run to 2,400 EUR. Shared copy keeps 2,100 EUR and adds a 140 EUR courier surcharge.'
    },
    {
      id: 'banner',
      name: 'banner-wide.png',
      copyBothName: 'banner-wide (2).png',
      owner: 'Me',
      kind: 'image',
      state: 'resolved',
      local: {
        revisionId: 'rev-local-w2',
        author: 'Me',
        timestamp: '13:45 CET',
        sizeLabel: '34 KB',
        versionLabel: 'v2',
        summary: 'Widescreen 16:9 header banner (640 x 360).',
        preview: {
          src: BANNER_WIDE_LOCAL_SVG,
          alt: 'My copy of banner-wide.png in 16:9 widescreen format (640 by 360 pixels)',
          width: 640,
          height: 360
        }
      },
      shared: {
        revisionId: 'rev-shared-w3',
        author: 'Sam Lee',
        timestamp: '13:40 CET',
        sizeLabel: '31 KB',
        versionLabel: 'v3',
        summary: 'Square 1:1 crop for feed cards (480 x 480).',
        preview: {
          src: BANNER_WIDE_SHARED_SVG,
          alt: 'Shared copy of banner-wide.png in 1:1 square format (480 by 480 pixels)',
          width: 480,
          height: 480
        }
      },
      changeDescription:
        'Aspect ratios differ: my copy is 640 x 360 (16:9) and shared copy is 480 x 480 (1:1).',
      resolvedOutcome:
        'Keep shared banner-wide.png and save my copy as banner-wide (2).png'
    },
    {
      id: 'release-notes',
      name: 'release-notes.md',
      copyBothName: 'release-notes (2).md',
      owner: 'Sam Lee',
      kind: 'document',
      state: 'resolved',
      local: {
        revisionId: 'rev-local-r3',
        author: 'Me',
        timestamp: '2026-12-27 11:05 CET',
        sizeLabel: '6 KB',
        versionLabel: 'v3',
        summary: 'Adds section on offline sync recovery.'
      },
      shared: {
        revisionId: 'rev-shared-r4',
        author: 'Sam Lee',
        timestamp: '2026-12-27 11:02 CET',
        sizeLabel: '7 KB',
        versionLabel: 'v4',
        summary: 'Corrects date header and links changelog.'
      },
      changeDescription:
        'My copy adds offline sync recovery notes; shared copy corrects the date header.',
      resolvedOutcome: 'Keep shared release-notes.md (v4, 7 KB)'
    }
  ];
}

export function createStalePosterSharedRevision(): {
  shared: RevisionInfo;
  changeDescription: string;
} {
  return {
    shared: {
      revisionId: 'rev-shared-p8',
      author: 'Ada Perez',
      timestamp: '14:29 CET',
      sizeLabel: '29 KB',
      versionLabel: 'v8',
      summary: 'Updates price to 14 EUR and marks final print rate.',
      preview: {
        src: POSTER_SHARED_V8_SVG,
        alt: 'Updated shared copy of poster.png showing 14 EUR final rate',
        width: 640,
        height: 480
      }
    },
    changeDescription:
      'Updated shared copy (v8) raises the price from 10 EUR to 14 EUR and marks it as the final rate.'
  };
}

export function applyFilters(
  files: ConflictFile[],
  filters: FilterCriterion[]
): ConflictFile[] {
  if (filters.length === 0) return files;
  return files.filter(file =>
    filters.every(filter => {
      const actual =
        filter.field === 'state'
          ? file.state
          : filter.field === 'owner'
            ? file.owner
            : file.kind;
      const matches = actual === filter.value;
      return filter.operator === 'is' ? matches : !matches;
    })
  );
}

export function describeDraftOutcome(
  file: ConflictFile,
  choice: ConflictResolutionChoice
): string {
  if (choice === 'keep_local') {
    return `Replace shared ${file.name} with my copy (${file.local.versionLabel}, ${file.local.sizeLabel})`;
  }
  if (choice === 'keep_shared') {
    return `Keep shared ${file.name} (${file.shared.versionLabel}, ${file.shared.sizeLabel}) and discard my copy`;
  }
  return `Keep shared ${file.name} and save my copy as ${file.copyBothName}`;
}

export function commitDraftDecisions(
  files: ConflictFile[],
  drafts: Record<string, DraftDecision>,
  serverOverrides: Record<
    string,
    { shared: RevisionInfo; changeDescription: string }
  >
): CommitResult {
  const committedIds: string[] = [];
  const staleIds: string[] = [];
  const nextDrafts: Record<string, DraftDecision> = { ...drafts };

  const nextFiles = files.map(file => {
    const draft = drafts[file.id];
    if (!draft || file.state !== 'needs_decision') {
      return file;
    }

    const latestServer = serverOverrides[file.id];
    const currentSharedId =
      latestServer?.shared.revisionId ?? file.shared.revisionId;

    if (
      draft.localRevisionId !== file.local.revisionId ||
      draft.sharedRevisionId !== currentSharedId
    ) {
      staleIds.push(file.id);
      delete nextDrafts[file.id];
      return {
        ...file,
        shared: latestServer ? latestServer.shared : file.shared,
        changeDescription: latestServer
          ? latestServer.changeDescription
          : file.changeDescription,
        staleNotice: 'Shared copy changed since you opened it'
      };
    }

    committedIds.push(file.id);
    delete nextDrafts[file.id];
    const { staleNotice: _staleNotice, ...resolvedFile } = file;
    return {
      ...resolvedFile,
      state: 'resolved' as const,
      resolvedOutcome: describeDraftOutcome(file, draft.choice)
    };
  });

  return {
    committedIds,
    staleIds,
    nextFiles,
    nextDrafts
  };
}
