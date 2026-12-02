import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import * as icons from './icons';

const require = createRequire(__filename);
const corePackageDir = join(__dirname, '..', '..', '..');
const coreIndex = join(__dirname, '..', '..', 'index.ts');

const _kPinnedLucideVersion = '0.562.0';

type LucideAttribute =
  | 'd'
  | 'x1'
  | 'y1'
  | 'x2'
  | 'y2'
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'rx';
type LucideNode = [string, Record<LucideAttribute, string>];

// Lucide draws some glyphs with `<line>` and `<rect>`; the copies are paths
// with the same geometry, so the comparison converts Lucide's elements first.
const toPath = ([tag, attrs]: LucideNode): string => {
  if (tag === 'path') return attrs.d;
  if (tag === 'line') {
    return `M${attrs.x1} ${attrs.y1} ${attrs.x2} ${attrs.y2}`;
  }
  if (tag === 'rect') {
    const x = Number(attrs.x);
    const y = Number(attrs.y);
    const width = Number(attrs.width);
    const height = Number(attrs.height);
    const r = Number(attrs.rx);
    const arc = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
    return (
      `M${x + r} ${y}h${width - 2 * r}${arc(r, r)}v${height - 2 * r}` +
      `${arc(-r, r)}h${-(width - 2 * r)}${arc(-r, -r)}V${y + r}${arc(r, -r)}z`
    );
  }
  throw new Error(`Unexpected Lucide element <${tag}>`);
};

const _kLucideNames: Record<keyof typeof icons, string> = {
  kIconX: 'x',
  kIconChevronLeft: 'chevron-left',
  kIconChevronRight: 'chevron-right',
  kIconChevronUp: 'chevron-up',
  kIconChevronDown: 'chevron-down',
  kIconVolume2: 'volume-2',
  kIconVolumeX: 'volume-x',
  kIconPlay: 'play',
  kIconPause: 'pause',
  kIconMaximize: 'maximize',
  kIconMinimize: 'minimize',
  kIconDownload: 'download',
  kIconHeart: 'heart',
  kIconImageOff: 'image-off',
};

const normalise = (d: string) =>
  d
    .replace(/([a-zA-Z])/g, ' $1 ')
    .replace(/-/g, ' -')
    .replace(/[\s,]+/g, ' ')
    .trim();

describe('default overlay icons', () => {
  it('has one export per glyph the overlays draw', () => {
    expect(Object.keys(icons).sort()).toEqual(
      Object.keys(_kLucideNames).sort(),
    );
  });

  it(`matches the Lucide ${_kPinnedLucideVersion} geometry glyph for glyph`, async () => {
    const lucideVersion = (
      require('lucide-react/package.json') as { version: string }
    ).version;
    // A newer Lucide in the workspace does not change the copies; it only
    // means this comparison no longer checks the pinned source.
    if (lucideVersion !== _kPinnedLucideVersion) {
      console.warn(
        `lucide-react ${lucideVersion} installed; icons were copied from ${_kPinnedLucideVersion}`,
      );
    }

    for (const [exportName, lucideName] of Object.entries(_kLucideNames)) {
      const module = (await import(
        `lucide-react/dist/esm/icons/${lucideName}.js`
      )) as { __iconNode: LucideNode[] };
      const expected = module.__iconNode.map(toPath).map(normalise);
      const actual = icons[exportName as keyof typeof icons].map(normalise);
      expect(actual, exportName).toEqual(expected);
    }
  });

  it('ships the Lucide ISC and Feather MIT notices in the packed LICENSE', () => {
    const license = readFileSync(join(corePackageDir, 'LICENSE'), 'utf8');
    expect(license).toContain(`Lucide ${_kPinnedLucideVersion}`);
    expect(license).toContain('ISC License');
    expect(license).toContain('Lucide Contributors');
    expect(license).toContain(
      'The MIT License (MIT) (for portions derived from Feather)',
    );
    expect(license).toContain('Cole Bemis');

    // npm always packs a root LICENSE file whatever `files` lists, unless the
    // list excludes it explicitly.
    const manifest = JSON.parse(
      readFileSync(join(corePackageDir, 'package.json'), 'utf8'),
    ) as { files?: string[] };
    expect(manifest.files ?? []).not.toContain('!LICENSE');
  });

  // esbuild refuses to start inside the jsdom test environment, so the
  // production bundle is built by a plain Node process running Vite.
  const kBundleScript = `
    import { build } from 'vite';
    const result = await build({
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        minify: false,
        lib: { entry: process.argv[1], formats: ['es'] },
      },
    });
    const outputs = Array.isArray(result) ? result : [result];
    process.stdout.write(
      outputs.flatMap((o) => o.output).map((c) => c.code ?? '').join('\\n'),
    );
  `;

  const bundle = (entry: string): string => {
    const dir = mkdtempSync(join(tmpdir(), 'reelkit-icons-'));
    try {
      const entryFile = join(dir, 'entry.ts');
      writeFileSync(entryFile, entry);
      return execFileSync(
        process.execPath,
        ['--input-type=module', '-e', kBundleScript, entryFile],
        { cwd: corePackageDir, encoding: 'utf8' },
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it('leaves the icon data out of a bundle that uses only the slider', () => {
    const code = bundle(
      `import { createSliderController } from ${JSON.stringify(coreIndex)};\n` +
        'console.log(createSliderController);',
    );
    expect(code).toContain('createSliderController');
    for (const paths of Object.values(icons)) {
      for (const d of paths) expect(code).not.toContain(d);
    }
  }, 30_000);

  it('keeps only the imported glyph in a bundle that uses one icon', () => {
    const code = bundle(
      `import { kIconX } from ${JSON.stringify(coreIndex)};\n` +
        'console.log(kIconX);',
    );
    expect(code).toContain(icons.kIconX[0]);
    expect(code).not.toContain(icons.kIconHeart[0]);
  }, 30_000);
});
