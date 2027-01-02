import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@zero1/art';
import { changeScene, EXPRESSIONS, hasText, LANG_INFO, newLine, pickText, type DialogueLine, type DialogueScene, type Expression, type Resource } from '@zero1/core';
import { CharacterView, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Field, IconButton, Popover, TextArea } from '@zero1/ui';
import { useRoom } from '../editor/useRoom.ts';
import { VoiceRecorder } from '../editor/VoiceRecorder.tsx';
import { moved, SortableList } from '../SortableList.tsx';
import { useStory } from './context.ts';
import { LOOKS, S } from './strings.ts';

const MOST_LINES = 20;
/** More than this no longer fits on the stage of a phone. */
export const MOST_LETTERS = 160;
const MASCOTS = ['zero', 'one'];

/** Lines have no id of their own. This one stays with a line wherever it is moved, and whatever becomes of its words. */
const ids = new WeakMap<DialogueLine, string>();
let lastId = 0;
function idOf(line: DialogueLine): string {
  if (!ids.has(line)) ids.set(line, `line-${++lastId}`);
  return ids.get(line)!;
}

/** A mascot looks different every time. Others have a picture for some expressions, or only one. */
const looksOf = (id: string, resource: Resource | undefined): readonly Expression[] =>
  resource?.rig || MASCOTS.includes(id) ? EXPRESSIONS : EXPRESSIONS.filter((look) => resource?.expressions?.[look] !== undefined);

export function useCharacterName(): (id: string) => string {
  const library = useLibrary();
  const { t } = useLocale();
  return (id) => t(library.resource(id)?.name) || (id === 'one' ? 'One' : 'Zero');
}

/** What is said in a scene, line by line, like the text of a play. */
export function Lines({ scene }: { scene: DialogueScene }) {
  const { change, lang, line, setLine, takeFocus } = useStory();
  const { t } = useLocale();
  const characterName = useCharacterName();
  const list = useRef<HTMLDivElement>(null);
  /** The line that gets the keyboard as soon as it is there. */
  const wanted = useRef<number | null>(null);
  /** The line whose voice is about to be recorded. */
  const [voiceOf, setVoiceOf] = useState<string | null>(null);
  const { lines } = scene;

  useLayoutEffect(() => {
    if (takeFocus('words')) wanted.current = 0;
    if (wanted.current === null) return;
    list.current?.querySelectorAll('textarea')[wanted.current]?.focus();
    wanted.current = null;
  });

  const setLines = (next: (lines: DialogueLine[]) => DialogueLine[], kind?: string) =>
    change(
      (story) =>
        changeScene(story, scene.id, (one) => {
          if (one.type !== 'dialogue') return one;
          const lines = next(one.lines);
          return lines === one.lines ? one : { ...one, lines };
        }),
      kind,
    );
  const set = (id: string, change: (line: DialogueLine) => Partial<DialogueLine>, kind?: string) =>
    setLines((all) => {
      // Somebody may have taken the line away while its voice was still being recorded.
      if (!all.some((one) => idOf(one) === id)) return all;
      const next = all.map((one) => (idOf(one) === id ? { ...one, ...change(one) } : one));
      next.forEach((one, i) => ids.set(one, idOf(all[i])));
      return next;
    }, kind);
  const addAfter = (index: number) => {
    setLines((all) => [...all.slice(0, index + 1), newLine(all.slice(0, index + 1)), ...all.slice(index + 1)]);
    setLine(index + 1);
    wanted.current = index + 1;
  };
  const remove = (index: number) => {
    setLines((all) => all.filter((_, i) => i !== index));
    setVoiceOf(null);
    setLine(Math.max(0, index - 1));
    wanted.current = Math.max(0, index - 1);
  };
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const text = lines[index].text[lang] ?? '';
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const next = lines[index + 1];
      if (next && !Object.values(next.text).some((one) => one?.trim())) list.current?.querySelectorAll('textarea')[index + 1]?.focus();
      else if (text.trim() && lines.length < MOST_LINES) addAfter(index);
    } else if (event.key === 'Backspace' && lines.length > 1 && !Object.values(lines[index].text).some(Boolean)) {
      event.preventDefault();
      remove(index);
    }
  };

  return (
    <Field group label={t(S.lines)} help={t(S.enter)} className="st-lines-field">
      <div ref={list}>
        <SortableList
          className="st-lines"
          items={lines}
          keyOf={idOf}
          nameOf={(one) => pickText(one.text, lang) || characterName(one.speaker)}
          onMove={(from, to) => {
            setLines((all) => moved(all, from, to));
            setLine(to);
          }}
        >
          {(one, index, handle) => {
            const name = characterName(one.speaker);
            const recording = one.voice[lang];
            const id = idOf(one);
            const showOnStage = () => index !== line && setLine(index);
            return (
              // In Safari, a button that is clicked does not take the focus.
              <div className="st-line" data-active={index === line || undefined} onFocus={showOnStage} onPointerDownCapture={showOnStage}>
                <Speaker line={one} onChange={(part) => set(id, () => part)} />
                <div className="st-line-words">
                  <div className="st-line-box">
                    <TextArea
                      hideLabel
                      label={t(S.says, { name })}
                      lang={lang}
                      dir={LANG_INFO[lang].dir}
                      rows={2}
                      maxLength={MOST_LETTERS}
                      // What it says in another language helps whoever translates it.
                      placeholder={pickText(one.text, lang) || t(S.says, { name })}
                      value={one.text[lang] ?? ''}
                      onChange={(text) => set(id, (now) => ({ text: withText(now.text, lang, text) }), `${id}:${lang}`)}
                      onKeyDown={(event) => onKeyDown(event, index)}
                    />
                    {!recording && hasText(one.text, lang) && <IconButton icon="microphone" size="sm" label={t(S.voice)} pressed={voiceOf === id} onClick={() => setVoiceOf(voiceOf === id ? null : id)} />}
                  </div>
                  {(voiceOf === id || recording) && <VoiceRecorder key={lang} value={recording} onChange={(file) => set(id, (now) => ({ voice: { ...now.voice, [lang]: file } }))} />}
                </div>
                <div className="st-line-tools">
                  {lines.length > 1 && handle}
                  {lines.length > 1 && <IconButton icon="trash" size="sm" label={t(S.removeLine)} onClick={() => remove(index)} />}
                </div>
              </div>
            );
          }}
        </SortableList>
      </div>
      {lines.length < MOST_LINES && (
        <Button size="sm" icon="plus" className="st-add-line" onClick={() => addAfter(lines.length - 1)}>
          {t(S.addLine)}
        </Button>
      )}
    </Field>
  );
}

