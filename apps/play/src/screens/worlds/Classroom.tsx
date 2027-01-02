import { useLocale } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { ActivityCards } from '../../parts/ActivityCards.tsx';
import { CLASSROOM, useMade } from '../../parts/activities.ts';
import { placeOf } from './place.ts';
import { K, S } from './strings.ts';

/** What teachers and parents made on this device, the newest first. Children choose freely. */
export function Classroom() {
  const { t } = useLocale();
  const go = useGo();
  const made = useMade();
  if (made.length > 0) return <ActivityCards className="classroom" items={made} from={paths.world(CLASSROOM)} />;
  return (
    <div className="classroom-empty">
      <p className="font-display text-2xl font-semibold">{t(K.classroomEmpty)}</p>
      <p className="mt-2 text-ink-2">{t(S.classroomText)}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button icon="create" variant="primary" onClick={(event) => void go(paths.create, { origin: event })}>
          {t(S.create)}
        </Button>
        <Button icon="grid" onClick={(event) => void go(placeOf({ from: paths.world(CLASSROOM) }), { origin: event })}>
          {t(K.allGames)}
        </Button>
      </div>
    </div>
  );
}
