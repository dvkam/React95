export type PersonRef = {
  id: string;
  name: string;
  email: string;
  team: string;
};

export type PermissionLevel = 'Owner' | 'Can edit' | 'Can view';

export type EditablePermission = Exclude<PermissionLevel, 'Owner'>;

export type AccessEntry = {
  person: PersonRef;
  permission: PermissionLevel;
};

export type PresenceState = 'Editing' | 'Viewing' | 'Commenting';

export type PresencePerson = {
  id: string;
  name: string;
  state: PresenceState;
  imageUrl?: string;
};

export type PresenceConnection = 'connected' | 'reconnecting';

export type InviteFailureMode = 'none' | 'partial';

export type InviteBatchResult = {
  nextAccess: AccessEntry[];
  remainingDraft: PersonRef[];
  errorsById: Record<string, string>;
  succeededNames: string[];
  failedNames: string[];
  skippedAlreadyGranted: string[];
};

const ADA_PEREZ: PersonRef = {
  id: 'ada-perez',
  name: 'Ada Perez',
  email: 'ada.perez@example.org',
  team: 'Design'
};

const JO_LIN: PersonRef = {
  id: 'jo-lin',
  name: 'Jo Lin',
  email: 'jo.lin@example.org',
  team: 'Design'
};

const SAM_LEE_DESIGN: PersonRef = {
  id: 'sam-lee-design',
  name: 'Sam Lee',
  email: 'sam.lee@example.org',
  team: 'Design'
};

export const DIRECTORY_PEOPLE: readonly PersonRef[] = [
  ADA_PEREZ,
  {
    id: 'alan-park',
    name: 'Alan Park',
    email: 'alan.park@example.org',
    team: 'Artwork'
  },
  JO_LIN,
  {
    id: 'jun-li',
    name: 'Jun Li',
    email: 'jun.li@example.org',
    team: 'Production'
  },
  SAM_LEE_DESIGN,
  {
    id: 'sam-lee-legal',
    name: 'Sam Lee',
    email: 'sam.lee.legal@example.org',
    team: 'Legal'
  },
  {
    id: 'sam-bell',
    name: 'Sam Bell',
    email: 'sam.bell@example.org',
    team: 'Accounts'
  },
  {
    id: 'sara-chen',
    name: 'Sara Chen',
    email: 'sara.chen@example.org',
    team: 'Print Ops'
  },
  {
    id: 'marta-nowak',
    name: 'Marta Nowak',
    email: 'marta.nowak@example.org',
    team: 'QA'
  },
  {
    id: 'omar-farouk',
    name: 'Omar Farouk',
    email: 'omar.farouk@example.org',
    team: 'Security'
  }
];

export const INITIAL_ACCESS: readonly AccessEntry[] = [
  {
    person: ADA_PEREZ,
    permission: 'Owner'
  },
  {
    person: SAM_LEE_DESIGN,
    permission: 'Can edit'
  }
];

export const INITIAL_DRAFT_RECIPIENTS: readonly PersonRef[] = [JO_LIN];

export const INITIAL_PRESENCE_PEOPLE: readonly PresencePerson[] = [
  {
    id: 'ada-perez',
    name: 'Ada Perez',
    state: 'Editing'
  },
  {
    id: 'jo-lin',
    name: 'Jo Lin',
    state: 'Viewing',
    imageUrl: 'invalid://avatar-unavailable/jo-lin.png'
  },
  {
    id: 'alan-park',
    name: 'Alan Park',
    state: 'Viewing'
  },
  {
    id: 'jun-li',
    name: 'Jun Li',
    state: 'Commenting'
  },
  {
    id: 'sara-chen',
    name: 'Sara Chen',
    state: 'Viewing'
  }
];

export const INITIAL_LAST_UPDATED = '14:22';

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function getPresenceGlyph(state: PresenceState): string {
  switch (state) {
    case 'Editing':
      return '●';
    case 'Viewing':
      return '○';
    case 'Commenting':
      return '◆';
  }
}

export function filterDirectory(
  query: string,
  directory: readonly PersonRef[] = DIRECTORY_PEOPLE
): PersonRef[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return [...directory];
  }
  return directory.filter(person => {
    const haystack =
      `${person.name} ${person.email} ${person.team}`.toLowerCase();
    return haystack.includes(trimmed);
  });
}

export function isLatestDirectoryResponse(
  requestId: number,
  latestRequestId: number
): boolean {
  return requestId === latestRequestId;
}

export function addPersonToken(
  current: readonly PersonRef[],
  person: PersonRef,
  existingIds: ReadonlySet<string>
): { next: PersonRef[]; status: 'added' | 'already-added' } {
  if (
    existingIds.has(person.id) ||
    current.some(item => item.id === person.id)
  ) {
    return { next: [...current], status: 'already-added' };
  }
  return { next: [...current, person], status: 'added' };
}

export function removePersonToken(
  current: readonly PersonRef[],
  id: string
): { next: PersonRef[]; removedIndex: number } {
  const removedIndex = current.findIndex(item => item.id === id);
  if (removedIndex === -1) {
    return { next: [...current], removedIndex: -1 };
  }
  return {
    next: current.filter(item => item.id !== id),
    removedIndex
  };
}

export function settleInviteBatch(params: {
  draft: readonly PersonRef[];
  currentAccess: readonly AccessEntry[];
  permission: EditablePermission;
  failureMode: InviteFailureMode;
  failingIds?: ReadonlySet<string>;
}): InviteBatchResult {
  const { draft, currentAccess, permission, failureMode, failingIds } = params;
  const existingIds = new Set(currentAccess.map(entry => entry.person.id));
  const nextAccess = [...currentAccess];
  const remainingDraft: PersonRef[] = [];
  const errorsById: Record<string, string> = {};
  const succeededNames: string[] = [];
  const failedNames: string[] = [];
  const skippedAlreadyGranted: string[] = [];

  const sendable = draft.filter(person => {
    if (existingIds.has(person.id)) {
      skippedAlreadyGranted.push(person.name);
      return false;
    }
    return true;
  });

  const explicitFailures = new Set<string>(failingIds ?? []);
  if (
    failureMode === 'partial' &&
    explicitFailures.size === 0 &&
    sendable.length > 0
  ) {
    const fallbackTarget = sendable[sendable.length - 1];
    if (fallbackTarget) {
      explicitFailures.add(fallbackTarget.id);
    }
  }

  for (const person of sendable) {
    if (explicitFailures.has(person.id)) {
      remainingDraft.push(person);
      errorsById[person.id] =
        `Could not deliver invite to ${person.email}. Retry or remove.`;
      failedNames.push(person.name);
    } else {
      nextAccess.push({ person, permission });
      existingIds.add(person.id);
      succeededNames.push(person.name);
    }
  }

  return {
    nextAccess,
    remainingDraft,
    errorsById,
    succeededNames,
    failedNames,
    skippedAlreadyGranted
  };
}

export function applyPermissionChange(
  currentAccess: readonly AccessEntry[],
  personId: string,
  nextPermission: EditablePermission
): AccessEntry[] {
  return currentAccess.map(entry => {
    if (entry.person.id !== personId || entry.permission === 'Owner') {
      return entry;
    }
    return { ...entry, permission: nextPermission };
  });
}

export function removeAccessEntry(
  currentAccess: readonly AccessEntry[],
  personId: string
): AccessEntry[] {
  return currentAccess.filter(
    entry => entry.person.id !== personId || entry.permission === 'Owner'
  );
}
