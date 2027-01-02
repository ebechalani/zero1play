import { useEffect, useRef, type ComponentType } from 'react';
import { useSearchParams } from 'react-router';
import { Icon, type IconName } from '@zero1/art';
import { useLocale, type Phrase } from '@zero1/i18n';
import { useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { About } from './About.tsx';
import { Children } from './Children.tsx';
import { CodeAndHistory } from './CodeAndHistory.tsx';
import { ContentPart } from './ContentPart.tsx';
import { StoragePart } from './StoragePart.tsx';
import { S } from './strings.ts';
import './grown-ups.css';

const PARTS = {
  children: { icon: 'profiles', label: S.children, Content: Children },
  code: { icon: 'lock', label: S.code, Content: CodeAndHistory },
  content: { icon: 'packs', label: S.content, Content: ContentPart },
  storage: { icon: 'storage', label: S.storage, Content: StoragePart },
  about: { icon: 'info', label: S.about, Content: About },
} satisfies Record<string, { icon: IconName; label: Phrase; Content: ComponentType }>;
type Part = keyof typeof PARTS;

/** Settings of this device. Each part has its own address, so other screens can lead to it. */
export function Screen() {
  const { t } = useLocale();
  const goBack = useGoBack(paths.home);
  const [params, setParams] = useSearchParams();
  const wanted = params.get('part') ?? '';
  const part: Part = wanted in PARTS ? (wanted as Part) : 'children';
  const { Content } = PARTS[part];
  const parts = useRef<HTMLElement>(null);
  // On a phone the parts are a line to push along, and the open one has to be seen.
  useEffect(() => {
    parts.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [part]);
  const open = (id: Part) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        next.set('part', id);
        return next;
      },
      { replace: true },
    );
  return (
    <ToolPage title={t(S.title)} home onBack={(origin) => void goBack(origin)}>
      <div className="settings">
        <nav ref={parts} className="settings-nav" aria-label={t(S.parts)}>
          {(Object.keys(PARTS) as Part[]).map((id) => (
            <button key={id} type="button" aria-current={id === part ? 'page' : undefined} onClick={() => open(id)}>
              <span>
                <Icon name={PARTS[id].icon} />
              </span>
              {t(PARTS[id].label)}
            </button>
          ))}
        </nav>
        <div className="settings-content" key={part}>
          <Content />
        </div>
      </div>
    </ToolPage>
  );
}
