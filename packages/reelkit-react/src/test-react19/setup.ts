import Module from 'node:module';

// The React 19 copies are installed under the `react-19` and `react-dom-19`
// aliases, beside the workspace's React 18. pnpm resolves the `react` peer of
// `react-dom-19` to React 18, and react-dom is CommonJS, so its
// `require('react')` goes through Node rather than Vite's aliases. Redirecting
// those requests here keeps a single React 19 copy in this test project.
const kRedirects: Record<string, string> = {
  react: 'react-19',
  'react-dom': 'react-dom-19',
};

type ResolveFilename = (request: string, ...rest: unknown[]) => string;

const moduleWithResolver = Module as unknown as {
  _resolveFilename: ResolveFilename;
};
const originalResolve = moduleWithResolver._resolveFilename;

moduleWithResolver._resolveFilename = function (
  this: unknown,
  request: string,
  ...rest: unknown[]
): string {
  const [name, ...subpath] = request.split('/');
  const target = kRedirects[name];
  const redirected = target ? [target, ...subpath].join('/') : request;
  return originalResolve.call(this, redirected, ...rest);
};

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
