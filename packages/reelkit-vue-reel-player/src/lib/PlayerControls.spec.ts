import { mount } from '@vue/test-utils';
import { describe, it, expect, vi } from 'vitest';
import { defineComponent, h, nextTick, type VNode } from 'vue';
import {
  SoundProvider,
  useSoundState,
  kIconImageOff,
  kIconVolume2,
  kIconVolumeX,
} from '@reelkit/vue';
import { CloseButton, PlayerControls, SoundButton } from './PlayerControls';
import { ErrorIndicator } from './ErrorIndicator';
import { provideReelPlayerIcons } from './icons';

type SoundCtl = ReturnType<typeof useSoundState>;

// Mounts the given node inside a sound provider and hands back the
// provider's controller, the same one the buttons read.
const mountWithSound = (render: () => VNode) => {
  let sound: SoundCtl | undefined;
  const Probe = defineComponent({
    setup() {
      sound = useSoundState();
      return render;
    },
  });
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(SoundProvider, null, { default: () => [h(Probe)] }),
    }),
  );
  return { wrapper, sound: () => sound! };
};

const soundButton = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('.rk-reel-sound-btn');

describe('PlayerControls', () => {
  it('always renders the close button', () => {
    const { wrapper } = mountWithSound(() =>
      h(PlayerControls, { onClose: () => undefined }),
    );

    expect(wrapper.find('.rk-reel-close-btn').attributes('aria-label')).toBe(
      'Close',
    );
  });

  it('calls onClose when the close button is clicked', async () => {
    const onClose = vi.fn();
    const { wrapper } = mountWithSound(() => h(PlayerControls, { onClose }));

    await wrapper.find('.rk-reel-close-btn').trigger('click');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leaves the sound button out by default', () => {
    const { wrapper } = mountWithSound(() =>
      h(PlayerControls, { onClose: () => undefined }),
    );

    expect(soundButton(wrapper).exists()).toBe(false);
  });

  it('renders the sound button when showSound is on', () => {
    const { wrapper } = mountWithSound(() =>
      h(PlayerControls, { onClose: () => undefined, showSound: true }),
    );

    expect(soundButton(wrapper).attributes('aria-label')).toBe('Unmute');
    expect(soundButton(wrapper).attributes('aria-disabled')).toBe('false');
  });

  it('toggles the muted state from the sound button', async () => {
    const { wrapper, sound } = mountWithSound(() =>
      h(PlayerControls, { onClose: () => undefined, showSound: true }),
    );

    await soundButton(wrapper).trigger('click');

    expect(sound().muted.value).toBe(false);
    expect(soundButton(wrapper).attributes('aria-label')).toBe('Mute');
  });

  it('ignores clicks on a sound button marked disabled', async () => {
    const { wrapper, sound } = mountWithSound(() =>
      h(PlayerControls, {
        onClose: () => undefined,
        showSound: true,
        soundDisabled: true,
      }),
    );

    await soundButton(wrapper).trigger('click');

    expect(sound().muted.value).toBe(true);
    expect(soundButton(wrapper).attributes('aria-disabled')).toBe('true');
  });

  it('hides the sound button while the sound state is disabled', async () => {
    const { wrapper, sound } = mountWithSound(() =>
      h(PlayerControls, { onClose: () => undefined, showSound: true }),
    );

    sound().disabled.value = true;
    await nextTick();

    expect(soundButton(wrapper).exists()).toBe(false);
  });
});

describe('CloseButton and SoundButton', () => {
  it('apply a custom class name and style', () => {
    const { wrapper } = mountWithSound(() =>
      h('div', [
        h(CloseButton, {
          onClick: () => undefined,
          className: 'my-close',
          style: { top: '4px' },
        }),
        h(SoundButton, { className: 'my-sound', style: { bottom: '4px' } }),
      ]),
    );

    const close = wrapper.find('.my-close');
    const sound = wrapper.find('.my-sound');
    expect(close.classes()).toContain('rk-reel-button');
    expect((close.element as HTMLElement).style.top).toBe('4px');
    expect(sound.classes()).toContain('rk-reel-button');
    expect((sound.element as HTMLElement).style.bottom).toBe('4px');
  });
});

describe('control icons', () => {
  const mark = (id: string) =>
    defineComponent({ render: () => h('i', { 'data-testid': id }) });

  const drawnGlyph = (root: Element) =>
    Array.from(root.querySelectorAll('svg path')).map((p) =>
      p.getAttribute('d'),
    );

  it('draws the default sound icons at 22px, swapping with the mute state', async () => {
    const { wrapper, sound } = mountWithSound(() => h(SoundButton));

    const button = soundButton(wrapper).element;
    expect(drawnGlyph(button)).toEqual([...kIconVolumeX]);
    expect(button.querySelector('svg')!.getAttribute('width')).toBe('22');

    sound().toggle();
    await nextTick();
    expect(drawnGlyph(soundButton(wrapper).element)).toEqual([...kIconVolume2]);
  });

  it('swaps the sound icon per state, keeping the default for the state not overridden', async () => {
    const { wrapper, sound } = mountWithSound(() =>
      h(SoundButton, { soundOffIcon: mark('muted') }),
    );
    expect(wrapper.find('[data-testid="muted"]').exists()).toBe(true);

    sound().toggle();
    await nextTick();
    expect(wrapper.find('[data-testid="muted"]').exists()).toBe(false);
    expect(drawnGlyph(soundButton(wrapper).element)).toEqual([...kIconVolume2]);
    expect(soundButton(wrapper).attributes('aria-label')).toBe('Mute');
  });

  it('passes the icons given to PlayerControls to its buttons', () => {
    const { wrapper } = mountWithSound(() =>
      h(PlayerControls, {
        onClose: () => undefined,
        showSound: true,
        icons: { close: mark('close'), soundOff: mark('muted') },
      }),
    );

    expect(
      wrapper.find('.rk-reel-close-btn [data-testid="close"]').exists(),
    ).toBe(true);
    expect(
      wrapper.find('.rk-reel-sound-btn [data-testid="muted"]').exists(),
    ).toBe(true);
  });

  it('prefers a button’s own icon over the overlay’s, and the overlay’s over the default', () => {
    const Overlay = defineComponent({
      setup(_, { slots }) {
        provideReelPlayerIcons(() => ({ close: mark('overlay-close') }));
        return () => slots['default']?.();
      },
    });
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(Overlay, null, {
            default: () => [
              h(CloseButton, { onClick: () => undefined }),
              h(CloseButton, {
                className: 'own',
                icon: mark('own-close'),
                onClick: () => undefined,
              }),
              h(ErrorIndicator),
            ],
          }),
      }),
    );

    expect(
      wrapper.find('.rk-reel-close-btn [data-testid="overlay-close"]').exists(),
    ).toBe(true);
    expect(wrapper.find('.own [data-testid="own-close"]').exists()).toBe(true);
    expect(drawnGlyph(wrapper.find('.rk-reel-media-error').element)).toEqual([
      ...kIconImageOff,
    ]);
  });

  it('draws the icon passed to ErrorIndicator', () => {
    const wrapper = mount(ErrorIndicator, { props: { icon: mark('broken') } });

    expect(wrapper.find('[data-testid="broken"]').exists()).toBe(true);
    expect(wrapper.attributes('aria-label')).toBe('Content unavailable');
  });
});
