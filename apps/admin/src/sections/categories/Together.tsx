import { useState, type ReactNode } from 'react';
import { LANGS, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, IconButton, RadioCards } from '@zero1/ui';
import { P, S } from './strings.ts';

/** What can be done with everything that is ticked. It floats above the end of the list. */
export function TogetherBar({ count, onClear, children }: { count: number; onClear(): void; children: ReactNode }) {
  const { t, tn } = useLocale();
  if (count === 0) return null;
  return (
    <div className="together" role="region" aria-label={t(S.chosenBar)}>
      <IconButton icon="close" label={t(S.chooseNone)} onClick={onClear} />
      <strong role="status">{tn(P.chosen, count)}</strong>
      {children}
    </div>
  );
}

interface JoinDialogProps {
  text: string;
  note?: string;
  options: readonly { id: string; name: LocalizedText; detail: string }[];
  onJoin(id: string): void;
  onClose(): void;
}

/** Several things become one. Which name stays? Exists as long as it is open. */
export function JoinDialog({ text, note, options, onJoin, onClose }: JoinDialogProps) {
  const { t, lang } = useLocale();
  const [kept, setKept] = useState(options[0].id);
  return (
    <Dialog
      open
      onClose={onClose}
      onSubmit={() => onJoin(kept)}
      size="sm"
      icon="link"
      title={t(S.joinTags)}
      description={text}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button type="submit" variant="primary">
            {t(S.join)}
          </Button>
        </>
      }
    >
      <div className="entry">
        <RadioCards
          label={t(S.joinTags)}
          hideLabel
          value={kept}
          onChange={setKept}
          columns={1}
          options={options.map(({ id, name, detail }) => ({
            value: id,
            label: t(name),
            description: (
              <>
                <span className="join-names">
                  {LANGS.filter((one) => one !== lang && name[one]).map((one) => (
                    <bdi key={one} lang={one}>
                      {name[one]}
                    </bdi>
                  ))}
                </span>
                {detail}
              </>
            ),
          }))}
        />
        {note && <p className="quiet">{note}</p>}
      </div>
    </Dialog>
  );
}
