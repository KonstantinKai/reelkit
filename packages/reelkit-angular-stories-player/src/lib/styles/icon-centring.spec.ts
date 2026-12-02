import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OverlayIconOutletComponent } from '@reelkit/angular';
import { storiesIconDefaults } from '../stories-icons/stories-icons';

/**
 * React and Vue put an `<svg>` straight into a button, so the stylesheet's
 * `align-items: center` centres it. Angular wraps every icon in
 * `rk-overlay-icon-outlet`, which lays itself out as `display: contents` so
 * the default `<svg>` is the flex item. A consumer's icon template may bring
 * its own wrapper element, and an unknown element with the default
 * `display: inline` blockifies unpredictably as a flex item — the icon lands
 * off centre. Each Angular overlay collapses whatever the outlet holds, and
 * nothing else in the box.
 */
const packagesDir = join(__dirname, '..', '..', '..', '..');

const _kOutletTag = 'rk-overlay-icon-outlet';

const overlays = [
  { lib: 'reelkit-angular-stories-player' },
  { lib: 'reelkit-angular-lightbox' },
  { lib: 'reelkit-angular-reel-player' },
];

const readAll = (dir: string, match: RegExp): string[] => {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...readAll(path, match));
    else if (match.test(entry.name)) out.push(readFileSync(path, 'utf8'));
  }
  return out;
};

const libDir = (lib: string) => join(packagesDir, lib, 'src', 'lib');

const components = (lib: string) =>
  readAll(libDir(lib), /\.component\.ts$/).join('\n');

const stylesheets = (lib: string) =>
  readAll(join(libDir(lib), 'styles'), /\.css$/).join('\n');

describe('icon centring', () => {
  it.each(overlays)(
    `$lib draws its icons through ${_kOutletTag}, not a lucide wrapper`,
    ({ lib }) => {
      const source = components(lib);

      expect(source).toContain(`<${_kOutletTag}`);
      expect(source).not.toContain('<lucide-angular');
    },
  );

  it.each(overlays)(
    `$lib collapses whatever ${_kOutletTag} holds, with no lucide selector left`,
    ({ lib }) => {
      const css = stylesheets(lib);
      const rule = css.match(
        new RegExp(`(^|\\n)${_kOutletTag} > \\* \\{([^}]*)\\}`),
      )?.[2];

      expect(css).not.toContain('lucide-angular');
      expect(rule).toContain('display: inline-flex');
      expect(rule).toContain('align-items: center');
      expect(rule).toContain('justify-content: center');
      expect(rule).not.toMatch(/(^|\s)(width|height):/);
    },
  );

  // A catch-all child selector also reshapes whatever else sits in the box,
  // such as the text beside the icon in the error panel.
  it('reaches the icon only, not every child of the box that holds it', () => {
    const css = stylesheets('reelkit-angular-stories-player');
    const boxes = new Set<string>();
    const source = components('reelkit-angular-stories-player');
    for (const match of source.matchAll(new RegExp(`<${_kOutletTag}`, 'g'))) {
      const before = source.slice(0, match.index);
      const owner = [...before.matchAll(/class="(rk-stories-[a-z-]+)/g)].pop();
      if (owner) boxes.add(owner[1]);
    }

    // Guards the check itself: no boxes found would pass on nothing.
    expect(boxes.size).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(css).not.toContain(`.${box} > *`);
    }
  });

  it('puts a consumer icon template straight under the outlet', () => {
    @Component({
      template: `
        <ng-template #mine><span class="my-icon">★</span></ng-template>
        <button>
          <rk-overlay-icon-outlet
            name="close"
            [icon]="mine"
            [fallback]="defaultIcons.close"
          />
        </button>
      `,
      imports: [OverlayIconOutletComponent],
    })
    class Host {
      protected readonly defaultIcons = storiesIconDefaults;
    }

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = (fixture.nativeElement as HTMLElement).querySelector(
      _kOutletTag,
    ) as HTMLElement;

    expect(host.style.display).toBe('contents');
    expect(host.querySelector(':scope > .my-icon')).not.toBeNull();
  });

  it('draws the default icon as an svg the button centres directly', () => {
    @Component({
      template: `
        <button>
          <rk-overlay-icon-outlet
            name="close"
            [fallback]="defaultIcons.close"
          />
        </button>
      `,
      imports: [OverlayIconOutletComponent],
    })
    class Host {
      protected readonly defaultIcons = storiesIconDefaults;
    }

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const icon = (fixture.nativeElement as HTMLElement).querySelector(
      'rk-overlay-icon',
    ) as HTMLElement;

    expect(icon.style.display).toBe('contents');
    expect(icon.querySelector(':scope > svg')).not.toBeNull();
  });
});
