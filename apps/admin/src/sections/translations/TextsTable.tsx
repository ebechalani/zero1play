import { Fragment, memo, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { LANG_INFO, LANGS } from '@zero1/core';
import { useLocale, type Phrase } from '@zero1/i18n';
import { engineIcon } from '@zero1/player';
import { gameName } from '../activities/strings.ts';
import { useStandStill } from '../library/useStandStill.ts';
import type { Edits } from './edits.ts';
import { numbersOf } from './numbers.ts';
import type { NamedPlace, Place } from './places.ts';
import { GROUPS, PLACE_ICONS, PLACES } from './strings.ts';
import { TextCell } from './TextCell.tsx';
import type { Text } from './texts.ts';

export const placeName = ({ id, group }: Place): Phrase => (group === 'games' ? gameName(id) : PLACES[id as NamedPlace]);
const placeIcon = ({ id, group }: Place): IconName => (group === 'games' ? engineIcon(id) : PLACE_ICONS[id as NamedPlace]);

/** Texts in three languages side by side. Enter goes down in a language, Tab goes on to the next one. */
export function TextsTable({ texts, edits }: { texts: readonly Text[]; edits: Edits }) {
  const { t } = useLocale();
  const table = useRef<HTMLTableElement>(null);
  useStandStill(table);
  const onKeyDown = (event: KeyboardEvent) => {
    const field = event.target;
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(field instanceof HTMLTextAreaElement)) return;
    event.preventDefault();
    const column = [...table.current!.querySelectorAll<HTMLTextAreaElement>(`textarea[lang=${field.lang}]`)];
    column[column.indexOf(field) + (event.shiftKey ? -1 : 1)]?.focus();
  };
  return (
    <div>
      <table
        ref={table}
        className="texts"
        onKeyDown={onKeyDown}
        // Leaving the table is a good moment to save.
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && void edits.save()}
      >
        <thead>
          <tr>
            {LANGS.map((lang) => (
              <th key={lang} scope="col">
                <span lang={lang} dir={LANG_INFO[lang].dir}>
                  {LANG_INFO[lang].nativeName}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {texts.map((text, index) => (
          <Fragment key={text.id}>
            {text.place !== texts[index - 1]?.place && (
              <tbody className="texts-place">
                <tr>
                  <th scope="colgroup" colSpan={LANGS.length}>
                    <span>
                      <Icon name={placeIcon(text.place)} />
                      {t(placeName(text.place))}
                      <small>{t(GROUPS[text.place.group])}</small>
                    </span>
                  </th>
                </tr>
              </tbody>
            )}
            <Row text={text} edits={edits} />
          </Fragment>
        ))}
      </table>
    </div>
  );
}

const Row = memo(function Row({ text, edits }: { text: Text; edits: Edits }) {
  const locale = useLocale();
  return (
    <tbody>
      <tr>
        {LANGS.map((lang) => {
          const phrases = text.phrases.filter((phrase) => phrase[lang]);
          const forms = phrases.flatMap(({ form }) => form ?? []);
          return (
            <td key={lang} dir={LANG_INFO[lang].dir} style={{ '--lang': `"${LANG_INFO[lang].shortName}"` } as CSSProperties}>
              {phrases.map((phrase) => (
                <TextCell key={phrase.id} phrase={phrase} lang={lang} numbers={phrase.form && numbersOf(lang, forms, phrase.form, locale)} edits={edits} />
              ))}
            </td>
          );
        })}
      </tr>
    </tbody>
  );
});