/** Empty texts are left out, so that a language counts only when something is written in it. */
export function withText<T extends Partial<Record<string, string>>>(text: T, lang: string, words: string): T {
  const next = { ...text, [lang]: words };
  if (!words) delete next[lang];
  return next;
}

/** Who says a line, and with which face. */
function Speaker({ line, onChange }: { line: DialogueLine; onChange(part: Partial<DialogueLine>): void }) {
  const { story, pick } = useStory();
  const library = useLibrary();
  const { t } = useLocale();
  const characterName = useCharacterName();
  const { speaker } = line;
  const expression = line.expression as Expression;
  const everybody = [...new Set([...MASCOTS, ...story.scenes.flatMap((scene) => (scene.type === 'dialogue' ? scene.lines.map((one) => one.speaker) : []))])];
  const looks = looksOf(speaker, library.resource(speaker));
  const isNarrow = useRoom() === 'narrow';
  const chooseOther = async () => {
    const chosen = await pick({ title: S.who, kinds: ['character'], max: 1, selected: MASCOTS.includes(speaker) ? [] : [speaker] });
    if (chosen) onChange({ speaker: chosen[0] });
  };
  return (
    <Popover
      label={t(S.who)}
      // Beside the stage, so that the new face can be seen there.
      side={isNarrow ? 'bottom' : 'start'}
      align="start"
      className="st-cast"
      trigger={
        <button type="button" className="st-speaker" aria-label={t(S.speaker, { name: characterName(speaker), look: t(LOOKS[expression]) })}>
          <CharacterView id={speaker} expression={expression} still />
          <span className="st-speaker-more">
            <Icon name="chevron-down" />
          </span>
        </button>
      }
    >
      {(close) => (
        <>
          <h3>{t(S.who)}</h3>
          <div className="ed-cast">
            {everybody.map((id) => (
              <button key={id} type="button" aria-pressed={id === speaker} onClick={() => onChange({ speaker: id })}>
                <CharacterView id={id} still />
                {characterName(id)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                close();
                void chooseOther();
              }}
            >
              <Icon name="character" />
              {t(S.other)}
            </button>
          </div>
          {looks.length > 1 && (
            <>
              <h3>{t(S.how)}</h3>
              <div className="st-looks">
                {looks.map((look) => (
                  <button key={look} type="button" aria-pressed={look === expression} onClick={() => onChange({ expression: look })}>
                    <CharacterView id={speaker} expression={look} still />
                    {t(LOOKS[look])}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Popover>
  );
}
