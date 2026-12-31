import { useLocale } from '@zero1/i18n';
import { ToyButton } from '@zero1/ui';
import { Notice } from '../../app/Notice.tsx';
import { K } from './strings.ts';

/** For addresses of games that are not on this device, for example after a pack was removed. */
export function Missing({ onBack }: { onBack(): void }) {
  const { t } = useLocale();
  return (
    <Notice who="zero" expression="thinking" title={t(K.gone)} text={t(K.goneText)}>
      <ToyButton size="lg" icon="back" onClick={onBack}>
        {t(K.back)}
      </ToyButton>
    </Notice>
  );
}
