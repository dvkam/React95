import type { TransferItem } from '../../../internal/renderers/src/TransferQueue/core';
import {
  getContrastRatio,
  getReadableSelectedColors,
  type Theme
} from '../themes';

export type TransferThemeTokens = {
  shellBg: string;
  shellFg: string;
  wellBg: string;
  wellFg: string;
  selectedBg: string;
  selectedFg: string;
  selectedFocusOutline: string;
  focusOutline: string;
  progressFill: string;
  progressBorder: string;
  progressTrackBg: string;
  errorFg: string;
  mutedFg: string;
  borderLight: string;
  borderDark: string;
  borderLightest: string;
  borderDarkest: string;
};

export const DEFAULT_ACCEPT = [
  '.png',
  '.pdf',
  'image/png',
  'application/pdf'
] as const;

export const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;

export function createInitialTransferItems(): TransferItem[] {
  return [
    {
      id: 'tx-cover',
      attemptId: 1,
      name: 'cover.png',
      size: 2_400_000,
      phase: 'complete',
      sent: 2_400_000,
      total: 2_400_000,
      destinationLabel: 'Team / Artwork / cover.png'
    },
    {
      id: 'tx-proof',
      attemptId: 1,
      name: 'proof.pdf',
      size: 4_100_000,
      phase: 'complete',
      sent: 4_100_000,
      total: 4_100_000,
      destinationLabel: 'Team / Artwork / proof.pdf'
    },
    {
      id: 'tx-map',
      attemptId: 1,
      name: 'map.png',
      size: 6_000_000,
      phase: 'failed',
      sent: 2_280_000,
      total: 6_000_000,
      error: 'Connection lost. Check your connection.'
    }
  ];
}

function pickContrastingInk(
  bg: string,
  candidates: readonly string[],
  minRatio: number
): string {
  for (const candidate of candidates) {
    if (getContrastRatio(candidate, bg) >= minRatio) {
      return candidate;
    }
  }
  const whiteRatio = getContrastRatio('#ffffff', bg);
  const blackRatio = getContrastRatio('#000000', bg);
  return whiteRatio >= blackRatio ? '#ffffff' : '#000000';
}

export function getTransferThemeTokens(theme: Theme): TransferThemeTokens {
  const shellBg = theme.material;
  const shellFg = pickContrastingInk(
    shellBg,
    [theme.materialText, theme.canvasText, '#000000', '#ffffff'],
    4.5
  );

  const wellBg = theme.canvas;
  const wellFg = pickContrastingInk(
    wellBg,
    [theme.canvasText, theme.materialText, '#000000', '#ffffff'],
    4.5
  );

  const selected = getReadableSelectedColors(theme);
  const selectedFocusOutline = pickContrastingInk(
    selected.bg,
    [selected.fg, '#ffffff', '#000000'],
    3
  );
  const focusOutline = pickContrastingInk(
    wellBg,
    [theme.materialText, theme.canvasText, '#000000', '#ffffff'],
    3
  );

  const progressFill = pickContrastingInk(
    wellBg,
    [theme.progress, theme.focusSecondary, wellFg, '#ffffff', '#000000'],
    3
  );
  const progressBorder = pickContrastingInk(
    wellBg,
    [progressFill, wellFg, '#ffffff', '#000000'],
    3
  );

  const errorFg = pickContrastingInk(
    wellBg,
    ['#a60000', '#ff8a8a', wellFg],
    4.5
  );

  const mutedFg = pickContrastingInk(
    wellBg,
    [theme.materialTextDisabled, wellFg],
    4.5
  );

  return {
    shellBg,
    shellFg,
    wellBg,
    wellFg,
    selectedBg: selected.bg,
    selectedFg: selected.fg,
    selectedFocusOutline,
    focusOutline,
    progressFill,
    progressBorder,
    progressTrackBg: wellBg,
    errorFg,
    mutedFg,
    borderLight: theme.borderLight,
    borderDark: theme.borderDark,
    borderLightest: theme.borderLightest,
    borderDarkest: theme.borderDarkest
  };
}
