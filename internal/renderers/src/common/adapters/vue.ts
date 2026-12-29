import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  withDirectives,
  type DefineSetupFnComponent,
  type Slots,
  type VNode
} from 'vue';

import type { MountControl, MountedControl } from './control';

export function vueControl<Options>(
  name: string,
  mount: MountControl<Options>,
  allowFallback: boolean | ((host: VNode) => VNode) = false
): DefineSetupFnComponent<{ options: Options }> {
  return defineComponent(
    (props: { options: Options }, { slots }: { slots: Slots }) => {
      // The DOM binding owns the slot after mount. Keep the initial VNodes
      // so subsequent prop updates cannot replace an edited field.
      const fallback =
        allowFallback && (props.options as { hydrate?: boolean }).hydrate
          ? slots['default']
          : undefined;
      let content: VNode[] | undefined;
      const host = shallowRef<HTMLElement>();
      let control: MountedControl<Options> | undefined;
      onMounted(() => {
        if (host.value) control = mount(host.value, props.options);
      });
      watch(
        () => props.options,
        next => control?.update(next),
        { flush: 'post' }
      );
      onBeforeUnmount(() => control?.destroy());
      return () => {
        const node = h(
          'div',
          { ref: host },
          fallback ? (content ??= fallback()) : undefined
        );
        return fallback && typeof allowFallback === 'function'
          ? allowFallback(node)
          : node;
      };
    },
    { name, props: ['options'] }
  );
}

// Vue patches input values while hydrating the slot. These host hooks run
// immediately before and after the child patch, ahead of the DOM binding.
export function keepInputDraft(host: VNode) {
  let restore: (() => void) | undefined;
  return withDirectives(host, [
    [
      {
        created(node: HTMLElement) {
          const field = node.querySelector('input');
          if (!field) return;
          const { value, selectionStart, selectionEnd, selectionDirection } =
            field;
          const files = field.files?.length
            ? Array.from(field.files)
            : undefined;
          restore = () => {
            if (field.value === value || !node.contains(field)) return;
            if (files) {
              // FileList itself is live and is emptied by a value patch.
              const transfer = new DataTransfer();
              for (const file of files) transfer.items.add(file);
              field.files = transfer.files;
            } else field.value = value;
            if (selectionStart !== null && selectionEnd !== null)
              field.setSelectionRange(
                selectionStart,
                selectionEnd,
                selectionDirection ?? 'none'
              );
          };
        },
        beforeMount() {
          restore?.();
          restore = undefined;
        }
      }
    ]
  ]);
}
