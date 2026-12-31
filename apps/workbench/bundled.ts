import { globSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';

const PROJECT = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const CONFIG = fileURLToPath(new URL('./vite.config.ts', import.meta.url));
const MAIN = fileURLToPath(new URL('./src/main.tsx', import.meta.url));
const changedAt = (file: string) => statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? Infinity;
/** So many finished demos stay in memory, a few megabytes each. */
const KEPT = 30;
const TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };

interface Bundle {
  startedAt: number;
  page: string;
  assets: Map<string, string | Uint8Array>;
  /** Everything the demo is made from. When one of these files changes, the demo is put together again. */
  sources: Set<string>;
}

async function make(key: string): Promise<Bundle | null> {
  // Style sheets import each other without telling, so all shared ones count for every demo.
  const styles = globSync('packages/{ui,i18n,art,audio,engine-sdk,player,studio}/src/**/*.css', { cwd: PROJECT });
  const bundle: Bundle = { startedAt: Date.now(), page: '', assets: new Map(), sources: new Set(styles.map((file) => PROJECT + file)) };
  const [area, ...rest] = key.split('/');
  const demo = JSON.stringify(`../../../${area === 'play' || area === 'admin' ? 'apps' : 'packages'}/${area}/src/${rest.join('/')}.demo.tsx`);
  const result = await build({
    root: ROOT, configFile: CONFIG, logLevel: 'silent',
    build: { write: false, minify: false, cssMinify: false, modulePreload: false, reportCompressedSize: false, copyPublicDir: false, assetsInlineLimit: 0 },
    plugins: [
      {
        name: 'only-this-demo',
        enforce: 'pre',
        transform(code, id) {
          if (id !== MAIN) return;
          const from = code.indexOf('const files = import.meta.glob');
          const to = code.indexOf(']);', from) + 3;
          return `${code.slice(0, from)}const files = { ${demo}: () => import(${demo}) };${code.slice(to)}`;
        },
        moduleParsed({ id }) {
          if (id.startsWith(PROJECT) && !id.includes('/node_modules/')) bundle.sources.add(id.split('?')[0]);
        },
      },
    ],
  }).catch(() => null);
  if (!result || !('output' in result)) return null;
  for (const output of result.output) {
    const body = output.type === 'chunk' ? output.code : output.source;
    if (output.fileName === 'index.html') bundle.page = String(body);
    else bundle.assets.set(`/${output.fileName}`, body);
  }
  return bundle;
}

/**
 * Sends a demo to the browser as a few files instead of four hundred modules, so that a picture of it takes
 * much less time. It is put together again as soon as one of its files has changed.
 * With `&modules` in the address, or when that is not possible, the page comes in the usual way.
 */
export function bundledDemos(): Plugin {
  const bundles = new Map<string, Promise<Bundle | null>>();
  /** Also the versions before the last change, for pages that are still loading. */
  const finished: Bundle[] = [];

  async function bundleOf(key: string): Promise<Bundle | null> {
    for (;;) {
      const making = bundles.get(key);
      const ready = await making;
      if (ready && ![...ready.sources].some((source) => changedAt(source) >= ready.startedAt)) return ready;
      // Somebody else may have begun to put it together meanwhile.
      if (bundles.get(key) !== making) continue;
      const wanted = make(key);
      bundles.set(key, wanted);
      const bundle = await wanted;
      if (bundle) finished.push(bundle);
      const [oldest] = finished.length > KEPT ? finished.splice(0, 1) : [];
      for (const [other, promise] of bundles) if (oldest && (await promise) === oldest) bundles.delete(other);
      return bundle;
    }
  }

  return {
    name: 'bundled-demos',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const { pathname, searchParams } = new URL(request.url ?? '/', 'http://workbench');
        const send = (body: string | Uint8Array, type: string, keep: boolean) => {
          response.writeHead(200, { 'content-type': TYPES[type] ?? 'application/octet-stream', 'cache-control': keep ? 'max-age=31536000, immutable' : 'no-cache' });
          response.end(body);
        };
        const asset = finished.findLast(({ assets }) => assets.has(pathname))?.assets.get(pathname);
        if (asset !== undefined) return send(asset, pathname.split('.').at(-1)!, true);
        const key = searchParams.get('demo');
        if (pathname !== '/' || !key || searchParams.has('modules')) return next();
        void bundleOf(key).then((bundle) => (bundle ? send(bundle.page, 'html', false) : next()), next);
      });
    },
  };
}
