import { createControlElements, setText } from '../common/controlElements';
import {
  getRoster,
  initials,
  observeRoster,
  PRESENCE_GROUP_CLASS_NAME,
  presenceGlyph,
  refreshPresence,
  type PresenceGroupOptions,
  type PresencePerson
} from './core';

export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './core';

let nextId = 0;

export function mountPresenceGroup(
  element: HTMLElement,
  options: PresenceGroupOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const root = el('div', PRESENCE_GROUP_CLASS_NAME);
  const label = el('strong');
  const message = el('span');
  const list = el('ul');
  const disclosure = button('');
  const refresh = button('Refresh');
  const status = el('span');
  root.setAttribute('role', 'region');
  root.tabIndex = -1;
  list.id = `kit95-roster-${++nextId}`;
  disclosure.setAttribute('aria-controls', list.id);
  refresh.setAttribute('aria-label', 'Refresh presence');
  refresh.dataset['refresh'] = '';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  root.append(label, message, list, disclosure, refresh, status);
  element.append(root);

  let current = options;
  let capacity = Infinity;
  let expanded = false;
  let disconnect: (() => void) | undefined;
  let destroyed = false;

  function entry() {
    const row = el('li');
    const avatar = el('span', 'kit95-presence-group__avatar');
    avatar.setAttribute('aria-hidden', 'true');
    const name = el('bdi');
    const activity = el('span');
    const glyph = el('span');
    glyph.setAttribute('aria-hidden', 'true');
    row.append(avatar, name, activity);
    let url: string | undefined;
    function update(person: PresencePerson) {
      setText(name, person.name);
      setText(glyph, presenceGlyph[person.state] + ' ');
      activity.replaceChildren(glyph, person.state);
      if (person.imageUrl && person.imageUrl !== url) {
        const image = el('img');
        image.alt = '';
        image.onerror = () => {
          if (image.parentNode === avatar)
            setText(avatar, initials(name.textContent));
        };
        avatar.replaceChildren(image);
        image.src = person.imageUrl;
      } else if (!person.imageUrl || !avatar.firstElementChild) {
        setText(avatar, initials(person.name));
      }
      url = person.imageUrl;
    }
    return { row, update };
  }

  const rows = new Map<string, ReturnType<typeof entry>>();

  function render() {
    if (destroyed) return;
    const view = getRoster(current, expanded, capacity);
    expanded = view.expanded;
    root.setAttribute('aria-label', view.label);
    setText(label, view.label);
    list.setAttribute('aria-label', `${view.label} roster`);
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
    const retained = new Set(view.entries.map(person => person.id));
    for (const [id, item] of rows) {
      if (!retained.has(id)) {
        item.row.remove();
        rows.delete(id);
      }
    }
    view.entries.forEach((person, index) => {
      const item = rows.get(person.id) ?? entry();
      rows.set(person.id, item);
      item.update(person);
      item.row.hidden = index >= view.visible;
      const before = list.children.item(index);
      if (before !== item.row) list.insertBefore(item.row, before);
    });
    if (
      (!view.overflow && disclosure.matches(':focus')) ||
      (!current.onRefresh && refresh.matches(':focus'))
    )
      root.focus();
    disclosure.hidden = !view.overflow;
    setText(disclosure, view.disclosure);
    disclosure.setAttribute('aria-expanded', String(expanded));
    refresh.hidden = !current.onRefresh;
  }

  function update(next: PresenceGroupOptions) {
    if (destroyed) return;
    disconnect?.();
    current = next;
    render();
    if (!expanded) {
      disconnect = observeRoster(root, nextCapacity => {
        if (nextCapacity === capacity) return;
        capacity = nextCapacity;
        render();
      });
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
      destroyed = true;
      disconnect?.();
      disclosure.onclick = null;
      refresh.onclick = null;
      rows.clear();
      root.remove();
    }
  };
}
