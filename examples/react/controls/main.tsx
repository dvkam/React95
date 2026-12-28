import { FilterBar } from 'kit95/filter-bar/react';
import { NumberInput } from 'kit95/number-input/react';
import { PresenceGroup } from 'kit95/presence-group/react';
import { Tab, TabBody, Tabs } from 'kit95/tabs/react';
import { TokenField } from 'kit95/token-field/react';
import { VersionCompare } from 'kit95/version-compare/react';
import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

import 'kit95/themes/original.css';
import 'kit95/button-default.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import 'kit95/presence-group.css';
import 'kit95/token-field.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';
import '../../shared/artwork.css';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';
import { copies, printTabs } from '../../shared/print';

function Artwork() {
  const [tab, setTab] = useState('general');
  const [visible, setVisible] = useState(true);
  const [owner, setOwner] = useState('Me');
  const [reveal, setReveal] = useState(50);
  const [alone, setAlone] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [query, setQuery] = useState('');
  const suggestions = useMemo(() => search(query), [query]);
  const presence = useMemo(() => roster(alone, setAlone), [alone]);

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
          <h2>People</h2>
          <PresenceGroup {...presence} />
          <TokenField
            value={people}
            query={query}
            suggestions={suggestions}
            onChange={setPeople}
            onQueryChange={setQuery}
          />
          <h2>Print settings</h2>
          <Tabs aria-label='Print settings' value={tab} onChange={setTab}>
            {printTabs.map(item => (
              <Tab
                key={item.value}
                id={`tab-${item.value}`}
                value={item.value}
                disabled={item.disabled}
                aria-controls={`panel-${item.value}`}
              >
                {item.label}
              </Tab>
            ))}
          </Tabs>
          {printTabs.map(item => (
            <TabBody
              key={item.value}
              role='tabpanel'
              tabIndex={0}
              id={`panel-${item.value}`}
              aria-labelledby={`tab-${item.value}`}
              hidden={tab !== item.value}
            >
              {item.panel}
            </TabBody>
          ))}
          <form className='copies' method='dialog'>
            <label htmlFor='copies'>Copies</label>
            <NumberInput {...copies} />
            <button type='reset' className='kit95-button'>
              Reset
            </button>
          </form>
        </section>
      )}
    </>
  );
}

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');
createRoot(target).render(<Artwork />);
