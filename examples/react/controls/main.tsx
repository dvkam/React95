import { FilterBar } from 'kit95/filter-bar/react';
import { VersionCompare } from 'kit95/version-compare/react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import 'kit95/themes/original.css';
import 'kit95/button.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import '../../shared/artwork.css';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';

function Artwork() {
  const [visible, setVisible] = useState(true);
  const [owner, setOwner] = useState('Me');
  const [reveal, setReveal] = useState(50);

  return (
    <>
      <button
        className='kit95-button'
        type='button'
        onClick={() => setVisible(!visible)}
      >
        {visible ? 'Hide controls' : 'Show controls'}
      </button>
      {visible && (
        <section>
          <h2>Files</h2>
          <FilterBar {...fileFilters(owner, setOwner)} />
          <p className='files'>{fileNames(owner)}</p>
          <h2>Pinned preview of ticket.svg</h2>
          <VersionCompare
            {...revisions}
            reveal={reveal}
            onRevealChange={setReveal}
          />
        </section>
      )}
    </>
  );
}

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');
createRoot(target).render(<Artwork />);
