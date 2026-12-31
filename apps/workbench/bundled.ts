import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const CONFIG = fileURLToPath(new URL('./vite.config.ts', import.meta.url));
const MAIN = fileURLToPath(new URL('./src/main.tsx', import.meta.url));
/** So many demos stay ready. Each one takes a few megabytes. */
const KEPT = 40;
const TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };

interface Bundle {
  startedAt: number;
  page: string;
  /** Everything the demo is made from. When one of these files changes, the demo is put together again. */
  sources: Set<string>;
}

/**
 * Sends a demo to the browser as a few files instead of four hundred modules, so that a picture of it takes
 * about one second and not ten. It is put together again as soon as one of its files has changed.
 * With `&modules` in the address, or when that is not possible, the page comes in the usual way.
 */
export function bundledDemos(): Plugin {
  const bundles = new Map<string, Promise<Bundle | null>>();
  const assets = new Map<string, string | Uint8Array>();
  const changes = new Map<string, number>();
  /** Style sheets import each other without telling. Those that everybody shares count for every demo. */
  let stylesChangedAt = 0;

  async function make(key: string): Promise<Bundle | null> {
    const startedAt = Date.now();
    const sources = new Set<string>();
    const [area, ...rest] = key.split('/');
    const file = `../../../${area === 'play' || area === 'admin' ? 'apps' : 'packages'}/${area}/src/${rest.join('/')}.demo.tsx`;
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
            return `${code.slice(0, from)}const files = { ${JSON.stringify(file)}: () => import(${JSON.stringify(file)}) };${code.slice(to)}`;
          },
          moduleParsed: ({ id }) => void sources.add(id.split('?')[0]),
        },
      ],
    }).catch((error) => (console.error("BUNDLE", error?.message ?? error), null));
    if (!result || !('output' in result)) return null;
    let page = '';
    for (const output of result.output) {
      const body = output.type === 'chunk' ? output.code : output.source;
      if (output.fileName === 'index.html') page = String(body);
      else assets.set(`/${output.fileName}`, body);
    }
    return { startedAt, page, sources };
  }

  async function bundleOf(key: string): Promise<Bundle | null> {
    const ready = await bundles.get(key);
    const isFresh = ready && stylesChangedAt < ready.startedAt && ![...ready.sources].some((source) => (changes.get(source) ?? 0) >= ready.startedAt);
    if (!isFresh) {
      const wanted = make(key);
      bundles.delete(key);
      bundles.set(key, wanted);
      if (bundles.size > KEPT) bundles.delete(bundles.keys().next().value!);
    }
    return (await bundles.get(key)) ?? null;
  }

  return {
    name: 'bundled-demos',
    apply: 'serve',
    configureServer(server) {
      server.watcher.on('all', (_, file) => {
        changes.set(file, Date.now());
        if (file.endsWith('.css') && !file.includes('/engines/')) stylesChangedAt = Date.now();
      });
      server.middlewares.use((request, response, next) => {
        const { pathname, searchParams } = new URL(request.url ?? '/', 'http://workbench');
        const send = (body: string | Uint8Array, type: string, keep: boolean) => {
          response.writeHead(200, { 'content-type': TYPES[type] ?? 'application/octet-stream', 'cache-control': keep ? 'max-age=31536000, immutable' : 'no-cache' });
          response.end(body);
        };
        const asset = assets.get(pathname);
        if (asset !== undefined) return send(asset, pathname.split('.').at(-1)!, true);
        const key = searchParams.get('demo');
        if (pathname !== '/' || !key || searchParams.has('modules')) return next();
        void bundleOf(key).then((bundle) => (bundle ? send(bundle.page, 'html', false) : next()), next);
      });
    },
  };
}
