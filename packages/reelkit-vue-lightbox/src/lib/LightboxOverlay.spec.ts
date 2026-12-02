import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, type Component } from 'vue';
import {
  SwipeToClose,
  useOverlayUrlState,
  urlIndexKey,
  type UrlAdapter,
  kIconChevronLeft,
  kIconChevronRight,
  kIconImageOff,
  kIconMaximize,
  kIconMinimize,
  kIconVolume2,
  kIconX,
} from '@reelkit/vue';
import {
  CloseButton,
  DownloadButton,
  FullscreenButton,
  PlayPauseButton,
  SoundButton,
} from './LightboxControls';
import { LightboxNavigation } from './LightboxNavigation';
import {
  LightboxOverlay,
  LightboxUrlOverlay,
  type LightboxApi,
} from './LightboxOverlay';
import type {
  ControlsSlotScope,
  ErrorSlotScope,
  InfoSlotScope,
  LightboxItem,
  LoadingSlotScope,
  NavigationSlotScope,
  SlideSlotScope,
} from './types';

// How many times the slider was asked to draw. The real Reel renders inside
// the counter, so every test in this file still exercises the real thing.
const reel = vi.hoisted(() => ({ renders: 0 }));

vi.mock('@reelkit/vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@reelkit/vue')>();
  const {
    defineComponent: define,
    h: render,
    shallowRef,
  } = await import('vue');
  const RealReel = actual.Reel as unknown as Component;

  return {
    ...actual,
    Reel: define({
      name: 'CountedReel',
      inheritAttrs: false,
      setup(_, { attrs, slots, expose }) {
        const inner = shallowRef<Record<string, unknown> | null>(null);

        // The overlay keeps the slider's own api in a template ref and calls
        // it, so the counter has to hand that api through untouched.
        expose(
          new Proxy(
            {},
            {
              get: (_target, key) => inner.value?.[key as string],
              has: (_target, key) =>
                Boolean(inner.value) && key in inner.value!,
            },
          ),
        );

        return () => {
          reel.renders++;
          return render(
            RealReel,
            {
              ...attrs,
              ref: (el: unknown) =>
                (inner.value = el as Record<string, unknown> | null),
            },
            slots,
          );
        };
      },
    }),
  };
});

const sampleItems: LightboxItem[] = [
  {
    src: 'https://example.com/a.jpg',
    title: 'Alpha',
    description: 'first',
  },
  {
    src: 'https://example.com/b.jpg',
    title: 'Beta',
    description: 'second',
  },
  {
    src: 'https://example.com/c.jpg',
    title: 'Gamma',
  },
];

class MockResizeObserver {
  observe() {
    /* noop */
  }
  unobserve() {
    /* noop */
  }
  disconnect() {
    /* noop */
  }
}

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', {
    value: 1024,
    configurable: true,
  });
  Object.defineProperty(window, 'innerHeight', {
    value: 768,
    configurable: true,
  });
  (
    global as unknown as { ResizeObserver: typeof ResizeObserver }
  ).ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('LightboxOverlay', () => {
  it('renders nothing when isOpen is false', () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: false,
            items: sampleItems,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
  });

  it('renders teleported overlay when isOpen is true', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    const overlay = document.querySelector('.rk-lightbox-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute('role')).toBe('dialog');
    expect(overlay?.getAttribute('aria-modal')).toBe('true');
    expect(overlay?.getAttribute('aria-label')).toBe('Image gallery');
  });

  it('respects a custom ariaLabel', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            ariaLabel: 'Photo preview',
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    expect(
      document
        .querySelector('.rk-lightbox-overlay')
        ?.getAttribute('aria-label'),
    ).toBe('Photo preview');
  });

  it('emits close on Escape key', async () => {
    const onClose = vi.fn();
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose,
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('emits close + update:isOpen when the close button is clicked', async () => {
    const onClose = vi.fn();
    const onUpdate = vi.fn();
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose,
            'onUpdate:isOpen': onUpdate,
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    const closeBtn = document.querySelector(
      '.rk-lightbox-close',
    ) as HTMLButtonElement | null;
    expect(closeBtn).not.toBeNull();
    closeBtn?.click();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(false);
  });

  it('tears down when isOpen toggles to false', async () => {
    const isOpen = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: isOpen.value,
            items: sampleItems,
            onClose: () => {
              isOpen.value = false;
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).not.toBeNull();

    isOpen.value = false;
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
  });

  it('renders the built-in info overlay with title and description', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    const title = document.querySelector('.rk-lightbox-info-title');
    const description = document.querySelector('.rk-lightbox-info-description');
    expect(title?.textContent).toBe('Alpha');
    expect(description?.textContent).toBe('first');
  });

  it("defaults SwipeToClose direction to 'up'", async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    expect(wrapper.findComponent(SwipeToClose).props('direction')).toBe('up');
  });

  it('forwards swipeToCloseDirection="down" to SwipeToClose', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            swipeToCloseDirection: 'down',
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    expect(wrapper.findComponent(SwipeToClose).props('direction')).toBe('down');
  });

  it('omits the info overlay when showInfo is false', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            showInfo: false,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    mount(Host, { attachTo: document.body });
    await nextTick();
    expect(document.querySelector('.rk-lightbox-info')).toBeNull();
  });
});

/** In-memory adapter driving the overlay in url mode from a controlled query. */
function fakeAdapter(initialQuery = '') {
  let query = initialQuery;
  let state: unknown = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());
  const adapter: UrlAdapter = {
    read: () => query,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    push: (to, s) => {
      query = to;
      state = s;
      notify();
    },
    replace: (to, s) => {
      query = to;
      state = { ...(state as object), ...(s as object) };
      notify();
    },
    getState: () => state,
    goBack: () => undefined,
  };
  return { adapter, query: () => query };
}

const urlHost = (adapter: UrlAdapter) =>
  defineComponent({
    setup() {
      // The consumer builds the controller and hands it to the overlay.
      const controller = useOverlayUrlState({
        param: 'photo',
        adapter,
        ...urlIndexKey(() => sampleItems.length),
      });
      return () =>
        h(LightboxUrlOverlay, {
          items: sampleItems,
          controller,
        });
    },
  });

