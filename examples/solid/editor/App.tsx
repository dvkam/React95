import { enhanceTabs } from 'kit95/tabs/enhance';
import { createEffect, createSignal, For, onCleanup } from 'solid-js';

import { connectEditor, documents } from '../../shared/editor';

function connectForm(files: () => typeof documents, reverse: () => void) {
  let form: HTMLFormElement;
  let disconnect: (() => void) | undefined;
  let commit: (() => void) | undefined;
  createEffect(files, () => {
    if (!disconnect) {
      disconnect = connectEditor(form, enhanceTabs, reverse, afterRender => {
        commit = afterRender;
      });
    } else {
      commit?.();
      commit = undefined;
    }
  });
  onCleanup(() => disconnect?.());
  return (node: HTMLFormElement) => {
    form = node;
  };
}

export default function App() {
  const [files, setFiles] = createSignal(documents);
  const [edited, setEdited] = createSignal('');
  const connect = connectForm(files, () =>
    setFiles(items => items.toReversed())
  );

  return (
    <form ref={connect}>
      <div class='kit95-table-frame'>
        <table class='kit95-table'>
          <caption class='kit95-table-caption'>
            <h1>Print order</h1>
          </caption>
          <thead class='kit95-table-head'>
            <tr class='kit95-table-row'>
              <th class='kit95-table-heading' scope='col'>
                File
              </th>
              <th class='kit95-table-heading' scope='col'>
                Title
              </th>
            </tr>
          </thead>
          <tbody class='kit95-table-body'>
            <For each={files()} keyed={file => file.id}>
              {file => (
                <tr class='kit95-table-row'>
                  <th class='kit95-table-heading' scope='row'>
                    {file().name}
                  </th>
                  <td class='kit95-table-cell'>
                    <input
                      id={file().title}
                      name={file().title}
                      aria-label={file().name + ' title'}
                      onInput={() =>
                        setEdited('Edited ' + file().name + ' title')
                      }
                    />
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <nav class='kit95-tabs' aria-label='Print notes'>
        <div class='kit95-tab-row'>
          <For each={files()} keyed={file => file.id}>
            {file => (
              <a class='kit95-tab' href={'#' + file().panel} id={file().tab}>
                {file().name}
              </a>
            )}
          </For>
        </div>
      </nav>
      <For each={files()} keyed={file => file.id}>
        {file => (
          <section
            class='kit95-tab-body'
            id={file().panel}
            aria-labelledby={file().tab}
          >
            <label for={file().notes}>{file().name} notes</label>
            <input
              id={file().notes}
              name={file().notes}
              onInput={() => setEdited('Edited ' + file().name + ' notes')}
            />
          </section>
        )}
      </For>
      <p hidden data-order>
        <button
          class='kit95-button'
          type='button'
          aria-keyshortcuts='Control+Enter'
        >
          Reverse order
        </button>{' '}
        or press Ctrl+Enter
      </p>
      <output>{edited()}</output>
    </form>
  );
}
