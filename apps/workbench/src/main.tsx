// Development only. Shows one export of a `*.demo.tsx` file by itself:
//   http://localhost:5199/?demo=engines/memory/memory#Easy&lang=ar
// Every exported component of a demo file is one demo.
import '@zero1/ui/styles.css';
import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { setUpKeyboard } from '@zero1/ui';

const files = import.meta.glob<Record<string, ComponentType>>([
  '../../../packages/*/src/**/*.demo.tsx',
  '../../../apps/*/src/**/*.demo.tsx',
]);
/** `packages/engines/src/memory/memory.demo.tsx` becomes `engines/memory/memory`. */
const keyOf = (path: string) => path.replace(/^(\.\.\/)+(packages|apps)\//, '').replace('/src/', '/').replace('.demo.tsx', '');
const byKey = new Map(Object.entries(files).map(([path, load]) => [keyOf(path), load]));

const params = new URLSearchParams(location.search);
const lang = params.get('lang') ?? 'en';
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
if (params.has('reduced')) document.documentElement.dataset.motion = 'reduced';

setUpKeyboard();
const root = createRoot(document.getElementById('root')!);
const key = params.get('demo');
const load = key ? byKey.get(key) : undefined;

if (load) {
  // A broken import would otherwise only leave an empty page.
  const module = await load().catch((error: unknown) => {
    console.error(`The demo could not be loaded. ${error}`);
    return { LoadError: () => <pre className="p-8 text-coral-deep">{String(error)}</pre> } as Record<string, ComponentType>;
  });
  const names = Object.keys(module).filter((name) => typeof module[name] === 'function');
  const name = 'LoadError' in module ? 'LoadError' : (params.get('name') ?? names[0]);
  const Demo = module[name];
  root.render(
    Demo ? (
      <StrictMode>
        <Demo />
      </StrictMode>
    ) : (
      <p>No demo called {name}. Available: {names.join(', ')}</p>
    ),
  );
} else {
  const list = await Promise.all([...byKey].map(async ([id, open]) => [id, Object.keys(await open().catch(() => ({})))] as const));
  root.render(
    <main className="p-8">
      <h1 className="mb-4 text-3xl">Zero1 workbench</h1>
      {list.map(([id, names]) => (
        <section key={id} className="mb-3">
          <h2 className="text-lg">{id}</h2>
          {names.map((name) => (
            <a key={name} className="me-4 text-blue underline" href={`?demo=${id}&name=${name}&lang=${lang}`}>
              {name}
            </a>
          ))}
        </section>
      ))}
    </main>,
  );
}
