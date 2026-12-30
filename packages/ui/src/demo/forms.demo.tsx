import { useState } from 'react';
import type { LocalizedText } from '@zero1/core';
import { useT } from '@zero1/i18n';
import {
  Button,
  Checkbox,
  ColorSwatches,
  FileDrop,
  LocalizedField,
  NumberField,
  Panel,
  RadioCards,
  SearchField,
  Segmented,
  SelectField,
  Slider,
  TextArea,
  TextField,
  Toggle,
} from '../index.ts';
import { Frame } from './frame.tsx';

const T = {
  title: { en: 'Activity', fr: 'Activité', ar: 'النشاط' },
  about: { en: 'What children see and hear', fr: 'Ce que les enfants voient et entendent', ar: 'ما يراه الأطفال ويسمعونه' },
  name: { en: 'Title', fr: 'Titre', ar: 'العنوان' },
  instructions: { en: 'Instructions', fr: 'Consigne', ar: 'التعليمات' },
  instructionsHelp: { en: 'Read aloud when the game starts.', fr: 'Lue à voix haute au début du jeu.', ar: 'تُقرأ بصوت عالٍ عند بدء اللعبة.' },
  author: { en: 'Teacher', fr: 'Enseignant', ar: 'المعلم' },
  password: { en: 'Password', fr: 'Mot de passe', ar: 'كلمة المرور' },
  passwordError: { en: 'That password is not right. Check capital letters.', fr: 'Ce mot de passe est incorrect. Vérifiez les majuscules.', ar: 'كلمة المرور غير صحيحة. تحقق من الأحرف الكبيرة.' },
  notes: { en: 'Notes', fr: 'Notes', ar: 'ملاحظات' },
  notesHelp: { en: 'Only you can see these.', fr: 'Vous seul pouvez les voir.', ar: 'لا يراها أحد غيرك.' },
  rules: { en: 'Rules', fr: 'Règles', ar: 'القواعد' },
  rounds: { en: 'Rounds', fr: 'Manches', ar: 'الجولات' },
  time: { en: 'Time limit', fr: 'Temps limite', ar: 'الوقت المحدد' },
  min: { en: 'min', fr: 'min', ar: 'د' },
  world: { en: 'World', fr: 'Monde', ar: 'العالم' },
  forest: { en: 'Letter Forest', fr: 'Forêt des lettres', ar: 'غابة الحروف' },
  kingdom: { en: 'Number Kingdom', fr: 'Royaume des nombres', ar: 'مملكة الأرقام' },
  island: { en: 'Computer Island', fr: 'Île des ordinateurs', ar: 'جزيرة الحاسوب' },
  hints: { en: 'Hints', fr: 'Indices', ar: 'تلميحات' },
  hintsHelp: { en: 'Shows the way after two mistakes.', fr: 'Montre le chemin après deux erreurs.', ar: 'تُظهر الطريق بعد خطأين.' },
  shuffle: { en: 'Mix the cards', fr: 'Mélanger les cartes', ar: 'خلط البطاقات' },
  music: { en: 'Background music', fr: 'Musique de fond', ar: 'موسيقى الخلفية' },
  level: { en: 'Level', fr: 'Niveau', ar: 'المستوى' },
  easy: { en: 'Easy', fr: 'Facile', ar: 'سهل' },
  medium: { en: 'Medium', fr: 'Moyen', ar: 'متوسط' },
  hard: { en: 'Hard', fr: 'Difficile', ar: 'صعب' },
  volume: { en: 'Volume', fr: 'Volume', ar: 'مستوى الصوت' },
  speed: { en: 'Speed', fr: 'Vitesse', ar: 'السرعة' },
  slow: { en: 'Slower', fr: 'Plus lent', ar: 'أبطأ' },
  fast: { en: 'Faster', fr: 'Plus rapide', ar: 'أسرع' },
  color: { en: 'Colour', fr: 'Couleur', ar: 'اللون' },
  scoring: { en: 'At the end', fr: 'À la fin', ar: 'في النهاية' },
  stars: { en: 'Stars', fr: 'Étoiles', ar: 'نجوم' },
  starsHelp: { en: 'Up to three, for answers that were right the first time.', fr: 'Jusqu’à trois, pour les bonnes réponses du premier coup.', ar: 'حتى ثلاث نجوم للإجابات الصحيحة من المرة الأولى.' },
  none: { en: 'No score', fr: 'Sans score', ar: 'بلا نتيجة' },
  noneHelp: { en: 'Only a celebration. Good for free play.', fr: 'Seulement une fête. Idéal pour jouer librement.', ar: 'احتفال فقط. مناسب للعب الحر.' },
  subjects: { en: 'Languages', fr: 'Langues', ar: 'اللغات' },
  picture: { en: 'Picture', fr: 'Image', ar: 'الصورة' },
  save: { en: 'Save', fr: 'Enregistrer', ar: 'حفظ' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
};

export function Forms() {
  return (
    <Frame>
      <FormSheet />
    </Frame>
  );
}

function FormSheet() {
  const t = useT();
  const [title, setTitle] = useState<LocalizedText>({ en: 'Farm friends', fr: 'Les amis de la ferme' });
  const [text, setText] = useState<LocalizedText>({ en: 'Find two animals that are the same.', ar: 'نَبْحَثُ عَنْ حَيَوَانَيْنِ مُتَشَابِهَيْنِ.' });
  const [author, setAuthor] = useState('Wissam');
  const [password, setPassword] = useState('zero');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('cow');
  const [rounds, setRounds] = useState(5);
  const [minutes, setMinutes] = useState(3);
  const [world, setWorld] = useState<'forest' | 'kingdom' | 'island'>('forest');
  const [hints, setHints] = useState(true);
  const [music, setMusic] = useState(false);
  const [mix, setMix] = useState(true);
  const [level, setLevel] = useState<'1' | '2' | '3'>('2');
  const [volume, setVolume] = useState(70);
  const [speed, setSpeed] = useState(2);
  const [color, setColor] = useState('#14B8A6');
  const [scoring, setScoring] = useState<'stars' | 'none'>('stars');
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-2">
      <Panel title={t(T.title)} description={t(T.about)}>
        <div className="grid gap-5">
          <LocalizedField label={t(T.name)} value={title} onChange={setTitle} maxLength={60} />
          <LocalizedField label={t(T.instructions)} help={t(T.instructionsHelp)} value={text} onChange={setText} multiline rows={2} />
          <LocalizedField layout="stack" label={t(T.name)} value={title} onChange={setTitle} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label={t(T.author)} icon="profile" value={author} onChange={setAuthor} />
            <TextField label={t(T.password)} type="password" value={password} onChange={setPassword} error={t(T.passwordError)} />
          </div>
          <TextArea label={t(T.notes)} optional help={t(T.notesHelp)} value={notes} onChange={setNotes} />
          <FileDrop label={t(T.picture)} accept={['image/png', 'image/jpeg', 'image/svg+xml']} maxBytes={10 * 1024 * 1024} onFiles={() => {}} />
        </div>
      </Panel>
      <Panel
        title={t(T.rules)}
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <Button>{t(T.cancel)}</Button>
            <Button variant="primary" icon="save">
              {t(T.save)}
            </Button>
          </div>
        }
      >
        <div className="grid gap-5">
          <SearchField value={search} onChange={setSearch} />
          <Segmented
            label={t(T.level)}
            value={level}
            onChange={setLevel}
            options={[
              { value: '1', label: t(T.easy) },
              { value: '2', label: t(T.medium) },
              { value: '3', label: t(T.hard) },
            ]}
          />
          <div className="flex flex-wrap gap-5 sm:gap-10">
            <NumberField label={t(T.rounds)} value={rounds} onChange={setRounds} min={1} max={20} />
            <NumberField label={t(T.time)} value={minutes} onChange={setMinutes} min={1} max={60} unit={t(T.min)} />
          </div>
          <SelectField
            label={t(T.world)}
            value={world}
            onChange={setWorld}
            options={[
              { value: 'forest', label: t(T.forest) },
              { value: 'kingdom', label: t(T.kingdom) },
              { value: 'island', label: t(T.island) },
            ]}
          />
          <div>
            <Toggle row label={t(T.hints)} help={t(T.hintsHelp)} checked={hints} onChange={setHints} />
            <Toggle row label={t(T.music)} checked={music} onChange={setMusic} />
            <Checkbox label={t(T.shuffle)} checked={mix} onChange={setMix} />
          </div>
          <Slider label={t(T.volume)} value={volume} onChange={setVolume} min={0} max={100} format={(v) => `${v}%`} />
          <Slider label={t(T.speed)} value={speed} onChange={setSpeed} min={0} max={4} dots ends={[t(T.slow), t(T.fast)]} />
          <RadioCards
            label={t(T.scoring)}
            columns={2}
            value={scoring}
            onChange={setScoring}
            options={[
              { value: 'stars', label: t(T.stars), description: t(T.starsHelp), icon: 'star' },
              { value: 'none', label: t(T.none), description: t(T.noneHelp), icon: 'heart' },
            ]}
          />
          <ColorSwatches label={t(T.color)} value={color} onChange={setColor} custom />
        </div>
      </Panel>
    </div>
  );
}
