import { useEffect, useState, type FormEvent } from 'react';
import { Avatar, Icon, type AvatarId } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { PagerDots, RoundButton, SpeechBubble, ToyButton, useToast } from '@zero1/ui';
import { useSpeak } from '../../app/sound.ts';
import { AVATAR_NAMES } from '../../parts/avatar-names.ts';
import { AvatarPicker } from '../../parts/AvatarPicker.tsx';
import { CompanionPicker } from '../../parts/CompanionPicker.tsx';
import { randomAvatar } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { K, S } from './strings.ts';
import './players.css';

const STEPS = ['face', 'friend', 'name'] as const;
type Step = (typeof STEPS)[number];
const AGES = Array.from({ length: 10 }, (_, index) => index + 3);

export interface NewPlayerProps {
  /** A guest who wants to stay. Stars and rewards come along. */
  guest: Profile | null;
  onCancel(): void;
  onDone(player: Profile): void;
}

/**
 * Three steps to an own player: a face, a companion, a name. Every step already has
 * an answer, so children who cannot read yet only need the big button.
 */
export function NewPlayer({ guest, onCancel, onDone }: NewPlayerProps) {
  const app = useApp();
  const { t, n } = useLocale();
  const speak = useSpeak();
  const toast = useToast();
  const [index, setIndex] = useState(0);
  const [avatar, setAvatar] = useState<Profile['avatar']>(() => guest?.avatar ?? randomAvatar());
  const [companion, setCompanion] = useState(guest?.companion ?? 'zero');
  const [name, setName] = useState('');
  const [age, setAge] = useState<number | null>(guest?.age ?? null);
  const [busy, setBusy] = useState(false);
  const step: Step = STEPS[index];
  const question = { face: K.face, friend: K.friend, name: K.name }[step];
  // Whoever cannot write is called after the chosen animal.
  const nickname = t(AVATAR_NAMES[avatar.id as AvatarId] ?? K.guest);

  useEffect(() => void speak(question), [question, speak]);

  const back = () => (index === 0 ? onCancel() : setIndex(index - 1));
  const next = async (event?: FormEvent) => {
    event?.preventDefault();
    if (index < STEPS.length - 1) return setIndex(index + 1);
    if (busy) return;
    setBusy(true);
    try {
      const chosen = { name: (name.trim() || nickname).slice(0, 24), avatar, companion, age };
      if (guest) return onDone(await app.profiles.update(guest.id, { ...chosen, guest: false }));
      const player = await app.profiles.create(chosen);
      await app.profiles.select(player.id);
      onDone(player);
    } catch (error) {
      console.error('The player could not be created.', error);
      toast.error(t(S.failed));
      setBusy(false);
    }
  };

  return (
    <main className="players new-player">
      <ScreenHead title={t(guest ? K.name : K.fresh)} onBack={back}>
        <PagerDots count={STEPS.length} index={index} onChange={(wanted) => wanted < index && setIndex(wanted)} />
      </ScreenHead>
      <form className="new-player-form" onSubmit={(event) => void next(event)}>
        <div className="new-player-scroll" key={step}>
          <div className="new-player-ask" data-anchored>
            {step !== 'friend' && <CharacterView id={companion} expression={step === 'name' ? 'happy' : 'waving'} className="new-player-friend" />}
            <SpeechBubble size="lg" live tail={step === 'friend' ? 'bottom' : 'start'} onListen={() => void speak(question)}>
              {t(question)}
            </SpeechBubble>
          </div>
          {step === 'face' && (
            <div className="new-player-face">
              <div className="new-player-look">
                <Avatar {...avatar} key={avatar.id} title={nickname} className="new-player-portrait" />
                <ToyButton color="yellow" icon="refresh" sound="turn" onClick={() => setAvatar(randomAvatar())}>
                  {t(K.surprise)}
                </ToyButton>
              </div>
              <AvatarPicker value={avatar} onChange={setAvatar} />
            </div>
          )}
          {step === 'friend' && <CompanionPicker value={companion} onChange={setCompanion} />}
          {step === 'name' && (
            <div className="new-player-name">
              <label className="new-player-field">
                <Avatar {...avatar} className="new-player-stamp" />
                <span className="sr-only">{t(K.nameField)}</span>
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder={nickname} maxLength={24} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" />
                {name && <RoundButton icon="close" label={t(K.clearName)} color="white" onClick={() => setName('')} />}
              </label>
              <p className="new-player-privacy">
                <Icon name="lock" />
                {t(S.privacy)}
              </p>
              <fieldset className="new-player-ages">
                <legend>{t(K.age)}</legend>
                {AGES.map((value) => (
                  <label key={value}>
                    <input type="radio" name="age" checked={age === value} onChange={() => setAge(value)} onClick={() => age === value && setAge(null)} />
                    <span>{n(value)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
          )}
        </div>
        <div className="new-player-actions">
          <ToyButton type="submit" size="xl" color="leaf" iconEnd={step === 'name' ? 'check' : 'next'} loading={busy}>
            {t(step === 'name' ? K.done : K.next)}
          </ToyButton>
          <span className="sr-only" role="status">
            {t(K.step, { n: n(index + 1), count: n(STEPS.length) })}
          </span>
        </div>
      </form>
    </main>
  );
}