describe('LightboxUrlOverlay', () => {
  it('opens at the slide the parameter names', async () => {
    const { adapter } = fakeAdapter('?photo=1');
    mount(urlHost(adapter), { attachTo: document.body });
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).not.toBeNull();
  });

  it('closes and clears the parameter on the close button', async () => {
    const state = fakeAdapter('?photo=0');
    mount(urlHost(state.adapter), { attachTo: document.body });
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).not.toBeNull();

    (
      document.querySelector('.rk-lightbox-close') as HTMLElement | null
    )?.click();
    await nextTick();
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
    expect(state.query()).not.toContain('photo');
  });

  it('drops a parameter that names no slide instead of opening it', async () => {
    // The index locator bounds 99 against the 3-item gallery, so the overlay
    // stays closed and the stale parameter self-heals out of the URL.
    const state = fakeAdapter('?photo=99');
    mount(urlHost(state.adapter), { attachTo: document.body });
    await nextTick();
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
    expect(state.query()).not.toContain('photo=99');
  });
});

describe('LightboxOverlay slider isolation', () => {
  const openLightbox = () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            onClose: () => {
              /* noop */
            },
          });
      },
    });

    return mount(Host, { attachTo: document.body });
  };

  const settle = async () => {
    await nextTick();
    await nextTick();
  };

  const setFullscreenElement = (el: Element | null) => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: el,
    });
    document.dispatchEvent(new Event('fullscreenchange'));
  };

  beforeEach(() => {
    reel.renders = 0;
  });

  afterEach(() => setFullscreenElement(null));

  it('leaves the slider alone when a slide reports it is ready', async () => {
    openLightbox();
    await settle();

    reel.renders = 0;
    document.querySelector('img')?.dispatchEvent(new Event('load'));
    await settle();

    expect(reel.renders).toBe(0);
  });

  it('leaves the slider alone when a slide reports an error', async () => {
    openLightbox();
    await settle();

    reel.renders = 0;
    document.querySelector('img')?.dispatchEvent(new Event('error'));
    await settle();

    expect(reel.renders).toBe(0);
  });

  it('leaves the slider alone when the window enters fullscreen', async () => {
    openLightbox();
    await settle();

    reel.renders = 0;
    setFullscreenElement(
      document.querySelector('.rk-lightbox-overlay') ?? document.body,
    );
    await settle();

    expect(reel.renders).toBe(0);
  });

  // Drawing nothing again would also score zero, so each region has to be
  // shown following the signal it was handed.
  it('still shows the error state once a slide fails', async () => {
    openLightbox();
    await settle();
    expect(document.querySelector('.rk-lightbox-error')).toBeNull();

    document.querySelector('img')?.dispatchEvent(new Event('error'));
    await settle();

    expect(document.querySelector('.rk-lightbox-error')).not.toBeNull();
  });

  it('still swaps the fullscreen control when fullscreen is entered', async () => {
    openLightbox();
    await settle();
    expect(document.querySelector('[title="Enter Fullscreen"]')).not.toBeNull();

    setFullscreenElement(
      document.querySelector('.rk-lightbox-overlay') ?? document.body,
    );
    await settle();

    expect(document.querySelector('[title="Exit Fullscreen"]')).not.toBeNull();
  });
});

