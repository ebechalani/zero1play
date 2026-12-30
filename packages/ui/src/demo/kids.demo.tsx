import { useState } from 'react';
import { Mascot } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { KidDialog, PagerDots, Plate, RingProgress, RoundButton, SpeechBubble, Stars, ToyButton, type ToyColor } from '../index.ts';
import { Frame } from './frame.tsx';

const COLORS: ToyColor[] = ['blue', 'turquoise', 'yellow', 'coral', 'purple', 'leaf', 'orange', 'pink', 'white'];
const T = {
  play: { en: 'Play', fr: 'Jouer', ar: 'لِنَلْعَبْ' },
  again: { en: 'Play again', fr: 'Rejouer', ar: 'لِنَلْعَبْ مَرَّةً أُخْرَى' },
  next: { en: 'Next game', fr: 'Jeu suivant', ar: 'اَللُّعْبَةُ التَّالِيَةُ' },
  worlds: { en: 'Letter Forest', fr: 'La forêt des lettres', ar: 'غَابَةُ الْحُرُوفِ' },
  shapes: { en: 'Find the pairs', fr: 'Trouve les paires', ar: 'لِنَبْحَثْ عَنِ الْأَزْوَاجِ' },
  hello: { en: 'Hi! Can you find all the animals that live on a farm?', fr: 'Salut ! Peux-tu trouver tous les animaux de la ferme ?', ar: 'مَرْحَبًا! هَلْ تَسْتَطِيعُ أَنْ تَجِدَ كُلَّ حَيَوَانَاتِ الْمَزْرَعَةِ؟' },
  short: { en: 'Good idea!', fr: 'Bonne idée !', ar: 'فِكْرَةٌ جَيِّدَةٌ!' },
  leave: { en: 'Stop playing?', fr: 'Arrêter de jouer ?', ar: 'هَلْ تُرِيدُ التَّوَقُّفَ؟' },
  leaveText: { en: 'Your game waits for you here. You can go on later.', fr: 'Ton jeu t’attend ici. Tu pourras continuer plus tard.', ar: 'لُعْبَتُكَ تَنْتَظِرُكَ هُنَا. يُمْكِنُكَ أَنْ تُكْمِلَهَا لَاحِقًا.' },
  stop: { en: 'Stop', fr: 'Arrêter', ar: 'تَوَقَّفْ' },
  goOn: { en: 'Keep playing', fr: 'Continuer', ar: 'لِنُكْمِلِ اللَّعِبَ' },
  home: { en: 'Home', fr: 'Accueil', ar: 'اَلرَّئِيسِيَّةُ' },
};

export function Buttons() {
  return (
    <Frame sky>
      <ButtonSheet />
    </Frame>
  );
}

function ButtonSheet() {
  const t = useT();
  const [on, setOn] = useState(true);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-5">
        {COLORS.map((color) => (
          <ToyButton key={color} color={color} icon="play">
            {t(T.play)}
          </ToyButton>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <ToyButton color="leaf" size="xl" icon="play">
          {t(T.play)}
        </ToyButton>
        <ToyButton color="yellow" size="lg" iconEnd="forward">
          {t(T.next)}
        </ToyButton>
        <ToyButton color="blue" size="lg" icon="restart">
          {t(T.again)}
        </ToyButton>
        <ToyButton color="white">{t(T.home)}</ToyButton>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <RoundButton icon="home" label={t(T.home)} color="white" size="xl" />
        <RoundButton icon="sound" label={t(T.home)} color="yellow" size="lg" />
        {COLORS.map((color) => (
          <RoundButton key={color} icon="star" label={color} color={color} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <ToyButton color="blue" disabled icon="lock">
          {t(T.play)}
        </ToyButton>
        <ToyButton color="blue" loading>
          {t(T.next)}
        </ToyButton>
        <RoundButton icon="music" label="music" color="turquoise" pressed={on} onClick={() => setOn(!on)} />
        <RoundButton icon="music" label="music" color="turquoise" pressed={!on} onClick={() => setOn(!on)} />
        <RoundButton icon="hint" label="hint" disabled />
      </div>
    </div>
  );
}

export function Things() {
  return (
    <Frame sky>
      <ThingSheet />
    </Frame>
  );
}

function ThingSheet() {
  const t = useT();
  const [page, setPage] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-9">
      <div className="flex flex-wrap items-start gap-6">
        <Plate level={1} size="xl">
          {t(T.worlds)}
        </Plate>
        <Plate color="purple">{t(T.shapes)}</Plate>
        <Plate color="yellow" size="md">
          {t(T.shapes)}
        </Plate>
        <Plate color="white" size="md">
          {t(T.play)}
        </Plate>
      </div>
      <RingProgress count={8} value={3} />
      <div className="flex items-center gap-2">
        <Mascot who="zero" expression="encouraging" talking={speaking} className="w-24 shrink-0 sm:w-40" />
        <SpeechBubble onListen={() => setSpeaking(!speaking)} speaking={speaking}>
          {t(T.hello)}
        </SpeechBubble>
      </div>
      <div className="flex flex-wrap items-center gap-10">
        <SpeechBubble tail="bottom">{t(T.short)}</SpeechBubble>
        <SpeechBubble tail="top">{t(T.short)}</SpeechBubble>
        <SpeechBubble tail="end" size="lg">
          {t(T.short)}
        </SpeechBubble>
      </div>
      <div className="flex flex-wrap items-end gap-10">
        <Stars value={2} size="lg" />
        <Stars value={1} />
        <Stars value={3} size="sm" />
        <PagerDots count={5} index={page} onChange={setPage} />
      </div>
      <RingProgress count={20} value={12.5} />
    </div>
  );
}

export function Reveal() {
  return (
    <Frame sky className="grid place-items-center">
      <Stars value={3} size="lg" reveal />
    </Frame>
  );
}

export function KidDialogs() {
  return (
    <Frame sky>
      <DialogSheet />
    </Frame>
  );
}

function DialogSheet() {
  const t = useT();
  const [open, setOpen] = useState(true);
  return (
    <>
      <ToyButton color="coral" icon="close" onClick={() => setOpen(true)}>
        {t(T.stop)}
      </ToyButton>
      <KidDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t(T.leave)}
        character={<Mascot who="one" expression="thinking" />}
        actions={
          <>
            <ToyButton color="white" onClick={() => setOpen(false)}>
              {t(T.stop)}
            </ToyButton>
            <ToyButton color="leaf" icon="play" data-autofocus onClick={() => setOpen(false)}>
              {t(T.goOn)}
            </ToyButton>
          </>
        }
      >
        {t(T.leaveText)}
      </KidDialog>
    </>
  );
}
