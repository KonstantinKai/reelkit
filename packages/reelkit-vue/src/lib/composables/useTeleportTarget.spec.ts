import { mount, enableAutoUnmount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Teleport,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type PropType,
} from 'vue';
import { useTeleportTarget, type TeleportTarget } from './useTeleportTarget';

enableAutoUnmount(afterEach);

const Overlay = defineComponent({
  props: {
    to: { type: [String, Object] as PropType<TeleportTarget>, required: true },
  },
  setup(props) {
    const root = shallowRef<HTMLElement | null>(null);
    const resolve = useTeleportTarget(
      () => props.to,
      () => root.value,
    );
    return () => {
      const to = resolve();
      if (to === null) return null;
      return h(Teleport, { to }, [
        h('div', { ref: root, tabindex: -1, 'data-testid': 'overlay' }),
      ]);
    };
  },
});

const overlay = () =>
  document.querySelector<HTMLElement>('[data-testid="overlay"]');

describe('useTeleportTarget', () => {
  const hosts: HTMLElement[] = [];
  let warn: ReturnType<typeof vi.spyOn>;

  const addHost = (id: string) => {
    const host = document.createElement('div');
    host.id = id;
    document.body.appendChild(host);
    hosts.push(host);
    return host;
  };

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
  });

  afterEach(() => {
    warn.mockRestore();
    hosts.splice(0).forEach((host) => host.remove());
  });

  it('teleports to a selector that matches an element', async () => {
    const host = addHost('theme');

    mount(Overlay, { props: { to: '#theme' }, attachTo: addHost('app') });
    await nextTick();

    expect(overlay()?.parentElement).toBe(host);
    expect(warn).not.toHaveBeenCalled();
  });

  it('teleports to an element', async () => {
    const host = addHost('theme');

    mount(Overlay, { props: { to: host }, attachTo: addHost('app') });
    await nextTick();

    expect(overlay()?.parentElement).toBe(host);
  });

  it('falls back to body with one warning for an unmatched selector', async () => {
    const wrapper = mount(Overlay, {
      props: { to: '#missing' },
      attachTo: addHost('app'),
    });
    await nextTick();
    wrapper.vm.$forceUpdate();
    await nextTick();

    expect(overlay()?.parentElement).toBe(document.body);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('portal target was not found');
  });

  it('keeps focus on the overlay when the target changes', async () => {
    addHost('first');
    const second = addHost('second');
    const to = ref('#first');
    const Host = defineComponent({
      setup: () => () => h(Overlay, { to: to.value }),
    });

    mount(Host, { attachTo: addHost('app') });
    await nextTick();
    overlay()?.focus();
    to.value = '#second';
    await nextTick();
    await nextTick();

    expect(overlay()?.parentElement).toBe(second);
    expect(document.activeElement).toBe(overlay());
  });
});
