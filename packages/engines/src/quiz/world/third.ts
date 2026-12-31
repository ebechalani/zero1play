// Level 3. Something to think about, for children who ask why.
import type { WorldQuestion } from './index.ts';

export const THIRD: WorldQuestion[] = [
  {
    topic: 'animals',
    en: ['Which is the biggest animal of all? = the blue whale / the elephant / the giraffe / the polar bear', 'Its tongue alone can weigh as much as an elephant.'],
    fr: ['Quel est le plus gros de tous les animaux ? = la baleine bleue / l’éléphant / la girafe / l’ours polaire', 'Sa langue peut peser à elle seule autant qu’un éléphant.'],
    ar: ['مَا أَكْبَرُ حَيَوَانٍ فِي الْعَالَم؟ = الْحُوتُ الْأَزْرَق / الْفِيل / الزَّرَافَة / الدُّبُّ الْقُطْبِيّ', 'لِسَانُهُ وَحْدَهُ قَدْ يَزِنُ مِثْلَ فِيلٍ كَامِل.'],
  },
  {
    topic: 'animals', picture: 'dolphin',
    en: ['How does a dolphin breathe? = through a hole on top of its head / through gills / through its tail / through a straw', 'A dolphin is not a fish. It has to come up for air, even when it sleeps.'],
    fr: ['Comment respire le dauphin ? = par un trou au-dessus de la tête / par des branchies / par la queue / avec une paille', 'Le dauphin n’est pas un poisson. Il doit remonter respirer, même quand il dort.'],
    ar: ['كَيْفَ يَتَنَفَّسُ الدُّلْفِين؟ = مِنْ فَتْحَةٍ فِي أَعْلَى رَأْسِه / مِنَ الْخَيَاشِيم / مِنْ ذَيْلِه / بِقَشَّةِ الْعَصِير', 'لَيْسَ الدُّلْفِينُ سَمَكَةً، فَهُوَ يَصْعَدُ لِيَتَنَفَّسَ الْهَوَاءَ حَتَّى حِينَ يَنَام.'],
  },
  {
    topic: 'animals', picture: 'octopus',
    en: ['How many hearts does an octopus have? = 3 / 1 / 5 / 10', 'And its blood is blue!'],
    fr: ['Combien de cœurs a une pieuvre ? = 3 / 1 / 5 / 10', 'Et son sang est bleu !'],
    ar: ['كَمْ قَلْبًا لِلْأُخْطُبُوط؟ = 3 / 1 / 5 / 10', 'وَدَمُهُ أَزْرَق!'],
  },
  {
    topic: 'animals', answers: ['turtle', 'dolphin', 'rabbit', 'monkey'],
    en: ['Which of these animals lays eggs? = the turtle / the dolphin / the rabbit / the monkey', 'In many turtles, the warmth of the sand decides if boys or girls hatch.'],
    fr: ['Lequel de ces animaux pond des œufs ? = la tortue / le dauphin / le lapin / le singe', 'Chez beaucoup de tortues, la chaleur du sable décide s’il naîtra des filles ou des garçons.'],
    ar: ['أَيُّ هٰذِهِ الْحَيَوَانَاتِ يَبِيض؟ = السُّلَحْفَاة / الدُّلْفِين / الْأَرْنَب / الْقِرْد', 'عِنْدَ سَلَاحِفَ كَثِيرَةٍ، تُحَدِّدُ حَرَارَةُ الرَّمْلِ هَلْ تُولَدُ ذُكُورٌ أَمْ إِنَاث.'],
  },
  {
    topic: 'nature', picture: 'leaf',
    en: ['What do leaves make from sunlight, water and air? = sugar / salt / sand / paint', 'At the same time they give us oxygen to breathe.'],
    fr: ['Que fabriquent les feuilles avec la lumière, l’eau et l’air ? = du sucre / du sel / du sable / de la peinture', 'En même temps, elles nous donnent de l’oxygène à respirer.'],
    ar: ['مَاذَا تَصْنَعُ الْأَوْرَاقُ مِنَ الضَّوْءِ وَالْمَاءِ وَالْهَوَاء؟ = السُّكَّر / الْمِلْح / الرَّمْل / الدِّهَان', 'وَفِي الْوَقْتِ نَفْسِهِ تُعْطِينَا الْأُكْسِجِينَ لِنَتَنَفَّس.'],
  },
  {
    topic: 'nature', picture: 'thermometer',
    en: ['At how many degrees Celsius does water boil by the sea? = 100 / 10 / 37 / 1000', 'High up on a mountain it boils sooner, because the air is thinner.'],
    fr: ['À combien de degrés l’eau bout-elle au bord de la mer ? = 100 / 10 / 37 / 1000', 'En haute montagne, elle bout plus tôt, car l’air y est moins dense.'],
    ar: ['عِنْدَ أَيِّ دَرَجَةٍ مِئَوِيَّةٍ يَغْلِي الْمَاءُ قُرْبَ الْبَحْر؟ = 100 / 10 / 37 / 1000', 'وَفِي أَعَالِي الْجِبَالِ يَغْلِي قَبْلَ ذٰلِكَ، لِأَنَّ الْهَوَاءَ هُنَاكَ أَخَفّ.'],
  },
  {
    topic: 'nature', picture: 'tree',
    en: ['How can you tell the age of a tree that was cut down? = You count the rings in the wood. / You count its leaves. / You smell the bark. / You ask a bird.', 'A wide ring tells of a good year with plenty of water.'],
    fr: ['Comment connaître l’âge d’un arbre coupé ? = On compte les cernes du bois. / On compte ses feuilles. / On sent son écorce. / On demande à un oiseau.', 'Un cerne large raconte une bonne année, avec beaucoup d’eau.'],
    ar: ['كَيْفَ نَعْرِفُ عُمْرَ شَجَرَةٍ مَقْطُوعَة؟ = نَعُدُّ الْحَلَقَاتِ فِي الْخَشَب / نَعُدُّ أَوْرَاقَهَا / نَشُمُّ قِشْرَتَهَا / نَسْأَلُ عُصْفُورًا', 'الْحَلَقَةُ الْعَرِيضَةُ تَحْكِي عَنْ سَنَةٍ جَيِّدَةٍ كَثِيرَةِ الْمَاء.'],
  },
  {
    topic: 'nature', picture: 'cloud',
    en: ['Why do we see lightning before we hear the thunder? = Light is much faster than sound. / Thunder is shy. / Our ears are asleep. / The clouds swallow the sound.', 'Three seconds between them mean that the storm is about one kilometre away.'],
    fr: ['Pourquoi voit-on l’éclair avant d’entendre le tonnerre ? = La lumière va bien plus vite que le son. / Le tonnerre est timide. / Nos oreilles dorment. / Les nuages avalent le bruit.', 'Trois secondes entre les deux, et l’orage est à environ un kilomètre.'],
    ar: ['لِمَاذَا نَرَى الْبَرْقَ قَبْلَ أَنْ نَسْمَعَ الرَّعْد؟ = لِأَنَّ الضَّوْءَ أَسْرَعُ بِكَثِيرٍ مِنَ الصَّوْت / لِأَنَّ الرَّعْدَ خَجُول / لِأَنَّ آذَانَنَا نَائِمَة / لِأَنَّ الْغُيُومَ تَبْتَلِعُ الصَّوْت', 'ثَلَاثُ ثَوَانٍ بَيْنَهُمَا تَعْنِي أَنَّ الْعَاصِفَةَ عَلَى بُعْدِ كِيلُومِتْرٍ تَقْرِيبًا.'],
  },
  {
    topic: 'body', picture: 'hand',
    en: ['Which is the largest organ of our body? = the skin / the heart / the stomach / the eye', 'The outer skin renews itself about once a month.'],
    fr: ['Quel est le plus grand organe de notre corps ? = la peau / le cœur / l’estomac / l’œil', 'La couche extérieure de la peau se renouvelle à peu près chaque mois.'],
    ar: ['مَا أَكْبَرُ عُضْوٍ فِي جِسْمِنَا؟ = الْجِلْد / الْقَلْب / الْمَعِدَة / الْعَيْن', 'تَتَجَدَّدُ طَبَقَةُ الْجِلْدِ الْخَارِجِيَّةُ مَرَّةً كُلَّ شَهْرٍ تَقْرِيبًا.'],
  },
  {
    topic: 'body',
    en: ['What do our lungs take out of the air? = oxygen / sugar / water drops / dust', 'The left lung is a little smaller, to leave room for the heart.'],
    fr: ['Que prennent nos poumons dans l’air ? = l’oxygène / le sucre / les gouttes d’eau / la poussière', 'Le poumon gauche est un peu plus petit, pour laisser de la place au cœur.'],
    ar: ['مَاذَا تَأْخُذُ الرِّئَتَانِ مِنَ الْهَوَاء؟ = الْأُكْسِجِين / السُّكَّر / قَطَرَاتِ الْمَاء / الْغُبَار', 'الرِّئَةُ الْيُسْرَى أَصْغَرُ قَلِيلًا، لِتَتْرُكَ مَكَانًا لِلْقَلْب.'],
  },
  {
    topic: 'body',
    en: ['About how many bones does a grown-up have? = 206 / 26 / 1000 / 5000', 'Babies have about 300. Many of them grow together later.'],
    fr: ['Combien d’os a un adulte, environ ? = 206 / 26 / 1000 / 5000', 'Les bébés en ont environ 300. Beaucoup se soudent ensuite.'],
    ar: ['كَمْ عَظْمَةً فِي جِسْمِ الْإِنْسَانِ الْبَالِغِ تَقْرِيبًا؟ = 206 / 26 / 1000 / 5000', 'لِلْمَوْلُودِ نَحْوُ 300 عَظْمَةٍ، ثُمَّ يَلْتَحِمُ كَثِيرٌ مِنْهَا.'],
  },
  {
    topic: 'earth', picture: 'planet',
    en: ['Which planet is closest to the sun? = Mercury / Mars / Jupiter / Neptune', 'A year on Mercury lasts only 88 days.'],
    fr: ['Quelle planète est la plus proche du soleil ? = Mercure / Mars / Jupiter / Neptune', 'Une année sur Mercure ne dure que 88 jours.'],
    ar: ['أَيُّ كَوْكَبٍ هُوَ الْأَقْرَبُ إِلَى الشَّمْس؟ = عُطَارِد / الْمِرِّيخ / الْمُشْتَرِي / نِبْتُون', 'السَّنَةُ عَلَى عُطَارِدَ لَا تَدُومُ إِلَّا 88 يَوْمًا.'],
  },
  {
    topic: 'earth', picture: 'boat',
    en: ['Why does the sea rise and fall every day? = The moon pulls the water. / Whales jump into it. / Ships push it away. / Somebody pulls the plug.', 'The sun helps a little, too.'],
    fr: ['Pourquoi la mer monte-t-elle et descend-elle chaque jour ? = La lune attire l’eau. / Les baleines sautent dedans. / Les bateaux la poussent. / Quelqu’un retire le bouchon.', 'Le soleil aide un peu, lui aussi.'],
    ar: ['لِمَاذَا يَرْتَفِعُ الْبَحْرُ وَيَنْخَفِضُ كُلَّ يَوْم؟ = لِأَنَّ الْقَمَرَ يَجْذِبُ الْمَاء / لِأَنَّ الْحِيتَانَ تَقْفِزُ فِيه / لِأَنَّ السُّفُنَ تَدْفَعُه / لِأَنَّ أَحَدًا يَنْزِعُ السَّدَّادَة', 'وَالشَّمْسُ تُسَاعِدُ قَلِيلًا أَيْضًا.'],
  },
  {
    topic: 'earth', picture: 'globe',
    en: ['Which is the largest ocean? = the Pacific Ocean / the Atlantic Ocean / the Indian Ocean / the Arctic Ocean', 'All the land of the Earth would fit into it.'],
    fr: ['Quel est le plus grand océan ? = l’océan Pacifique / l’océan Atlantique / l’océan Indien / l’océan Arctique', 'Toutes les terres du monde tiendraient dedans.'],
    ar: ['مَا أَكْبَرُ مُحِيطٍ فِي الْعَالَم؟ = الْمُحِيطُ الْهَادِئ / الْمُحِيطُ الْأَطْلَسِيّ / الْمُحِيطُ الْهِنْدِيّ / الْمُحِيطُ الْمُتَجَمِّدُ الشَّمَالِيّ', 'مِسَاحَتُهُ أَكْبَرُ مِنْ مِسَاحَةِ الْيَابِسَةِ كُلِّهَا.'],
  },
  {
    topic: 'earth', picture: 'earth',
    en: ['What is in the very middle of the Earth? = very hot metal / cold water / air / chocolate cream', 'It is about as hot there as on the surface of the sun.'],
    fr: ['Qu’y a-t-il tout au centre de la Terre ? = du métal très chaud / de l’eau froide / de l’air / de la crème au chocolat', 'Il y fait à peu près aussi chaud qu’à la surface du soleil.'],
    ar: ['مَاذَا يُوجَدُ فِي قَلْبِ الْأَرْض؟ = مَعْدِنٌ شَدِيدُ الْحَرَارَة / مَاءٌ بَارِد / هَوَاء / كِرِيمَا الشُّوكُولَاتَة', 'حَرَارَتُهُ قَرِيبَةٌ مِنْ حَرَارَةِ سَطْحِ الشَّمْس.'],
  },
  {
    topic: 'life', picture: 'number-0',
    en: ['Where were the digits from 0 to 9 invented? = in India / in France / in Canada / on the moon', 'Scholars who wrote in Arabic helped to carry them to Europe.'],
    fr: ['Où a-t-on inventé les chiffres de 0 à 9 ? = en Inde / en France / au Canada / sur la lune', 'Des savants qui écrivaient en arabe les ont fait connaître jusqu’en Europe.'],
    ar: ['أَيْنَ اخْتُرِعَتِ الْأَرْقَامُ مِنْ 0 إِلَى 9؟ = فِي الْهِنْد / فِي فَرَنْسَا / فِي كَنَدَا / عَلَى الْقَمَر', 'وَنَقَلَهَا عُلَمَاءُ كَتَبُوا بِالْعَرَبِيَّةِ حَتَّى وَصَلَتْ إِلَى أُورُوبَّا.'],
  },
  {
    topic: 'life', picture: 'milk',
    en: ['Why do we keep milk in the fridge? = Germs grow more slowly in the cold. / Cold milk is lighter. / Milk is afraid of the dark. / So that it turns into cheese.', 'Long ago, people kept food cool with ice from the mountains.'],
    fr: ['Pourquoi garde-t-on le lait au frigo ? = Les microbes s’y multiplient plus lentement. / Le lait froid est plus léger. / Le lait a peur du noir. / Pour qu’il devienne du fromage.', 'Autrefois, on gardait la nourriture au frais avec de la glace des montagnes.'],
    ar: ['لِمَاذَا نَحْفَظُ الْحَلِيبَ فِي الْبَرَّاد؟ = لِأَنَّ الْجَرَاثِيمَ تَتَكَاثَرُ بِبُطْءٍ فِي الْبَرْد / لِأَنَّ الْحَلِيبَ الْبَارِدَ أَخَفّ / لِأَنَّ الْحَلِيبَ يَخَافُ الظَّلَام / لِيَصِيرَ جُبْنًا', 'قَدِيمًا، كَانَ النَّاسُ يُبَرِّدُونَ الطَّعَامَ بِثَلْجِ الْجِبَال.'],
  },
  {
    topic: 'life',
    en: ['What is chocolate made from? = the beans of a tree / brown sugar cubes / the milk of brown cows / roasted potatoes', 'Cocoa pods grow right on the trunk of the tree.'],
    fr: ['À partir de quoi fait-on le chocolat ? = des fèves d’un arbre / des morceaux de sucre brun / du lait de vaches brunes / des pommes de terre grillées', 'Les fruits du cacaoyer poussent directement sur le tronc.'],
    ar: ['مِمَّ تُصْنَعُ الشُّوكُولَاتَة؟ = مِنْ بُذُورِ شَجَرَة / مِنْ مُكَعَّبَاتِ السُّكَّرِ الْبُنِّيّ / مِنْ حَلِيبِ الْبَقَرِ الْبُنِّيّ / مِنَ الْبَطَاطَا الْمَشْوِيَّة', 'ثِمَارُ الْكَاكَاوِ تَنْمُو مُبَاشَرَةً عَلَى جِذْعِ الشَّجَرَة.'],
  },
];
