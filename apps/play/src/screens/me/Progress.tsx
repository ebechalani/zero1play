import { useSearchParams } from 'react-router';
import { TeacherGate } from '../../app/TeacherGate.tsx';
import { usePlayer } from '../../parts/players.ts';
import { Passport } from './passport/Passport.tsx';
import { Report } from './report/Report.tsx';

/** What somebody has done so far: a passport for the child itself, and with `?child=` a report for grown-ups. */
export function Screen() {
  const [params] = useSearchParams();
  const childId = params.get('child');
  if (childId === null) return <OwnPassport />;
  return (
    <TeacherGate>
      <Report key={childId} childId={childId} />
    </TeacherGate>
  );
}

function OwnPassport() {
  const player = usePlayer();
  return player && <Passport key={player.id} player={player} />;
}
