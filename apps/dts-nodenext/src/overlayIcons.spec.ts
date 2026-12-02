import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The overlays draw their own icons, so lucide is nobody's dependency: a
 * consumer with their own icon set never gets it in their tree. Each overlay
 * kind also names its icons the same way in every binding, so an `icons` map
 * written for React carries over to Vue and Angular unchanged.
 */
const packagesDir = join(import.meta.dirname, '../../../packages');

const kinds = ['lightbox', 'reel-player', 'stories-player'] as const;
const bindings = ['react', 'vue', 'angular'] as const;

const overlays = kinds.flatMap((kind) =>
  bindings.map((binding) => ({
    kind,
    binding,
    dir: join(packagesDir, `reelkit-${binding}-${kind}`),
    // Vite builds into the package; ng-packagr into the workspace's dist.
    dist:
      binding === 'angular'
        ? join(
            packagesDir,
            '..',
            'dist',
            'packages',
            `reelkit-${binding}-${kind}`,
          )
        : join(packagesDir, `reelkit-${binding}-${kind}`, 'dist'),
  })),
);

const filesUnder = (dir: string, match: RegExp): string[] => {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(path, match));
    else if (match.test(entry.name)) out.push(path);
  }
  return out;
};

const lucideSpecifier = /['"]lucide-(react|vue-next|angular)['"/]/;

describe('lucide is no overlay dependency', () => {
  it.each(overlays)('$binding $kind lists no lucide package', ({ dir }) => {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const named = [
      'dependencies',
      'peerDependencies',
      'peerDependenciesMeta',
      'optionalDependencies',
    ].flatMap((field) => Object.keys(pkg[field] ?? {}));

    expect(named.filter((name) => name.startsWith('lucide'))).toEqual([]);
  });

  it.each(overlays)(
    '$binding $kind source imports nothing from lucide',
    ({ dir }) => {
      const offenders = filesUnder(join(dir, 'src'), /\.(tsx?|mts)$/)
        .filter((path) => !/\.spec\.tsx?$/.test(path))
        .filter((path) => lucideSpecifier.test(readFileSync(path, 'utf8')));

      expect(offenders).toEqual([]);
    },
  );

  it.each(overlays)(
    '$binding $kind build output names no lucide module',
    ({ dist }) => {
      const built = filesUnder(dist, /\.(m?js|d\.ts)$/);
      const offenders = built.filter((path) =>
        lucideSpecifier.test(readFileSync(path, 'utf8')),
      );

      expect(offenders).toEqual([]);
    },
  );
});

const _kAngularIconFiles: Record<(typeof kinds)[number], string> = {
  lightbox: 'lightbox-icons/lightbox-icons.ts',
  'reel-player': 'reel-player-icons/reel-player-icons.ts',
  'stories-player': 'stories-icons/stories-icons.ts',
};

const iconKeysOf = (
  binding: (typeof bindings)[number],
  kind: (typeof kinds)[number],
): string[] => {
  const lib = join(packagesDir, `reelkit-${binding}-${kind}`, 'src', 'lib');
  const file = {
    react: 'icons.tsx',
    vue: 'icons.ts',
    angular: _kAngularIconFiles[kind],
  }[binding];
  const source = readFileSync(join(lib, file), 'utf8');
  const union = source.match(/export type \w+IconKey =([^;]+);/)?.[1] ?? '';
  return [...union.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]).sort();
};

describe('icon names', () => {
  it.each(kinds)('are the same for the %s in every binding', (kind) => {
    const react = iconKeysOf('react', kind);

    expect(react.length).toBeGreaterThan(0);
    expect(iconKeysOf('vue', kind)).toEqual(react);
    expect(iconKeysOf('angular', kind)).toEqual(react);
  });
});
