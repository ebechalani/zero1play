import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Plate, ToyButton } from '@zero1/ui';
import { K } from './strings.ts';

/** For addresses of games that are not on this device, for example after a pack was removed. */
export function Missing({ onBack }: { onBack(): void }) {
  const { t } = useLocale();
  return (
    <main className="flex h-full flex-col items-center justify-center gap-6 bg-sky p-6 text-center">
      <Mascot who="zero" expression="thinking" className="h-[38vh]" />
      <Plate level={1} color="yellow">
        {t(K.gone)}
      </Plate>
      <p className="max-w-xl text-xl">{t(K.goneText)}</p>
      <ToyButton size="lg" icon="back" onClick={onBack}>
        {t(K.back)}
      </ToyButton>
    </main>
  );
}