describe('LightboxOverlay on a desktop pointer', () => {
  let touchStartDescriptor: PropertyDescriptor | undefined;
  let maxTouchPointsDescriptor: PropertyDescriptor | undefined;

  // The arrows only render without touch support, and jsdom advertises
  // `ontouchstart`, so each test here runs on a mouse-only window.
  beforeEach(() => {
    touchStartDescriptor = Object.getOwnPropertyDescriptor(
      window,
      'ontouchstart',
    );
    maxTouchPointsDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      'maxTouchPoints',
    );
    delete (window as unknown as Record<string, unknown>)['ontouchstart'];
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: 0,
    });
  });

  afterEach(() => {
    if (touchStartDescriptor) {
      Object.defineProperty(window, 'ontouchstart', touchStartDescriptor);
    }
    if (maxTouchPointsDescriptor) {
      Object.defineProperty(
        navigator,
        'maxTouchPoints',
        maxTouchPointsDescriptor,
      );
    } else {
      delete (navigator as unknown as Record<string, unknown>)[
        'maxTouchPoints'
      ];
    }
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: null,
    });
  });

  const settle = async () => {
    await nextTick();
    await nextTick();
  };

  type OpenOptions = {
    items?: LightboxItem[];
    props?: Record<string, unknown>;
    slots?: Record<string, (scope: never) => unknown>;
  };

  const openLightbox = async ({
    items = sampleItems,
    props = {},
    slots,
  }: OpenOptions = {}) => {
    const onClose = vi.fn();
    const onSlideChange = vi.fn();
    const onApiReady = vi.fn();
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            LightboxOverlay,
            {
              isOpen: true,
              items,
              onClose,
              onSlideChange,
              onApiReady,
              ...props,
            },
            slots,
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await settle();
    const api = () => onApiReady.mock.calls.at(-1)?.[0] as LightboxApi;
    return { wrapper, api, onClose, onSlideChange, onApiReady };
  };

  const prevArrow = () => document.querySelector('.rk-lightbox-nav-prev');
  const nextArrow = () => document.querySelector('.rk-lightbox-nav-next');

  it('shows only the next arrow on the first slide', async () => {
    await openLightbox();

    expect(nextArrow()).not.toBeNull();
    expect(prevArrow()).toBeNull();
  });

  it('shows only the previous arrow on the last slide', async () => {
    await openLightbox({ props: { initialIndex: 2 } });

    expect(prevArrow()).not.toBeNull();
    expect(nextArrow()).toBeNull();
  });

  it('shows both arrows on every slide when looping', async () => {
    await openLightbox({ props: { loop: true } });

    expect(prevArrow()).not.toBeNull();
    expect(nextArrow()).not.toBeNull();
  });

  it('moves to the next slide when the next arrow is clicked', async () => {
    const { onSlideChange } = await openLightbox();

    (nextArrow() as HTMLButtonElement).click();

    await vi.waitFor(() => expect(onSlideChange).toHaveBeenCalledWith(1));
    await settle();
    expect(prevArrow()).not.toBeNull();
    expect(document.querySelector('.rk-lightbox-info-title')?.textContent).toBe(
      'Beta',
    );
  });

  it('moves to the previous slide when the previous arrow is clicked', async () => {
    const { onSlideChange } = await openLightbox({
      props: { initialIndex: 2 },
    });

    (prevArrow() as HTMLButtonElement).click();

    await vi.waitFor(() => expect(onSlideChange).toHaveBeenCalledWith(1));
  });

  it('hides the arrows when showNavigation is false', async () => {
    await openLightbox({ props: { showNavigation: false } });

    expect(nextArrow()).toBeNull();
    expect(prevArrow()).toBeNull();
  });

  it('hides the arrows for a single item', async () => {
    await openLightbox({ items: [sampleItems[0]] });

    expect(nextArrow()).toBeNull();
    expect(prevArrow()).toBeNull();
  });

  it('hides the arrows once a resize reports a touch device', async () => {
    await openLightbox();
    expect(nextArrow()).not.toBeNull();

    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: 5,
    });
    window.dispatchEvent(new Event('resize'));
    await settle();

    expect(nextArrow()).toBeNull();
  });

  it('resizes every slide to the new window size', async () => {
    await openLightbox();

    Object.defineProperty(window, 'innerWidth', {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(window, 'innerHeight', {
      value: 600,
      configurable: true,
    });
    window.dispatchEvent(new Event('resize'));
    await settle();

    const slide = document.querySelector('.rk-lightbox-slide') as HTMLElement;
    expect(slide.style.width).toBe('800px');
    expect(slide.style.height).toBe('600px');
  });

  it('renders nothing while the window has no size', async () => {
    Object.defineProperty(window, 'innerWidth', {
      value: 0,
      configurable: true,
    });
    await openLightbox();

    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
  });

  it('renders the navigation slot in place of the arrows', async () => {
    const scopes: NavigationSlotScope[] = [];
    await openLightbox({
      slots: {
        navigation: (scope: NavigationSlotScope) => {
          scopes.push(scope);
          return h(
            'button',
            { class: 'custom-next', onClick: scope.onNext },
            'next',
          );
        },
      } as OpenOptions['slots'],
    });

    expect(nextArrow()).toBeNull();
    expect(document.querySelector('.custom-next')).not.toBeNull();
    expect(scopes.at(-1)).toMatchObject({
      item: sampleItems[0],
      activeIndex: 0,
      count: 3,
    });
  });

  it('lets the navigation slot move the slider', async () => {
    const { onSlideChange } = await openLightbox({
      props: { initialIndex: 1 },
      slots: {
        navigation: (scope: NavigationSlotScope) =>
          h('button', { class: 'custom-prev', onClick: scope.onPrev }, 'prev'),
      } as OpenOptions['slots'],
    });

    (document.querySelector('.custom-prev') as HTMLButtonElement).click();

    await vi.waitFor(() => expect(onSlideChange).toHaveBeenCalledWith(0));
  });

  it('falls back to the arrows when the navigation slot renders nothing', async () => {
    await openLightbox({
      slots: { navigation: () => null } as OpenOptions['slots'],
    });

    expect(nextArrow()).not.toBeNull();
  });

  it('renders the controls slot in place of the built-in bar', async () => {
    const scopes: ControlsSlotScope[] = [];
    await openLightbox({
      slots: {
        controls: (scope: ControlsSlotScope) => {
          scopes.push(scope);
          return h(
            'button',
            { class: 'custom-close', onClick: scope.onClose },
            'x',
          );
        },
      } as OpenOptions['slots'],
    });

    expect(document.querySelector('.rk-lightbox-close')).toBeNull();
    expect(scopes.at(-1)).toMatchObject({
      item: sampleItems[0],
      activeIndex: 0,
      count: 3,
      isFullscreen: false,
    });
  });

  it('closes from the controls slot close handler', async () => {
    const { onClose } = await openLightbox({
      slots: {
        controls: (scope: ControlsSlotScope) =>
          h('button', { class: 'custom-close', onClick: scope.onClose }, 'x'),
      } as OpenOptions['slots'],
    });

    (document.querySelector('.custom-close') as HTMLButtonElement).click();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('falls back to the built-in bar when the controls slot renders nothing', async () => {
    await openLightbox({
      slots: { controls: () => null } as OpenOptions['slots'],
    });

    expect(document.querySelector('.rk-lightbox-close')).not.toBeNull();
  });

  it('omits the controls bar when showControls is false', async () => {
    await openLightbox({ props: { showControls: false } });

    expect(document.querySelector('.rk-lightbox-close')).toBeNull();
  });

  it('requests fullscreen on the overlay from the fullscreen button', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve());
    HTMLElement.prototype.requestFullscreen = requestFullscreen;
    try {
      await openLightbox();

      (
        document.querySelector(
          '[title="Enter Fullscreen"]',
        ) as HTMLButtonElement
      ).click();
      await settle();

      expect(requestFullscreen).toHaveBeenCalledTimes(1);
      expect(requestFullscreen.mock.contexts[0]).toBe(
        document.querySelector('.rk-lightbox-overlay'),
      );
    } finally {
      delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
        'requestFullscreen'
      ];
    }
  });

  it('leaves fullscreen on Escape instead of closing', async () => {
    const exitFullscreen = vi.fn(() => Promise.resolve());
    document.exitFullscreen = exitFullscreen;
    try {
      const { onClose } = await openLightbox();
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: document.querySelector('.rk-lightbox-overlay'),
      });
      document.dispatchEvent(new Event('fullscreenchange'));
      await settle();

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(exitFullscreen).toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    } finally {
      delete (document as unknown as Record<string, unknown>)['exitFullscreen'];
    }
  });

  it('ignores keys other than Escape', async () => {
    const { onClose } = await openLightbox();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders the info slot with the active item', async () => {
    const scopes: InfoSlotScope[] = [];
    await openLightbox({
      slots: {
        info: (scope: InfoSlotScope) => {
          scopes.push(scope);
          return h('div', { class: 'custom-info' }, scope.item.title);
        },
      } as OpenOptions['slots'],
    });

    expect(document.querySelector('.rk-lightbox-info')).toBeNull();
    expect(document.querySelector('.custom-info')?.textContent).toBe('Alpha');
    expect(scopes.at(-1)).toEqual({ item: sampleItems[0], index: 0 });
  });

  it('omits the built-in info for an item without title or description', async () => {
    await openLightbox({ items: [{ src: 'https://example.com/plain.jpg' }] });

    expect(document.querySelector('.rk-lightbox-info')).toBeNull();
  });

  it('renders the slide slot in place of the built-in image', async () => {
    const scopes: SlideSlotScope[] = [];
    await openLightbox({
      slots: {
        slide: (scope: SlideSlotScope) => {
          scopes.push(scope);
          return h('div', { class: 'custom-slide' }, String(scope.index));
        },
      } as OpenOptions['slots'],
    });

    expect(document.querySelector('.custom-slide')).not.toBeNull();
    expect(document.querySelector('img.rk-lightbox-img')).toBeNull();
    const active = scopes.find((scope) => scope.index === 0);
    expect(active).toMatchObject({
      item: sampleItems[0],
      isActive: true,
      size: [1024, 768],
    });
  });

  it('clears the spinner once the slide slot reports ready', async () => {
    let ready: (() => void) | undefined;
    await openLightbox({
      items: [{ src: 'https://example.com/slot-ready.jpg' }],
      slots: {
        slide: (scope: SlideSlotScope) => {
          ready = scope.onReady;
          return h('div', { class: 'custom-slide' });
        },
      } as OpenOptions['slots'],
    });
    expect(document.querySelector('.rk-lightbox-spinner')).not.toBeNull();

    ready!();
    await settle();

    expect(document.querySelector('.rk-lightbox-spinner')).toBeNull();
  });

  it('shows the spinner again when the slide slot reports buffering', async () => {
    let scope: SlideSlotScope | undefined;
    await openLightbox({
      items: [{ src: 'https://example.com/slot-waiting.jpg' }],
      slots: {
        slide: (slotScope: SlideSlotScope) => {
          scope = slotScope;
          return h('div', { class: 'custom-slide' });
        },
      } as OpenOptions['slots'],
    });
    scope!.onReady();
    await settle();

    scope!.onWaiting();
    await settle();

    expect(document.querySelector('.rk-lightbox-spinner')).not.toBeNull();
  });

  it('shows the error state once the slide slot reports an error', async () => {
    let fail: (() => void) | undefined;
    await openLightbox({
      items: [{ src: 'https://example.com/slot-error.jpg' }],
      slots: {
        slide: (scope: SlideSlotScope) => {
          fail = scope.onError;
          return h('div', { class: 'custom-slide' });
        },
      } as OpenOptions['slots'],
    });

    fail!();
    await settle();

    expect(document.querySelector('.rk-lightbox-error')).not.toBeNull();
  });

  it('falls back to the built-in image when the slide slot renders nothing', async () => {
    await openLightbox({
      slots: { slide: () => null } as OpenOptions['slots'],
    });

    expect(document.querySelector('img.rk-lightbox-img')).not.toBeNull();
  });

  it('renders the loading slot in place of the spinner', async () => {
    const scopes: LoadingSlotScope[] = [];
    await openLightbox({
      items: [{ src: 'https://example.com/loading-slot.jpg' }],
      slots: {
        loading: (scope: LoadingSlotScope) => {
          scopes.push(scope);
          return h('div', { class: 'custom-loading' });
        },
      } as OpenOptions['slots'],
    });

    expect(document.querySelector('.custom-loading')).not.toBeNull();
    expect(document.querySelector('.rk-lightbox-spinner')).toBeNull();
    expect(scopes.at(-1)?.activeIndex).toBe(0);
  });

  it('falls back to the spinner when the loading slot renders nothing', async () => {
    await openLightbox({
      items: [{ src: 'https://example.com/loading-empty.jpg' }],
      slots: { loading: () => null } as OpenOptions['slots'],
    });

    expect(document.querySelector('.rk-lightbox-spinner')).not.toBeNull();
  });

  it('renders the error slot once the image fails', async () => {
    const scopes: ErrorSlotScope[] = [];
    await openLightbox({
      items: [{ src: 'https://example.com/error-slot.jpg' }],
      slots: {
        error: (scope: ErrorSlotScope) => {
          scopes.push(scope);
          return h('div', { class: 'custom-error' });
        },
      } as OpenOptions['slots'],
    });

    document.querySelector('img')?.dispatchEvent(new Event('error'));
    await settle();

    expect(document.querySelector('.custom-error')).not.toBeNull();
    expect(document.querySelector('.rk-lightbox-error')).toBeNull();
    expect(scopes.at(-1)?.activeIndex).toBe(0);
  });

  it('falls back to the built-in error when the error slot renders nothing', async () => {
    await openLightbox({
      items: [{ src: 'https://example.com/error-empty.jpg' }],
      slots: { error: () => null } as OpenOptions['slots'],
    });

    document.querySelector('img')?.dispatchEvent(new Event('error'));
    await settle();

    expect(document.querySelector('.rk-lightbox-error')).not.toBeNull();
  });

  it('shows the error state straight away on returning to a failed image', async () => {
    const items: LightboxItem[] = [
      { src: 'https://example.com/returns-broken.jpg' },
      { src: 'https://example.com/returns-next.jpg' },
    ];
    const { api, onSlideChange } = await openLightbox({ items });
    document.querySelector('img')?.dispatchEvent(new Event('error'));
    await settle();

    await api().goTo(1, false);
    await settle();
    expect(document.querySelector('.rk-lightbox-error')).toBeNull();

    await api().goTo(0, false);
    await settle();

    expect(onSlideChange).toHaveBeenLastCalledWith(0);
    expect(document.querySelector('.rk-lightbox-error')).not.toBeNull();
  });

  it('skips the spinner on returning to an image that already loaded', async () => {
    const items: LightboxItem[] = [
      { src: 'https://example.com/returns-loaded.jpg' },
      { src: 'https://example.com/returns-other.jpg' },
    ];
    const { api } = await openLightbox({ items });
    const firstImage = document.querySelector(
      `img[src="${items[0].src}"]`,
    ) as HTMLImageElement;
    firstImage.dispatchEvent(new Event('load'));
    await settle();

    await api().goTo(1, false);
    await settle();
    expect(document.querySelector('.rk-lightbox-spinner')).not.toBeNull();

    await api().goTo(0, false);
    await settle();

    expect(document.querySelector('.rk-lightbox-spinner')).toBeNull();
  });

  it('hands out an api that drives the slider and closes', async () => {
    const { api, onSlideChange, onClose, onApiReady } = await openLightbox();
    expect(onApiReady).toHaveBeenCalled();

    api().next();
    await vi.waitFor(() => expect(onSlideChange).toHaveBeenLastCalledWith(1));

    api().prev();
    await vi.waitFor(() => expect(onSlideChange).toHaveBeenLastCalledWith(0));

    await api().goTo(2, false);
    expect(onSlideChange).toHaveBeenLastCalledWith(2);

    api().unobserve();
    api().observe();
    api().adjust();

    api().close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('exposes the same api on the template ref', async () => {
    const lightbox = ref<LightboxApi | null>(null);
    const isOpen = ref(false);
    const onSlideChange = vi.fn();
    const onClose = vi.fn();
    const onUpdate = vi.fn();
    const Host = defineComponent({
      setup() {
        return () =>
          h(LightboxOverlay, {
            ref: lightbox,
            isOpen: isOpen.value,
            items: sampleItems,
            onClose,
            onSlideChange,
            'onUpdate:isOpen': onUpdate,
          });
      },
    });
    mount(Host, { attachTo: document.body });

    // Closed: every slider method is a no-op and goTo still resolves.
    lightbox.value!.next();
    lightbox.value!.prev();
    lightbox.value!.adjust();
    lightbox.value!.observe();
    lightbox.value!.unobserve();
    await expect(lightbox.value!.goTo(1)).resolves.toBeUndefined();
    expect(onSlideChange).not.toHaveBeenCalled();

    isOpen.value = true;
    await settle();

    lightbox.value!.next();
    await vi.waitFor(() => expect(onSlideChange).toHaveBeenLastCalledWith(1));
    lightbox.value!.prev();
    await vi.waitFor(() => expect(onSlideChange).toHaveBeenLastCalledWith(0));
    await lightbox.value!.goTo(2, false);
    expect(onSlideChange).toHaveBeenLastCalledWith(2);
    lightbox.value!.unobserve();
    lightbox.value!.observe();
    lightbox.value!.adjust();

    lightbox.value!.close();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith(false);
  });

  it('preloads the poster of a neighbouring video instead of the video', async () => {
    const created: string[] = [];
    vi.stubGlobal(
      'Image',
      class {
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(value: string) {
          created.push(value);
        }
      },
    );
    try {
      await openLightbox({
        items: [
          { src: 'https://example.com/before-video.jpg' },
          {
            type: 'video',
            src: 'https://example.com/neighbour.mp4',
            poster: 'https://example.com/neighbour-poster.jpg',
          },
        ],
      });

      expect(created).toContain('https://example.com/neighbour-poster.jpg');
      expect(created).not.toContain('https://example.com/neighbour.mp4');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // The slideshow timing itself is covered by the core slideshow controller
  // tests; these check only how the lightbox feeds it and shows it.
  describe('icons', () => {
    // Fullscreen state is shared across tests, and an earlier one can leave
    // it on; these tests expect the windowed button.
    beforeEach(() => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
      document.dispatchEvent(new Event('fullscreenchange'));
    });

    const mark = (id: string) =>
      defineComponent({ render: () => h('i', { 'data-testid': id }) });

    const drawnGlyph = (root: Element | null) =>
      Array.from(root?.querySelectorAll('svg path') ?? []).map((p) =>
        p.getAttribute('d'),
      );

    const failSlide = async () => {
      let fail: (() => void) | undefined;
      return {
        slots: {
          slide: (scope: SlideSlotScope) => {
            if (scope.isActive) fail = scope.onError;
            return h('div');
          },
        } as OpenOptions['slots'],
        fail: async () => {
          fail!();
          await settle();
        },
      };
    };

    it('draws the default arrows, close, fullscreen and error icons at their usual sizes', async () => {
      const failing = await failSlide();
      await openLightbox({ props: { initialIndex: 1 }, slots: failing.slots });

      const prev = document.querySelector('[aria-label="Previous slide"]')!;
      expect(drawnGlyph(prev)).toEqual([...kIconChevronLeft]);
      expect(prev.querySelector('svg')!.getAttribute('width')).toBe('32');
      expect(
        drawnGlyph(document.querySelector('[aria-label="Next slide"]')),
      ).toEqual([...kIconChevronRight]);

      const close = document.querySelector('[title="Close (Esc)"]')!;
      expect(drawnGlyph(close)).toEqual([...kIconX]);
      expect(close.querySelector('svg')!.getAttribute('width')).toBe('24');
      expect(
        drawnGlyph(document.querySelector('[title="Enter Fullscreen"]')),
      ).toEqual([...kIconMaximize]);

      await failing.fail();
      const svg = document.querySelector('.rk-lightbox-error svg')!;
      expect(drawnGlyph(svg.parentElement)).toEqual([...kIconImageOff]);
      expect(svg.getAttribute('width')).toBe('48');
      expect(svg.getAttribute('stroke-width')).toBe('1.5');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    });

    it('draws the icons passed in `icons` and keeps the defaults for the rest', async () => {
      const failing = await failSlide();
      await openLightbox({
        props: {
          icons: {
            close: mark('my-close'),
            next: mark('my-next'),
            fullscreenEnter: mark('my-fullscreen'),
            error: mark('my-error'),
          },
        },
        slots: failing.slots,
      });

      const firstChild = (selector: string) =>
        document.querySelector(selector)!.firstElementChild;
      expect(
        firstChild('[title="Close (Esc)"]')!.getAttribute('data-testid'),
      ).toBe('my-close');
      expect(
        firstChild('[aria-label="Next slide"]')!.getAttribute('data-testid'),
      ).toBe('my-next');
      expect(
        firstChild('[title="Enter Fullscreen"]')!.getAttribute('data-testid'),
      ).toBe('my-fullscreen');

      await failing.fail();
      expect(
        firstChild('.rk-lightbox-error')!.getAttribute('data-testid'),
      ).toBe('my-error');
    });

    it('hands its icons to control components in the controls and navigation slots, with their own icons winning', async () => {
      await openLightbox({
        props: {
          initialIndex: 1,
          icons: { close: mark('overlay-close'), prev: mark('overlay-prev') },
        },
        slots: {
          controls: (scope: ControlsSlotScope) => [
            h(CloseButton, { onPress: scope.onClose }),
            h(CloseButton, {
              className: 'own',
              icon: mark('own-close'),
              onPress: scope.onClose,
            }),
          ],
          navigation: (scope: NavigationSlotScope) =>
            h(LightboxNavigation, {
              activeIndex: scope.activeIndex,
              count: scope.count,
              icons: { next: mark('own-next') },
              onPrev: scope.onPrev,
              onNext: scope.onNext,
            }),
        } as OpenOptions['slots'],
      });

      const testId = (selector: string) =>
        document
          .querySelector(selector)!
          .firstElementChild!.getAttribute('data-testid');
      expect(testId('.rk-lightbox-close')).toBe('overlay-close');
      expect(testId('.own')).toBe('own-close');
      expect(testId('[aria-label="Previous slide"]')).toBe('overlay-prev');
      expect(testId('[aria-label="Next slide"]')).toBe('own-next');
    });

    it('swaps toggle icons per state, keeping the default for the state not overridden', () => {
      const muted = mount(SoundButton, {
        props: { isMuted: true, soundOffIcon: mark('muted'), onPress: vi.fn() },
      });
      expect(muted.find('[data-testid="muted"]').exists()).toBe(true);

      const playing = mount(SoundButton, {
        props: {
          isMuted: false,
          soundOffIcon: mark('muted'),
          onPress: vi.fn(),
        },
      });
      expect(playing.find('[data-testid="muted"]').exists()).toBe(false);
      expect(drawnGlyph(playing.element)).toEqual([...kIconVolume2]);

      const slideshow = mount(PlayPauseButton, {
        props: {
          isPlaying: true,
          playIcon: mark('play'),
          pauseIcon: mark('pause'),
          onPress: vi.fn(),
        },
      });
      expect(slideshow.find('[data-testid="pause"]').exists()).toBe(true);
      expect(slideshow.attributes('title')).toBe('Pause slideshow');

      const fullscreen = mount(FullscreenButton, {
        props: { isFullscreen: true, onPress: vi.fn() },
      });
      expect(drawnGlyph(fullscreen.element)).toEqual([...kIconMinimize]);

      const download = mount(DownloadButton, {
        props: {
          isDownloading: false,
          icon: mark('download'),
          onPress: vi.fn(),
        },
      });
      expect(download.find('[data-testid="download"]').exists()).toBe(true);
    });
  });

  describe('slideshow and download', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    // The shared preloader remembers every image across tests, so each test
    // names its own.
    const itemsFor = (name: string): LightboxItem[] => [
      { src: `https://example.com/${name}-1.jpg`, title: 'One' },
      { src: `https://example.com/${name}-2.jpg`, title: 'Two' },
      { src: `https://example.com/${name}-3.jpg`, title: 'Three' },
    ];

    const loadImage = async (src: string) => {
      document
        .querySelector(`img[src="${src}"]`)
        ?.dispatchEvent(new Event('load'));
      await settle();
    };

    const elapse = async (milliseconds: number) => {
      vi.advanceTimersByTime(milliseconds);
      await settle();
    };

    const playPause = () =>
      document.querySelector('.rk-lightbox-play-pause') as HTMLButtonElement;

    // jsdom has no PointerEvent, so a mouse event carries the pointer type.
    const mouseOver = async (target: Element) => {
      const event = new MouseEvent('pointerover', { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      target.dispatchEvent(event);
      await settle();
    };

    // The same field names exist in the React and Angular lightboxes; a
    // rename here fails the spec type check before it can drift from them.
    it('names the slideshow and download fields the way every binding does', () => {
      const controls: (keyof ControlsSlotScope)[] = [
        'isAutoAdvancing',
        'onToggleAutoAdvance',
        'isDownloading',
        'onDownload',
      ];
      const slide: (keyof SlideSlotScope)[] = ['autoAdvance', 'onEnded'];
      const item: (keyof LightboxItem)[] = ['downloadUrl', 'downloadName'];
      const api: (keyof LightboxApi)[] = ['play', 'pause'];

      expect([...controls, ...slide, ...item, ...api]).toHaveLength(10);
    });

    it('adds no slideshow or download button and never advances by default', async () => {
      const items = itemsFor('off');
      const { onSlideChange } = await openLightbox({ items });
      await loadImage(items[0].src);
      await elapse(20_000);

      expect(playPause()).toBeNull();
      expect(document.querySelector('.rk-lightbox-download')).toBeNull();
      expect(onSlideChange).not.toHaveBeenCalled();
    });

    it('moves to the next slide once the loaded image has had its interval', async () => {
      const items = itemsFor('advance');
      const { onSlideChange } = await openLightbox({
        items,
        props: { autoAdvance: true, autoAdvanceInterval: 3000 },
      });

      await elapse(10_000);
      expect(onSlideChange).not.toHaveBeenCalled();

      await loadImage(items[0].src);
      await elapse(3100);
      await elapse(1000);
      expect(onSlideChange).toHaveBeenCalledWith(1);
    });

    it('shows a pressed pause button while playing and stops when it is clicked', async () => {
      const items = itemsFor('toggle');
      const { onSlideChange } = await openLightbox({
        items,
        props: { autoAdvance: true },
      });
      await loadImage(items[0].src);
      expect(playPause().getAttribute('aria-pressed')).toBe('true');

      playPause().click();
      await settle();
      await elapse(20_000);

      expect(playPause().getAttribute('aria-pressed')).toBe('false');
      expect(onSlideChange).not.toHaveBeenCalled();
    });

    it('stops on the last slide without loop and shows the play button again', async () => {
      const items = itemsFor('last');
      const { onSlideChange } = await openLightbox({
        items,
        props: { autoAdvance: true, initialIndex: 2 },
      });
      await loadImage(items[2].src);
      await elapse(6000);

      expect(onSlideChange).not.toHaveBeenCalled();
      expect(playPause().getAttribute('aria-pressed')).toBe('false');
    });

    it('waits while the mouse rests on a control, not on the picture', async () => {
      const items = itemsFor('hover');
      const { onSlideChange } = await openLightbox({
        items,
        props: { autoAdvance: true },
      });
      await loadImage(items[0].src);

      await mouseOver(document.querySelector('[title="Close (Esc)"]')!);
      await elapse(20_000);
      expect(onSlideChange).not.toHaveBeenCalled();

      await mouseOver(document.querySelector(`img[src="${items[0].src}"]`)!);
      await elapse(6000);
      expect(onSlideChange).toHaveBeenCalledWith(1);
    });

    it('lets the api pause and play the slideshow', async () => {
      const items = itemsFor('api');
      const { api, onSlideChange } = await openLightbox({
        items,
        props: { autoAdvance: true },
      });
      await loadImage(items[0].src);

      api().pause();
      await elapse(20_000);
      expect(onSlideChange).not.toHaveBeenCalled();

      api().play();
      await elapse(6000);
      expect(onSlideChange).toHaveBeenCalledWith(1);
    });

    it('advances when a video slide reports its end, and asks it not to loop', async () => {
      const scopes: SlideSlotScope[] = [];
      const { onSlideChange } = await openLightbox({
        items: [
          { src: 'https://example.com/ends.mp4', type: 'video' },
          { src: 'https://example.com/after-video.jpg' },
        ],
        props: { autoAdvance: true },
        slots: {
          slide: (scope: never) => {
            scopes.push(scope);
            return h('div', { class: 'custom-video' });
          },
        },
      });
      const active = scopes.filter((scope) => scope.isActive).at(-1)!;
      expect(active.autoAdvance).toBe(true);

      await elapse(20_000);
      expect(onSlideChange).not.toHaveBeenCalled();

      active.onEnded();
      await elapse(1000);
      expect(onSlideChange).toHaveBeenCalledWith(1);
    });

    it('hands the slideshow state and toggle to a custom controls slot only when it is on', async () => {
      const scopes: ControlsSlotScope[] = [];
      const controls = (scope: never) => {
        scopes.push(scope);
        return h('div', { class: 'custom-controls' });
      };

      await openLightbox({ items: itemsFor('slot-off'), slots: { controls } });
      expect(scopes.at(-1)).toMatchObject({
        isAutoAdvancing: false,
        onToggleAutoAdvance: undefined,
        isDownloading: false,
        onDownload: undefined,
      });

      document.body.innerHTML = '';
      await openLightbox({
        items: itemsFor('slot-on'),
        props: { autoAdvance: true, showDownload: true },
        slots: { controls },
      });
      expect(scopes.at(-1)).toMatchObject({
        isAutoAdvancing: true,
        onToggleAutoAdvance: expect.any(Function),
        onDownload: expect.any(Function),
      });
    });

    it('downloads the active item from its download URL under its download name', async () => {
      const fetch = vi.fn(() => new Promise<Response>(() => undefined));
      vi.stubGlobal('fetch', fetch);
      try {
        await openLightbox({
          items: [
            {
              src: 'https://example.com/preview.jpg',
              downloadUrl: 'https://example.com/original.jpg',
              downloadName: 'beach.jpg',
            },
          ],
          props: { showDownload: true },
        });
        const button = document.querySelector(
          '.rk-lightbox-download',
        ) as HTMLButtonElement;

        button.click();
        await settle();
        button.click();
        await settle();

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith('https://example.com/original.jpg');
        expect(button.disabled).toBe(true);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});

describe('LightboxUrlOverlay slide changes', () => {
  it('writes the new slide into the url and reports it', async () => {
    const state = fakeAdapter('?photo=0');
    const onSlideChange = vi.fn();
    const onApiReady = vi.fn();
    const Host = defineComponent({
      setup() {
        const controller = useOverlayUrlState({
          param: 'photo',
          adapter: state.adapter,
          ...urlIndexKey(() => sampleItems.length),
        });
        return () =>
          h(LightboxUrlOverlay, {
            items: sampleItems,
            controller,
            onSlideChange,
            onApiReady,
          });
      },
    });
    mount(Host, { attachTo: document.body });
    await nextTick();
    await nextTick();

    const api = onApiReady.mock.calls.at(-1)?.[0] as LightboxApi;
    await api.goTo(2, false);
    await nextTick();

    expect(onSlideChange).toHaveBeenCalledWith(2);
    expect(state.query()).toContain('photo=2');
  });

  it('exposes an api on the template ref that closes through the url', async () => {
    const state = fakeAdapter('');
    const lightbox = ref<LightboxApi | null>(null);
    const onClose = vi.fn();
    const onSlideChange = vi.fn();
    let open: ((index: number) => void) | undefined;
    const Host = defineComponent({
      setup() {
        const controller = useOverlayUrlState({
          param: 'photo',
          adapter: state.adapter,
          ...urlIndexKey(() => sampleItems.length),
        });
        open = (index) => controller.set(index);
        return () =>
          h(LightboxUrlOverlay, {
            ref: lightbox,
            items: sampleItems,
            controller,
            onClose,
            onSlideChange,
          });
      },
    });
    // Opened from inside the app, so closing steps back through history; the
    // fake lands that step by dropping the parameter.
    const goBack = vi
      .spyOn(state.adapter, 'goBack')
      .mockImplementation(() => state.adapter.push('', null));
    mount(Host, { attachTo: document.body });

    // Closed: the slider methods are no-ops and goTo still resolves.
    lightbox.value!.next();
    lightbox.value!.prev();
    lightbox.value!.adjust();
    lightbox.value!.observe();
    lightbox.value!.unobserve();
    await expect(lightbox.value!.goTo(1)).resolves.toBeUndefined();

    open!(0);
    await nextTick();
    await nextTick();
    expect(document.querySelector('.rk-lightbox-overlay')).not.toBeNull();

    await lightbox.value!.goTo(1, false);
    expect(onSlideChange).toHaveBeenCalledWith(1);
    lightbox.value!.next();
    lightbox.value!.prev();
    lightbox.value!.unobserve();
    lightbox.value!.observe();
    lightbox.value!.adjust();

    lightbox.value!.close();
    await nextTick();
    await nextTick();

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(state.query()).not.toContain('photo');
    expect(document.querySelector('.rk-lightbox-overlay')).toBeNull();
  });
});

describe('LightboxOverlay teleport target', () => {
  const overlay = () => document.querySelector('.rk-lightbox-overlay');

  const addHost = (id: string) => {
    const element = document.createElement('div');
    element.id = id;
    document.body.appendChild(element);
    return element;
  };

  const mountOpen = (props: Record<string, unknown> = {}) =>
    mount(
      defineComponent({
        setup: () => () =>
          h(LightboxOverlay, { isOpen: true, items: sampleItems, ...props }),
      }),
      { attachTo: document.body },
    );

  // Fullscreen tests above leave an element behind, and Escape then leaves
  // fullscreen instead of closing.
  beforeEach(() => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: null,
    });
    document.dispatchEvent(new Event('fullscreenchange'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('teleports to body when no target is given', async () => {
    const wrapper = mountOpen();
    await nextTick();

    expect(overlay()?.parentElement).toBe(document.body);
    wrapper.unmount();
  });

  it('teleports into the element a selector names', async () => {
    const host = addHost('themed');
    const wrapper = mountOpen({ teleportTo: '#themed' });
    await nextTick();

    expect(overlay()?.parentElement).toBe(host);
    wrapper.unmount();
  });

  it('teleports into a given element', async () => {
    const host = addHost('themed');
    const wrapper = mountOpen({ teleportTo: host });
    await nextTick();

    expect(overlay()?.parentElement).toBe(host);
    wrapper.unmount();
  });

  it('stays a focused, scroll-locking modal that Escape closes', async () => {
    const host = addHost('themed');
    const onClose = vi.fn();
    const wrapper = mountOpen({ teleportTo: host, onClose });
    await nextTick();

    expect(overlay()?.getAttribute('aria-modal')).toBe('true');
    expect(overlay()?.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('moves to a new target as a single overlay that keeps focus', async () => {
    addHost('first');
    const second = addHost('second');
    const to = ref('#first');
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(LightboxOverlay, {
            isOpen: true,
            items: sampleItems,
            teleportTo: to.value,
          }),
      }),
      { attachTo: document.body },
    );
    await nextTick();

    to.value = '#second';
    await nextTick();
    await nextTick();

    expect(document.querySelectorAll('.rk-lightbox-overlay')).toHaveLength(1);
    expect(overlay()?.parentElement).toBe(second);
    expect(overlay()?.contains(document.activeElement)).toBe(true);
    wrapper.unmount();
  });

  // An overlay teleported nowhere would be invisible while the page stays
  // scroll-locked and focus stays trapped in it.
  it('falls back to body with one warning when the selector matches nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = mountOpen({ teleportTo: '#missing' });
    await nextTick();
    await nextTick();

    expect(overlay()?.parentElement).toBe(document.body);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0][0]).toContain('portal target was not found');
    wrapper.unmount();
  });

  it('falls back to body with one warning when the element is not in the document', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = mountOpen({ teleportTo: document.createElement('div') });
    await nextTick();
    await nextTick();

    expect(overlay()?.parentElement).toBe(document.body);
    expect(warn).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('teleports into a wrapper rendered around it in the same patch', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h('div', { id: 'themed' }, [
            h(LightboxOverlay, {
              isOpen: true,
              items: sampleItems,
              teleportTo: '#themed',
            }),
          ]),
      }),
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();

    expect(overlay()?.parentElement).toBe(document.getElementById('themed'));
    expect(warn).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('url overlay teleports into the given target', async () => {
    const host = addHost('themed');
    const { adapter } = fakeAdapter('?photo=1');
    const wrapper = mount(
      defineComponent({
        setup() {
          const controller = useOverlayUrlState({
            param: 'photo',
            adapter,
            ...urlIndexKey(() => sampleItems.length),
          });
          return () =>
            h(LightboxUrlOverlay, {
              items: sampleItems,
              controller,
              teleportTo: host,
            });
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();

    expect(overlay()?.parentElement).toBe(host);
    wrapper.unmount();
  });
});

// A font named in a `:root` default would replace the one the overlay
// inherits from where it is rendered, so the token falls back inside `var()`.
describe('font token', () => {
  const css = readFileSync(join(import.meta.dirname, 'styles.css'), 'utf8');

  it('takes the overlay font from the token and inherits it when unset', () => {
    const rootRule = css.match(/\.rk-lightbox-overlay\s*\{[^}]*\}/)?.[0];

    expect(rootRule).toMatch(
      /font-family:\s*var\(--rk-lightbox-font-family,\s*inherit\);/,
    );
  });

  it('gives the token no default on the document root', () => {
    const rootDefaults = [...css.matchAll(/:root\s*\{[^}]*\}/g)]
      .map(([rule]) => rule)
      .join('\n');

    expect(rootDefaults).not.toContain('--rk-lightbox-font-family');
  });

  it('sets a font only on the overlay root, so the text inside inherits it', () => {
    expect(css.match(/font-family:/g)).toHaveLength(1);
  });
});
