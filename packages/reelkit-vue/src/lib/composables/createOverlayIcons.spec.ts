import { mount, enableAutoUnmount } from '@vue/test-utils';
import { describe, it, expect, afterEach } from 'vitest';
import { defineComponent, h, type Component } from 'vue';
import { kIconChevronLeft, kIconX } from '@reelkit/core';
import { createOverlayIcons } from './createOverlayIcons';

enableAutoUnmount(afterEach);

type Key = 'close' | 'prev';

const icons = createOverlayIcons<Key>({
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronLeft, size: 32, strokeWidth: 1.5 },
});

const Button = defineComponent({
  props: { name: { type: String, required: true }, own: Object },
  setup(props) {
    const icon = icons.useIcon();
    return () => h('button', [icon(props.name as Key, props.own as Component)]);
  },
});

const overlayWith = (
  overrides: Partial<Record<Key, Component>> | undefined,
  children: () => ReturnType<typeof h>[],
) =>
  defineComponent({
    setup() {
      icons.provideIcons(() => overrides);
      return () => h('div', children());
    },
  });

const Mine = defineComponent({ render: () => h('i', { 'data-mine': '' }) });
const Own = defineComponent({ render: () => h('b', { 'data-own': '' }) });

describe('createOverlayIcons', () => {
  it('draws the default glyph at its default size and stroke width', () => {
    const svg = mount(Button, { props: { name: 'prev' } }).find('svg');
    expect(svg.attributes('width')).toBe('32');
    expect(svg.attributes('stroke-width')).toBe('1.5');
    expect(svg.findAll('path').map((p) => p.attributes('d'))).toEqual([
      ...kIconChevronLeft,
    ]);
  });

  it('uses the nearest overlay entry for that name and keeps the others default', () => {
    const wrapper = mount(
      overlayWith({ close: Mine }, () => [
        h(Button, { name: 'close' }),
        h(Button, { name: 'prev' }),
      ]),
    );
    expect(wrapper.find('[data-mine]').exists()).toBe(true);
    expect(wrapper.findAll('svg')).toHaveLength(1);
  });

  it('lets the icon passed to the component win over the overlay entry', () => {
    const wrapper = mount(
      overlayWith({ close: Mine }, () => [
        h(Button, { name: 'close', own: Own }),
      ]),
    );
    expect(wrapper.find('[data-own]').exists()).toBe(true);
    expect(wrapper.find('[data-mine]').exists()).toBe(false);
  });

  it('keeps two overlays apart: each set reads only its own overrides', () => {
    const other = createOverlayIcons<'close'>({
      close: { glyph: kIconX, size: 16 },
    });
    const OtherButton = defineComponent({
      setup() {
        const icon = other.useIcon();
        return () => icon('close');
      },
    });
    const wrapper = mount(overlayWith({ close: Mine }, () => [h(OtherButton)]));
    expect(wrapper.find('[data-mine]').exists()).toBe(false);
    expect(wrapper.find('svg').attributes('width')).toBe('16');
  });
});
