// What teachers can change.
import type { SettingSpec } from '@zero1/core';
import { setLevel } from '../kit/config.ts';
import { text } from '../kit/pictures.ts';
import { upToOf } from './decks.ts';
import type { MemoryConfig, Pairing } from './logic.ts';

const isAlone = ({ against }: MemoryConfig) => against === 'none';

export const settings: SettingSpec<MemoryConfig>[] = [
  {
    id: 'pairing',
    type: 'choice',
    label: text('What makes a pair', 'Ce qui forme une paire', 'ما الذي يكوّن الزوج'),
    options: [
      { value: 'same', label: text('The same picture', 'La même image', 'الصورة نفسها') },
      { value: 'shadow', label: text('Picture and shadow', 'Image et ombre', 'صورة وظلها') },
      { value: 'word', label: text('Picture and word', 'Image et mot', 'صورة وكلمة') },
      { value: 'sounds', label: text('The same sound', 'Le même son', 'الصوت نفسه') },
      { value: 'case', label: text('Big and small letter', 'Majuscule et minuscule', 'حرف وشكله في الكلمة') },
      { value: 'quantity', label: text('Number and things to count', 'Nombre et quantité', 'عدد وكمية') },
      { value: 'sum', label: text('Sum and result', 'Calcul et résultat', 'عملية وناتجها') },
    ],
    get: (config) => config.pairing,
    set: (config, value) => ({ ...config, pairing: value as Pairing }),
  },
  {
    id: 'against',
    type: 'choice',
    label: text('Who plays', 'Qui joue', 'من يلعب'),
    options: [
      { value: 'none', label: text('One child alone', 'Un enfant seul', 'طفل وحده') },
      { value: 'friend', label: text('Two children at one screen', 'Deux enfants au même écran', 'طفلان أمام شاشة واحدة') },
      { value: 'zero', label: text('A child and the friend on the screen', 'Un enfant et l’ami à l’écran', 'طفل والصديق على الشاشة') },
    ],
    get: (config) => config.against,
    set: (config, value) => ({ ...config, against: value as MemoryConfig['against'] }),
  },
  {
    id: 'operation',
    type: 'choice',
    label: text('Which sums', 'Quels calculs', 'العمليات الحسابية'),
    visible: ({ pairing }) => pairing === 'sum',
    options: [
      { value: 'plus', label: text('Plus', 'Additions', 'الجمع') },
      { value: 'minus', label: text('Minus', 'Soustractions', 'الطرح') },
      { value: 'times', label: text('Times', 'Multiplications', 'الضرب') },
      { value: 'divide', label: text('Divided by', 'Divisions', 'القسمة') },
      { value: 'mixed', label: text('All four, mixed', 'Les quatre, mélangés', 'العمليات الأربع معًا') },
    ],
    get: (config) => config.operation,
    set: (config, value) => ({ ...config, operation: value as MemoryConfig['operation'] }),
  },
  {
    id: 'pairs',
    type: 'number',
    level: true,
    label: text('Number of pairs', 'Nombre de paires', 'عدد الأزواج'),
    min: 2,
    max: 12,
    get: (config, level) => config.levels[level].pairs,
    set: (config, pairs, level) => setLevel(config, level, { pairs }),
  },
  {
    id: 'upTo',
    type: 'number',
    level: true,
    label: text('Numbers up to', 'Nombres jusqu’à', 'الأعداد حتى'),
    visible: ({ pairing }) => pairing === 'quantity' || pairing === 'sum',
    min: 3,
    max: 100,
    get: upToOf,
    set: (config, upTo, level) => setLevel(config, level, { upTo }),
  },
  {
    id: 'sounds',
    type: 'choice',
    level: true,
    label: text('What can be heard', 'Ce que l’on entend', 'ما الذي نسمعه'),
    visible: ({ pairing }) => pairing === 'sounds',
    options: [
      { value: 'things', label: text('Things that make a sound', 'Des bruits de choses et d’animaux', 'أصوات الأشياء والحيوانات') },
      { value: 'instruments', label: text('Different instruments', 'Des instruments différents', 'آلات موسيقية مختلفة') },
      { value: 'tunes', label: text('Little tunes', 'De petites mélodies', 'ألحان قصيرة') },
    ],
    get: (config, level) => config.levels[level].sounds,
    set: (config, sounds, level) => setLevel(config, level, { sounds: sounds as MemoryConfig['levels'][1]['sounds'] }),
  },
  {
    id: 'friend',
    type: 'choice',
    level: true,
    label: text('What the friend on the screen remembers', 'Ce que retient l’ami à l’écran', 'ما يتذكره الصديق على الشاشة'),
    visible: ({ against }) => against === 'zero',
    options: [
      { value: 'little', label: text('Very little', 'Très peu', 'القليل جدًا') },
      { value: 'half', label: text('Half of what it has seen', 'La moitié de ce qu’il a vu', 'نصف ما رآه') },
      { value: 'most', label: text('Nearly everything', 'Presque tout', 'كل شيء تقريبًا') },
    ],
    get: (config, level) => config.levels[level].friend,
    set: (config, friend, level) => setLevel(config, level, { friend: friend as MemoryConfig['levels'][1]['friend'] }),
  },
  {
    id: 'rounds',
    type: 'number',
    level: true,
    advanced: true,
    label: text('Rounds', 'Manches', 'الجولات'),
    min: 1,
    max: 10,
    get: (config, level) => config.levels[level].rounds,
    set: (config, rounds, level) => setLevel(config, level, { rounds }),
  },
  {
    id: 'peek',
    type: 'toggle',
    advanced: true,
    // Whoever begins would find everything, and a sound cannot be looked at.
    visible: (config) => isAlone(config) && config.pairing !== 'sounds',
    label: text('Show all cards at the start', 'Montrer les cartes au début', 'إظهار كل البطاقات في البداية'),
    get: (config) => config.peek,
    set: (config, peek) => ({ ...config, peek }),
  },
];
