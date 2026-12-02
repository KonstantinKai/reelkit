import { onMounted, ref, watch } from 'vue';

/** Where an overlay teleports to: a CSS selector or an element. */
export type TeleportTarget = string | HTMLElement;

const warnTargetNotFound = (): void =>
  console.warn(
    '[reelkit] The portal target was not found, so the overlay renders into ' +
      'document.body. Pass a selector or an element that is in the document.',
  );

/**
 * Resolves where a custom overlay teleports, the way the ReelKit overlays
 * resolve their `teleportTo`. Call it in `setup()` and pass the result of the
 * returned function to `<Teleport to>` on every render. A target that cannot
 * be used falls back to `body` with one warning, since an overlay teleported
 * nowhere would leave the page scroll-locked behind a focus trap the viewer
 * cannot see. When the target changes while the overlay holds focus, the
 * overlay gets the focus back after the move.
 *
 * @example
 * ```ts
 * const root = shallowRef<HTMLElement | null>(null);
 * const resolve = useTeleportTarget(() => props.teleportTo, () => root.value);
 * return () => {
 *   const to = resolve();
 *   return to === null ? null : h(Teleport, { to }, h('div', { ref: root }));
 * };
 * ```
 *
 * @param target - Getter for the selector or element, read on every render.
 * @param overlay - Getter for the overlay's root element, refocused after the
 *   target changes.
 * @returns A resolver to call in render. Before the component has mounted it
 *   returns `null` for a target not yet in the document, because a wrapper
 *   that the selector names may be inserted in the same patch as the overlay;
 *   render nothing then, and the next render after mount resolves it.
 */
export const useTeleportTarget = (
  target: () => TeleportTarget,
  overlay: () => Element | null | undefined,
): (() => TeleportTarget | null) => {
  const mounted = ref(false);
  onMounted(() => {
    mounted.value = true;
  });

  // Moving the focused overlay to another parent drops its focus to the
  // body, outside the dialog that is meant to hold it.
  watch(
    target,
    () => {
      const element = overlay();
      const active = document.activeElement;
      if (!(element instanceof HTMLElement)) return;
      if (active === null || active === document.body) {
        element.focus({ preventScroll: true });
      }
    },
    { flush: 'post' },
  );

  let warnedFor: TeleportTarget | null = null;

  return () => {
    const to = target();
    // Teleport resolves a selector on the server itself; there is no
    // document to look it up in here.
    if (typeof document === 'undefined') return to;

    const element = typeof to === 'string' ? document.querySelector(to) : to;
    if (element?.isConnected) {
      warnedFor = null;
      return element as HTMLElement;
    }
    if (!mounted.value) return null;

    if (warnedFor !== to) {
      warnedFor = to;
      warnTargetNotFound();
    }
    return 'body';
  };
};
