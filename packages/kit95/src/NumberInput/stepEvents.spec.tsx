import { fireEvent, render, within } from '@testing-library/react';
import { createApp, h, nextTick } from 'vue';

import { NumberInput } from './NumberInput';
import { NumberInput as VueNumberInput } from './vue';

const field = { name: 'copies', step: 2, min: 0, max: 5 };

function mount(framework: 'React' | 'Vue', controlled: boolean) {
  const events: string[] = [];
  const onChange = (value: number) => events.push(`commit ${value}`);
  const update = vi.fn();
  const onInput = vi.fn();
  const form = document.createElement('form');
  document.body.append(form);
  function mountReact() {
    return render(
      <div onInput={onInput}>
        <NumberInput
          {...field}
          {...(controlled ? { value: 2 } : { defaultValue: 2 })}
          onChange={onChange}
        />
      </div>,
      { container: form }
    ).unmount;
  }
  function mountVue() {
    const app = createApp({
      render: () =>
        h(VueNumberInput, {
          ...field,
          ...(controlled ? { modelValue: 2 } : { defaultValue: 2 }),
          'onUpdate:modelValue': update,
          onInput,
          onChange
        })
    });
    app.mount(form);
    return () => app.unmount();
  }
  const unmount = framework === 'React' ? mountReact() : mountVue();
  const destroy = () => {
    if (!form.isConnected) return;
    unmount();
    form.remove();
  };
  onTestFinished(destroy);

  const up = within(form).getByRole('button', { name: 'Increment' });
  const input = within(form).getByRole<HTMLInputElement>('spinbutton');
  for (const type of ['input', 'change']) {
    form.addEventListener(type, event => {
      if (event.target === input) {
        const value = new FormData(form).get('copies');
        events.push(`${type} ${typeof value === 'string' ? value : 'missing'}`);
      }
    });
  }
  return { form, input, up, events, onInput, update, destroy };
}

describe.each(['React', 'Vue'] as const)('%s NumberInput steps', framework => {
  it('lets the form read the new value before the step callback', async () => {
    const { input, up, events, onInput, update } = mount(framework, false);
    fireEvent.click(up);
    await nextTick();
    expect(events).toEqual(['input 4', 'change 4', 'commit 4']);
    expect(input).toHaveValue(4);
    expect(onInput).toHaveBeenCalledOnce();
    expect(update.mock.calls).toEqual(framework === 'Vue' ? [[4]] : []);

    events.length = 0;
    fireEvent.click(up);
    await nextTick();
    expect(events).toEqual(['commit 4']);
    expect(onInput).toHaveBeenCalledOnce();
  });

  it('reports the proposed value once when a controlled field declines the step', async () => {
    const { input, events, onInput, update } = mount(framework, true);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await nextTick();
    expect(events).toEqual(['input 0', 'change 0', 'commit 0']);
    expect(input).toHaveValue(2);
    expect(onInput).toHaveBeenCalledOnce();
    expect(update.mock.calls).toEqual(framework === 'Vue' ? [[0]] : []);
  });

  it('honors canceled clicks and keeps the callback if a form stops propagation', () => {
    const { input, form, up, events } = mount(framework, true);
    form.addEventListener('click', event => event.preventDefault(), {
      capture: true,
      once: true
    });
    fireEvent.click(up);
    expect(events).toEqual([]);
    input.addEventListener('input', event => event.stopPropagation());
    fireEvent.click(up);
    expect(events).toEqual(['change 4', 'commit 4']);
    expect(input).toHaveValue(2);
  });

  it.each([false, true])(
    'honors a reset during input, canceled=%s',
    async cancel => {
      const { input, form, up } = mount(framework, false);
      fireEvent.click(up);
      await nextTick();
      expect(input).toHaveValue(4);
      input.max = '9';
      if (cancel)
        form.addEventListener('reset', event => event.preventDefault());
      form.addEventListener('input', () => form.reset());
      fireEvent.click(up);
      const expected = cancel ? 6 : 2;
      expect(input).toHaveValue(expected);
      await nextTick();
      expect(new FormData(form).get('copies')).toBe(String(expected));
      expect(input).toHaveValue(expected);
    }
  );

  it('reports an edit made inside a step listener', async () => {
    const { input, up, events, update } = mount(framework, true);
    input.addEventListener(
      'input',
      () => fireEvent.input(input, { target: { value: '3' } }),
      { once: true }
    );
    fireEvent.click(up);
    await nextTick();
    const changes = events.filter(event => event.startsWith('commit'));
    expect(changes).toEqual(
      framework === 'Vue' ? ['commit 4'] : ['commit 3', 'commit 4']
    );
    expect(update.mock.calls).toEqual(framework === 'Vue' ? [[3], [4]] : []);
    expect(input).toHaveValue(2);
  });

  it('skips the callback if a form listener unmounts the field', () => {
    const { form, up, events, destroy } = mount(framework, false);
    form.addEventListener('input', destroy);
    fireEvent.click(up);
    expect(events).toEqual(['input 4']);
  });
});
