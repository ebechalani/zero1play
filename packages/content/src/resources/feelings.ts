import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

// The faces are those of girls and boys. French and Arabic therefore name the feeling
// itself, which answers "Que ressentent-ils ?" and fits every child.
export default group<typeof CORE_IDS['feelings']>(
  { kind: 'symbol', category: 'feelings', tags: ['feeling', 'emotion', 'face', 'mood'], worlds: ['life-city'] },
  {
    'face-happy': { words: ['happy', 'joie', 'فَرَح'], tags: ['joy', 'smile', 'glad'], alt: text('happy face', 'visage joyeux', 'وَجْهٌ فَرِح') },
    'face-sad': { words: ['sad', 'tristesse', 'حُزْن'], tags: ['sadness', 'cry', 'tears'], alt: text('sad face', 'visage triste', 'وَجْهٌ حَزِين') },
    'face-angry': { words: ['angry', 'colère', 'غَضَب'], tags: ['anger', 'cross', 'mad'], alt: text('angry face', 'visage en colère', 'وَجْهٌ غَاضِب') },
    'face-surprised': { words: ['surprised', 'surprise', 'دَهْشَة'], tags: ['surprise', 'astonished', 'wow'], alt: text('surprised face', 'visage surpris', 'وَجْهٌ مُنْدَهِش') },
    'face-scared': { words: ['scared', 'peur', 'خَوْف'], tags: ['fear', 'afraid', 'frightened'], alt: text('scared face', 'visage effrayé', 'وَجْهٌ خَائِف') },
    'face-calm': { words: ['calm', 'calme', 'هُدُوء'], tags: ['calmness', 'relaxed', 'quiet', 'peaceful'], alt: text('calm face', 'visage calme', 'وَجْهٌ هَادِئ') },
  },
);
