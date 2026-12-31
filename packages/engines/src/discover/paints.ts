// The names of the colours, and where they come from.
import { defineStrings } from '@zero1/i18n';

export const PAINT_WORDS = defineStrings('discover-colours', {
  turquoise: { en: 'turquoise', fr: 'turquoise', ar: 'فَيْرُوزِيّ' },
  coral: { en: 'coral', fr: 'corail', ar: 'مَرْجَانِيّ' },
  lavender: { en: 'lavender', fr: 'lavande', ar: 'خُزَامِيّ' },
  olive: { en: 'olive', fr: 'olive', ar: 'زَيْتِيّ' },
  indigo: { en: 'indigo', fr: 'indigo', ar: 'نِيلِيّ' },
  mustard: { en: 'mustard', fr: 'moutarde', ar: 'خَرْدَلِيّ' },
  crimson: { en: 'crimson', fr: 'cramoisi', ar: 'قِرْمِزِيّ' },
  ivory: { en: 'ivory', fr: 'ivoire', ar: 'عَاجِيّ' },
  emerald: { en: 'emerald', fr: 'émeraude', ar: 'زُمُرُّدِيّ' },
  fuchsia: { en: 'fuchsia', fr: 'fuchsia', ar: 'فُوشِيّ' },
  ochre: { en: 'ochre', fr: 'ocre', ar: 'أَصْفَرُ تُرَابِيّ' },
  khaki: { en: 'khaki', fr: 'kaki', ar: 'كَاكِيّ' },
  mint: { en: 'mint', fr: 'menthe', ar: 'نَعْنَاعِيّ' },
  burgundy: { en: 'burgundy', fr: 'bordeaux', ar: 'عُنَّابِيّ' },

  turquoiseFact: { en: 'It is named after a stone that people wear in rings.', fr: 'Elle porte le nom d’une pierre que l’on met sur des bagues.', ar: 'اسْمُهُ مِنَ الْفَيْرُوز، وَهُوَ حَجَرٌ يُزَيِّنُ الْخَوَاتِم.' },
  coralFact: { en: 'Corals look like little trees in the sea, but they are animals.', fr: 'Les coraux ressemblent à des arbres sous la mer, mais ce sont des animaux.', ar: 'الْمَرْجَانُ يُشْبِهُ أَشْجَارًا فِي الْبَحْرِ، لٰكِنَّهُ مِنَ الْحَيَوَانَات.' },
  lavenderFact: { en: 'Lavender is a purple flower that smells wonderful.', fr: 'La lavande est une fleur violette qui sent très bon.', ar: 'الْخُزَامَى زَهْرَةٌ بَنَفْسَجِيَّةٌ رَائِحَتُهَا طَيِّبَة.' },
  oliveFact: { en: 'It is the colour of green olives on the tree.', fr: 'C’est la couleur des olives vertes sur l’arbre.', ar: 'هُوَ لَوْنُ الزَّيْتُونِ الْأَخْضَرِ وَزَيْتِه.' },
  indigoFact: { en: 'The first blue jeans were dyed with the leaves of the indigo plant.', fr: 'Les premiers jeans ont été teints avec les feuilles de l’indigotier.', ar: 'صُبِغَتْ أَوَّلُ سَرَاوِيلِ الْجِينْزِ بِأَوْرَاقِ نَبَاتِ النِّيلَة.' },
  mustardFact: { en: 'Mustard is made from tiny seeds.', fr: 'La moutarde est faite avec de toutes petites graines.', ar: 'يُصْنَعُ الْخَرْدَلُ مِنْ بُذُورٍ صَغِيرَةٍ جِدًّا.' },
  crimsonFact: { en: 'Long ago, this red was made from tiny insects.', fr: 'Autrefois, on fabriquait ce rouge avec de minuscules insectes.', ar: 'كَانَ هٰذَا الْأَحْمَرُ يُصْنَعُ قَدِيمًا مِنْ حَشَرَاتٍ صَغِيرَةٍ جِدًّا.' },
  ivoryFact: { en: 'It is a warm white, like the tusks of an elephant.', fr: 'C’est un blanc doux, comme les défenses de l’éléphant.', ar: 'هُوَ أَبْيَضُ دَافِئٌ، مِثْلُ نَابِ الْفِيل.' },
  emeraldFact: { en: 'An emerald is a green stone, and a very precious one.', fr: 'L’émeraude est une pierre verte très précieuse.', ar: 'الزُّمُرُّدُ حَجَرٌ أَخْضَرُ ثَمِينٌ جِدًّا.' },
  fuchsiaFact: { en: 'It is named after a flower that hangs like a little lamp.', fr: 'Elle porte le nom d’une fleur qui pend comme une petite lampe.', ar: 'اسْمُهُ مِنْ زَهْرَةٍ تَتَدَلَّى مِثْلَ مِصْبَاحٍ صَغِير.' },
  ochreFact: { en: 'Ochre is coloured earth. People painted cave walls with it.', fr: 'L’ocre est une terre colorée. On a peint des grottes avec.', ar: 'هُوَ لَوْنُ تُرَابٍ رَسَمَ بِهِ النَّاسُ عَلَى جُدْرَانِ الْكُهُوف.' },
  khakiFact: { en: 'The word khaki means the colour of dust.', fr: 'Le mot kaki veut dire : couleur de poussière.', ar: 'كَلِمَةُ كَاكِيّ مَعْنَاهَا: بِلَوْنِ الْغُبَار.' },
  mintFact: { en: 'It is a light green that looks as fresh as mint.', fr: 'C’est un vert clair, frais comme la menthe.', ar: 'هُوَ أَخْضَرُ فَاتِحٌ مُنْعِشٌ كَالنَّعْنَاع.' },
  burgundyFact: { en: 'It is a dark red, like a slice of beetroot.', fr: 'C’est un rouge foncé, comme une tranche de betterave.', ar: 'هُوَ أَحْمَرُ دَاكِنٌ، مِثْلُ ثَمَرِ الْعُنَّابِ النَّاضِج.' },
});
