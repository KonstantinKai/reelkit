import { Teleport, defineComponent, h, shallowRef, type PropType } from 'vue';
import { useBodyLock, useTeleportTarget, type TeleportTarget } from '@reelkit/vue';

export const MyOverlay = defineComponent({
  props: {
    teleportTo: { type: [String, Object] as PropType<TeleportTarget>, default: 'body' },
  },
  setup(props, { slots }) {
    useBodyLock(true);
    const root = shallowRef<HTMLElement | null>(null);
    const resolveTarget = useTeleportTarget(
      () => props.teleportTo,
      () => root.value,
    );

    return () => {
      const to = resolveTarget();
      // null until mount when the target is not in the document yet.
      if (to === null) return null;
      return h(Teleport, { to }, [
        h('div', { ref: root, role: 'dialog', 'aria-modal': 'true', tabindex: -1 }, slots.default?.()),
      ]);
    };
  },
});
