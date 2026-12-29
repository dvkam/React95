import type { Meta } from '@storybook/react-vite';
import { VersionCompare } from 'kit95';
import { useState } from 'react';

import {
  POSTER_LOCAL_SVG,
  POSTER_SHARED_V7_SVG
} from '../../../../playground/src/components/syncConflictsModel';

export default {
  title: 'Controls/VersionCompare',
  component: VersionCompare
} satisfies Meta<typeof VersionCompare>;

const before = {
  src: POSTER_LOCAL_SVG,
  width: 640,
  height: 480,
  label: 'My copy',
  alt: 'Poster with 10 EUR offer and a print date'
};
const after = {
  src: POSTER_SHARED_V7_SVG,
  width: 640,
  height: 480,
  label: 'Shared copy',
  alt: 'Poster with a 12 EUR offer'
};
const square = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#ffffcd"/><text x="60" y="185" font-size="52">12 EUR</text></svg>')}`;

function Example({
  failed = false,
  rtl = false,
  fitted = false
}: {
  failed?: boolean;
  rtl?: boolean;
  fitted?: boolean;
}) {
  const [reveal, setReveal] = useState(60);
  const [error, setError] = useState(failed);
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ maxWidth: rtl ? 320 : 600 }}>
      <VersionCompare
        before={{ ...before, failed: error }}
        after={
          fitted ? { ...after, src: square, width: 300, height: 300 } : after
        }
        description='The shared poster changes the offer to 12 EUR and removes the date.'
        reveal={reveal}
        onRevealChange={setReveal}
        onRetryPreview={() => setError(false)}
      />
    </div>
  );
}

export const Poster = () => <Example />;
export const RetryPreview = () => <Example failed />;
export const DifferentAspectRatios = () => <Example fitted />;
export const NarrowRightToLeft = () => <Example rtl />;
