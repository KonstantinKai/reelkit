import { defineComponent, h, type Component, type PropType } from 'vue';
import { createOverlayIcons, kIconX } from '@reelkit/vue';

type MyIconKey = 'close';

const { provideIcons, useIcon } = createOverlayIcons<MyIconKey>({
  close: { glyph: kIconX, size: 24 },
});

export const CloseButton = defineComponent({
  props: { icon: Object as PropType<Component> },
  emits: ['close'],
  setup(props, { emit }) {
    const icon = useIcon();
    return () =>
      h('button', { 'aria-label': 'Close', onClick: () => emit('close') }, [
        icon('close', props.icon),
      ]);
  },
});

export const MyOverlay = defineComponent({
  props: {
    icons: Object as PropType<Partial<Record<MyIconKey, Component>>>,
  },
  setup(props, { slots }) {
    provideIcons(() => props.icons);
    return () => h('div', { role: 'dialog', 'aria-modal': 'true' }, slots.default?.());
  },
});
