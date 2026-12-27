import { attachFileDropField } from 'kit95/file-drop-field/core';
import {
  createTransferQueue,
  getAvailableActions,
  getBatchSummary,
  getPercent,
  getPhaseStatusText
} from 'kit95/transfer-queue/core';

const picker = document.getElementById('picker');
const list = document.getElementById('queue');
const errors = document.getElementById('errors');
const status = document.getElementById('status');
const template = document.getElementById('row');
const queue = createTransferQueue([
  { id: 'one', attemptId: 1, name: 'cover.png', phase: 'complete' },
  { id: 'two', attemptId: 1, name: 'proof.pdf', phase: 'complete' },
  {
    id: 'three',
    attemptId: 1,
    name: 'map.png',
    phase: 'failed',
    total: 100,
    sent: 38,
    error: 'Connection lost. Check your connection.'
  }
]);

function announce(message) {
  status.replaceChildren(message);
}

function summary() {
  const batch = getBatchSummary(queue.getSnapshot());
  return `${batch.primaryText}. ${batch.secondaryText}.`;
}

// The timer stands in for a transport. Only the name and size reach the queue.
let notification;
function start(id) {
  const attempt = queue.start(id);
  if (!attempt) return;
  const total = attempt.item.size ?? attempt.item.total ?? 100;
  let step = 0;
  const timer = setInterval(() => {
    step++;
    if (step <= 3) {
      attempt.report({
        type: 'progress',
        sent: Math.round((total * step) / 4),
        total
      });
    } else if (step === 4) {
      attempt.report({ type: 'processing', total });
    } else {
      clearInterval(timer);
      if (attempt.report({ type: 'complete' })) {
        clearTimeout(notification);
        notification = setTimeout(() => announce(summary()), 80);
      }
    }
  }, 400);
  attempt.signal.addEventListener('abort', () => clearInterval(timer), {
    once: true
  });
}

function addRow(item) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.querySelector('[data-name]').textContent = item.name;
  row
    .querySelector('progress')
    .setAttribute('aria-label', `Upload progress for ${item.name}`);
  const meter = row.querySelector('.kit95-transfer-queue__meter');
  for (let i = 0; i < 8; i++) meter.append(document.createElement('span'));
  list.append(row);
  return row;
}

const rows = new Map();
function render() {
  const items = queue.getSnapshot();
  const ids = new Set(items.map(item => item.id));
  for (const [id, { row }] of rows) {
    if (!ids.has(id)) {
      row.remove();
      rows.delete(id);
    }
  }
  for (const item of items) {
    const previous = rows.get(item.id);
    if (previous?.item === item) continue;
    const row = previous?.row ?? addRow(item);
    rows.set(item.id, { row, item });
    const progress = row.querySelector('progress');
    const percent = getPercent(item);
    if (percent === null) progress.removeAttribute('value');
    else progress.value = percent;
    const meter = row.querySelector('.kit95-transfer-queue__meter');
    [...meter.children].forEach((segment, index) =>
      segment.toggleAttribute(
        'data-filled',
        index < Math.round((percent * 8) / 100)
      )
    );
    meter.nextElementSibling.textContent =
      percent === null ? '…' : percent + '%';
    row.querySelector('[data-state]').textContent = [
      getPhaseStatusText(item),
      item.error
    ]
      .filter(Boolean)
      .join('. ');
    if (row.dataset.phase === item.phase) continue;
    row.dataset.phase = item.phase;
    const actions = row.querySelector('.kit95-transfer-queue__actions');
    const focused = actions.contains(document.activeElement);
    actions.replaceChildren();
    for (const action of getAvailableActions(item)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = action;
      button.textContent = action[0].toUpperCase() + action.slice(1);
      button.setAttribute('aria-label', button.textContent + ' ' + item.name);
      button.onclick = () => {
        if (action === 'retry') start(item.id);
        else if (action === 'cancel') queue.cancel(item.id);
        else if (action === 'remove') {
          const buttons = Array.from(list.querySelectorAll('button')).filter(
            other => !row.contains(other)
          );
          const next = buttons.find(
            other =>
              button.compareDocumentPosition(other) &
              Node.DOCUMENT_POSITION_FOLLOWING
          );
          const restore = document.activeElement === button;
          queue.remove(item.id);
          if (restore) (next ?? buttons.at(-1) ?? picker).focus();
        }
        announce(summary());
      };
      actions.append(button);
    }
    if (focused) row.querySelector('[data-name]').focus();
  }
}

queue.subscribe(render);
render();
announce(summary());

attachFileDropField(document.getElementById('well'), picker, () => ({
  existingNames: queue.getSnapshot().map(item => item.name),
  maxBytes: 10 * 1024 ** 2,
  onDragChange(over) {
    document.getElementById('instruction').textContent = over
      ? 'Release to add files'
      : 'Drop files here';
  },
  onPick({ accepted, rejected, summary }) {
    for (const error of rejected) {
      const row = document.createElement('li');
      const message = document.createElement('bdi');
      message.textContent = error.reason;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Dismiss';
      button.setAttribute('aria-label', 'Dismiss ' + error.name);
      button.onclick = () => {
        const next = row.nextElementSibling ?? row.previousElementSibling;
        const restore = document.activeElement === button;
        row.remove();
        if (restore) (next?.querySelector('button') ?? picker).focus();
      };
      row.append(message, button);
      errors.append(row);
    }
    for (const item of queue.enqueue(accepted)) start(item.id);
    announce(summary);
  }
}));

// Leave the native picker visible if the module fails to load.
document.getElementById('field').classList.add('kit95-file-drop-field');
document.getElementById('instruction').hidden = false;
document.getElementById('browse').hidden = false;
picker.setAttribute('aria-labelledby', 'label browse');
list.parentElement.hidden = false;
