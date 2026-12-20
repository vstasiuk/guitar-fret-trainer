import type { Language } from './music.ts';

type FifthsText = {
  title: string; intro: string; major: string; minor: string; keyChords: string;
  relative: string; flatSide: string; sharpSide: string; progression: string;
  dominantHint: string; listen: string; practice: string; question: string; choices: [string, string, string];
};

export const fifthsText: Record<Language, FifthsText> = {
  uk: {
    title: 'Квінтове коло',
    intro: 'Почни з C угорі. Один сектор за годинниковою стрілкою веде на квінту вгору, від C до G. Торкнися зовнішнього кільця, щоб вибрати мажор, або внутрішнього, щоб вибрати паралельний мінор із тими самими знаками при ключі.',
    major: 'Мажор', minor: 'Мінор', keyChords: 'Акорди тональності',
    relative: 'Паралельна тональність', flatSide: 'До бемолів', sharpSide: 'До дієзів', progression: 'Послідовність акордів',
    dominantHint: 'На колі праворуч позначено мінорний v. У цій послідовності граємо V7 з підвищеною терцією, щоб сильніше почути повернення до тоніки.',
    listen: 'Прослухати послідовність', practice: 'Зіграти під метроном',
    question: 'Які два мажорні акорди стоять поруч із C?',
    choices: ['F і G', 'D і A', 'E і B'],
  },
  en: {
    title: 'Circle of fifths',
    intro: 'Start at C at the top. One step clockwise takes you up a fifth, from C to G. Tap the outer ring for a major key or the inner ring for its relative minor, which shares the same key signature.',
    major: 'Major', minor: 'Minor', keyChords: 'Chords in the key',
    relative: 'Relative key', flatSide: 'Towards flats', sharpSide: 'Towards sharps', progression: 'Chord progression',
    dominantHint: 'The wheel shows the minor v on the right. In this progression, V7 has a raised third, which makes the return to the tonic sound stronger.',
    listen: 'Listen to the progression', practice: 'Practise with the metronome',
    question: 'Which two major chords are next to C?',
    choices: ['F and G', 'D and A', 'E and B'],
  },
  de: {
    title: 'Quintenzirkel',
    intro: 'Beginne oben bei C. Ein Schritt im Uhrzeigersinn führt eine Quinte nach oben, von C nach G. Wähle außen eine Durtonart oder innen ihre parallele Molltonart mit denselben Vorzeichen.',
    major: 'Dur', minor: 'Moll', keyChords: 'Akkorde der Tonart',
    relative: 'Paralleltonart', flatSide: 'Richtung ♭', sharpSide: 'Richtung ♯', progression: 'Akkordfolge',
    dominantHint: 'Rechts steht die Mollstufe v. In dieser Folge erklingt V7 mit erhöhter Terz, damit die Rückkehr zur Tonika deutlicher klingt.',
    listen: 'Akkordfolge anhören', practice: 'Mit Metronom üben',
    question: 'Welche zwei Durakkorde liegen neben C?',
    choices: ['F und G', 'D und A', 'E und B'],
  },
  fr: {
    title: 'Cycle des quintes',
    intro: 'Pars du do en haut. Un secteur dans le sens horaire monte d’une quinte, de do à sol. Touche l’anneau extérieur pour choisir une tonalité majeure ou l’anneau intérieur pour sa relative mineure, qui partage son armure.',
    major: 'Majeur', minor: 'Mineur', keyChords: 'Accords de la tonalité',
    relative: 'Tonalité relative', flatSide: 'Vers les bémols', sharpSide: 'Vers les dièses', progression: 'Suite d’accords',
    dominantHint: 'Le cercle indique v mineur à droite. Dans cette suite, V7 a une tierce haussée, qui renforce le retour vers la tonique.',
    listen: 'Écouter la suite', practice: 'Jouer avec le métronome',
    question: 'Quels accords majeurs sont voisins de C ?',
    choices: ['F et G', 'D et A', 'E et B'],
  },
  es: {
    title: 'Círculo de quintas',
    intro: 'Empieza en do, arriba. Un sector en sentido horario sube una quinta, de do a sol. Pulsa el anillo exterior para elegir una tonalidad mayor o el interior para su relativa menor, que comparte armadura.',
    major: 'Mayor', minor: 'Menor', keyChords: 'Acordes de la tonalidad',
    relative: 'Tonalidad relativa', flatSide: 'Hacia los bemoles', sharpSide: 'Hacia los sostenidos', progression: 'Progresión de acordes',
    dominantHint: 'El círculo muestra v menor a la derecha. En esta progresión, V7 tiene la tercera elevada, que refuerza la vuelta a la tónica.',
    listen: 'Escuchar la progresión', practice: 'Practicar con metrónomo',
    question: '¿Qué dos acordes mayores están al lado de C?',
    choices: ['F y G', 'D y A', 'E y B'],
  },
};
