import type { Meta } from '@storybook/react-vite';
import { FileDropField, Window, WindowContent } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/FileDropField',
  component: FileDropField
} satisfies Meta<typeof FileDropField>;

export function MixedBatch() {
  const [names, setNames] = useState<string[]>([]);
  return (
    <Window style={{ width: '100%', maxWidth: 560 }}>
      <WindowContent>
        <FileDropField
          accept={['.png', '.pdf']}
          multiple
          maxBytes={10 * 1024 ** 2}
          existingNames={names}
          onPick={({ accepted }) =>
            setNames(previous => [
              ...previous,
              ...accepted.map(file => file.name)
            ])
          }
        />
        <p>These files stay on your device.</p>
        <ul>
          {names.map(name => (
            <li style={{ overflowWrap: 'anywhere' }} key={name}>
              <bdi>{name}</bdi>
            </li>
          ))}
        </ul>
      </WindowContent>
    </Window>
  );
}

export function Disabled() {
  return <FileDropField disabled onPick={() => {}} />;
}

export function CorrectRejectedFile() {
  const [errors, setErrors] = useState([
    {
      id: 'proof',
      name: 'Proof-for-the-European-edition-of-the-annual-report.pdf',
      size: 14 * 1024 ** 2,
      reason:
        'Proof-for-the-European-edition-of-the-annual-report.pdf is 14 MB. Choose a file of 10 MB or less.'
    }
  ]);
  const [accepted, setAccepted] = useState<string>();
  return (
    <div style={{ maxWidth: 320 }}>
      <FileDropField
        accept={['.pdf']}
        multiple={false}
        maxBytes={10 * 1024 ** 2}
        rejections={errors}
        onDismissRejection={() => setErrors([])}
        onPick={result => {
          setErrors(result.rejected.slice(0, 1));
          setAccepted(result.accepted[0]?.name);
        }}
      />
      {accepted && (
        <p style={{ overflowWrap: 'anywhere' }}>
          Ready to send <bdi>{accepted}</bdi>
        </p>
      )}
    </div>
  );
}
