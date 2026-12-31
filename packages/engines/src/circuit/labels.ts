// What teachers read in the settings.
import { text } from '../kit/pictures.ts';
import type { Gate } from './gates.ts';
import type { FreeKind, TaskId } from './names.ts';

export const TASK_NAMES: Record<TaskId, ReturnType<typeof text>> = {
  gap: text('A wire is missing', 'Il manque un fil', 'سلك ناقص'),
  thing: text('What conducts?', 'Qu’est-ce qui conduit ?', 'ما الذي يوصل الكهرباء؟'),
  corner: text('A bent wire is missing', 'Il manque un fil coudé', 'سلك منحنٍ ناقص'),
  source: text('The battery is missing', 'Il manque la pile', 'البطارية ناقصة'),
  switch: text('Build in a switch', 'Installer un interrupteur', 'تركيب مفتاح كهربائي'),
  bell: text('Push button and buzzer', 'Bouton-poussoir et buzzer', 'زر ضغط وطنّان'),
  row: text('Two lamps in series', 'Deux lampes en série', 'مصباحان على التوالي'),
  side: text('Two lamps in parallel', 'Deux lampes en dérivation', 'مصباحان على التوازي'),
  flip: text('A battery lies the wrong way round', 'Une pile est à l’envers', 'بطارية موضوعة بالعكس'),
  arrow: text('Direction of a diode (LED)', 'Le sens d’une diode (DEL)', 'اتجاه الثنائي الضوئي'),
  both: text('Two switches in series (AND)', 'Deux interrupteurs en série (ET)', 'مفتاحان على التوالي (وَ)'),
  either: text('Two switches in parallel (OR)', 'Deux interrupteurs en dérivation (OU)', 'مفتاحان على التوازي (أو)'),
  fan: text('One switch only for the fan', 'Un interrupteur pour le ventilateur seul', 'مفتاح للمروحة وحدها'),
  main: text('One switch for two lamps', 'Un interrupteur pour deux lampes', 'مفتاح واحد لمصباحين'),
  own: text('Each lamp has its own switch', 'Un interrupteur par lampe', 'مفتاح لكل مصباح'),
  stays: text('One lamp stays on without the other', 'Une lampe reste allumée sans l’autre', 'مصباح يبقى مضيئًا بلا الآخر'),
  equal: text('Three equally bright lamps', 'Trois lampes aussi brillantes', 'ثلاثة مصابيح بالسطوع نفسه'),
  soft: text('Dim two lamps with a resistor', 'Atténuer deux lampes avec une résistance', 'تخفيف مصباحين بمقاومة'),
};
export const GATE_NAMES: Record<Gate, ReturnType<typeof text>> = {
  and: text('AND', 'ET', 'وَ (AND)'),
  or: text('OR', 'OU', 'أو (OR)'),
  not: text('NOT', 'NON', 'نفي (NOT)'),
  xor: text('XOR (one or the other)', 'OU exclusif (XOR)', 'أو الحصرية (XOR)'),
  nand: text('NAND (not both)', 'NON-ET (NAND)', 'نفي «وَ» (NAND)'),
};
export const PART_NAMES: Record<FreeKind, ReturnType<typeof text>> = {
  wire: text('Straight wire', 'Fil droit', 'سلك مستقيم'),
  corner: text('Bent wire', 'Fil coudé', 'سلك منحنٍ'),
  tee: text('Branching wire', 'Fil à trois branches', 'سلك متفرع'),
  battery: text('Battery', 'Pile', 'بطارية'),
  lamp: text('Lamp', 'Lampe', 'مصباح'),
  switch: text('Switch', 'Interrupteur', 'مفتاح كهربائي'),
  push: text('Push button', 'Bouton-poussoir', 'زر ضغط'),
  motor: text('Motor with a fan', 'Moteur avec hélice', 'محرك بمروحة'),
  buzzer: text('Buzzer', 'Buzzer', 'طنّان'),
  led: text('Diode (LED)', 'Diode (DEL)', 'ثنائي ضوئي (LED)'),
  resistor: text('Resistor', 'Résistance', 'مقاومة'),
  spoon: text('Metal spoon', 'Cuillère en métal', 'ملعقة معدنية'),
  stick: text('Wooden stick', 'Bâton en bois', 'عود خشبي'),
};
