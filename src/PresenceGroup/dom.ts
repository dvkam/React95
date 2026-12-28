import {
  createControlElements,
  keyedRows,
  setText
} from '../common/controlElements';
import { attribute, frame, type NativeStyle } from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import {
  getRoster,
  initials,
  observeRoster,
  PRESENCE_GROUP_CLASS_NAME,
  presenceGlyph,
  refreshPresence,
  type PresenceGroupOptions as RosterOptions,
  type PresencePerson
} from './core';

export type {
  PresenceConnection,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './core';

export type PresenceGroupOptions = RosterOptions & {
  className?: string;
  style?: NativeStyle;
};

export function mountPresenceGroup(
  element: HTMLElement,
  options: PresenceGroupOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const root = el('div');
  const label = el('strong');
  const message = el('span');
  const list = el('ul');
  const disclosure = button('');
  const refresh = button('Refresh');
  const status = el('span');
  root.role = 'region';
  root.tabIndex = -1;
  list.id = generatedId('roster');
  attribute(disclosure, 'aria-controls', list.id);
  attribute(refresh, 'aria-label', 'Refresh presence');
  refresh.dataset['refresh'] = '';
  status.role = 'status';
  status.ariaAtomic = 'true';
  root.append(label, message, list, disclosure, refresh, status);
  element.append(root);

  let current = options;
  let capacity = Infinity;
  let expanded = false;
  let visible = 0;
  let disconnect: (() => void) | undefined;
  let revision: object | null = {};

  function entry() {
    const row = el('li');
    const avatar = el('span', 'kit95-presence-group__avatar');
    avatar.ariaHidden = 'true';
    const name = el('bdi');
    const activity = el('span');
    const glyph = el('span');
    glyph.ariaHidden = 'true';
    row.append(avatar, name, activity);
    let url: string | undefined;
    let state: PresencePerson['state'] | undefined;
    function releaseImage() {
      const image = avatar.querySelector('img');
      if (image) image.onerror = null;
    }
    function update(person: PresencePerson, index: number) {
      row.hidden = index >= visible;
      setText(name, person.name);
      if (state !== person.state) {
        state = person.state;
        setText(glyph, presenceGlyph[state] + ' ');
        activity.replaceChildren(glyph, state);
      }
      if (person.imageUrl !== url) releaseImage();
      if (person.imageUrl && person.imageUrl !== url) {
        const image = el('img');
        image.alt = '';
        image.onerror = () => {
          image.onerror = null;
          setText(avatar, initials(name.textContent));
        };
        avatar.replaceChildren(image);
        image.src = person.imageUrl;
      } else if (!person.imageUrl || !avatar.firstElementChild) {
        setText(avatar, initials(person.name));
      }
      url = person.imageUrl;
    }
    return { row, update, destroy: releaseImage };
  }

  const rows = keyedRows<PresencePerson>(list, person => person.id, entry);

  function render() {
    if (!revision) return;
    const view = getRoster(current, expanded, capacity);
    expanded = view.expanded;
    attribute(root, 'aria-label', view.label);
    setText(label, view.label);
    attribute(list, 'aria-label', `${view.label} roster`);
    list.hidden = view.reconnecting || !current.people.length;
    message.hidden = !list.hidden;
    if (view.reconnecting) {
      message.replaceChildren(
        el('b', '', 'Status unknown'),
        ` · Last confirmed ${current.lastUpdated}`
      );
    } else {
      setText(message, list.hidden ? view.emptyMessage : '');
    }
    list.toggleAttribute('data-expanded', expanded);
    list.toggleAttribute(
      'data-limited',
      current.people.length > view.entries.length
    );
    visible = view.visible;
    rows(view.entries);
    const transferFocus =
      (!view.overflow && disclosure.matches(':focus')) ||
      (!current.onRefresh && refresh.matches(':focus'));
    disclosure.hidden = !view.overflow;
    setText(disclosure, view.disclosure);
    attribute(disclosure, 'aria-expanded', expanded);
    refresh.hidden = !current.onRefresh;
    if (transferFocus) root.focus();
  }

  function update(next: PresenceGroupOptions) {
    if (!revision) return;
    const version = {};
    revision = version;
    disconnect?.();
    current = next;
    frame(root, PRESENCE_GROUP_CLASS_NAME, next);
    render();
    if (!expanded && version === revision) {
      const stop = observeRoster(root, nextCapacity => {
        if (nextCapacity === capacity) return;
        capacity = nextCapacity;
        render();
      });
      // Measuring can return focus to the region and trigger a new update.
      if (version === revision) disconnect = stop;
      else stop?.();
    }
  }

  disclosure.onclick = () => {
    expanded = !expanded;
    update(current);
  };
  refresh.onclick = () => setText(status, refreshPresence(current));
  update(options);

  return {
    update,
    destroy() {
      revision = null;
      disconnect?.();
      disclosure.onclick = null;
      refresh.onclick = null;
      rows([]);
      root.remove();
    }
  };
}
