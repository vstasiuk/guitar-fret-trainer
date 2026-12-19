import type { Language } from './music.ts';

export const frettingFingers = [1, 2, 3, 4] as const;
export const pickingFingers = ['p', 'i', 'm', 'a'] as const;
export const pickingFingerSpanish = ['pulgar', 'índice', 'medio', 'anular'] as const;
export const littleFingerMarks = ['c', 'e', 'x', 's / q'] as const;
export const fingerQuestions = [
  { finger: 1, askForNumber: false },
  { finger: 3, askForNumber: true },
  { finger: 2, askForNumber: false },
  { finger: 4, askForNumber: true },
] as const;

type FingerText = {
  title: string; body: string; pathIntro: string; fretting: string; picking: string;
  thumb: string; names: [string, string, string, string];
  pickingStrings: [string, string, string, string];
  pickingTip: string;
  littleFinger: string;
  littleFingerIntro: string;
  littleFingerVariants: [string, string, string, string];
  littleFingerTip: string;
  whichFinger: (number: number) => string;
  whichNumber: (name: string) => string;
};

export const fingerNotationText: Record<Language, FingerText> = {
  uk: {
    title: 'Позначення пальців',
    body: 'Цифра в кружечку на схемі акорду показує, яким пальцем притиснути струну. Номер ладу показує, де її притиснути. Великий палець руки на грифі зазвичай спирається на гриф ззаду. У класичній гітарі літери p, i, m, a вказують пальці руки, яка щипає струни.',
    pathIntro: 'Розберися, що означають цифри 1–4 на схемах акордів, і спробуй упізнати кожен палець.',
    fretting: 'Рука на грифі', picking: 'Рука, яка щипає струни',
    thumb: 'Великий', names: ['Вказівний', 'Середній', 'Безіменний', 'Мізинець'],
    pickingStrings: ['Басові струни: 6-та, 5-та, 4-та', 'Зазвичай 3-тя струна', 'Зазвичай 2-га струна', 'Зазвичай 1-ша струна'],
    pickingTip: 'Це зручний розподіл для початку. У різних переборах пальці можуть грати інші струни. У нотах літери зазвичай пишуть малими: p, i, m, a.',
    littleFinger: 'Позначення мізинця',
    littleFingerIntro: 'У звичайному класичному переборі мізинцем руки, яка щипає струни, зазвичай не грають. Його використовують у деяких штрихах фламенко, зокрема в rasgueado.',
    littleFingerVariants: ['Поширене позначення від chico або chiquito («маленький»).', 'Від extremo («крайній»).',
      'Умовний знак у деяких школах гри.', 'Рідше трапляються в окремих виданнях і школах.'],
    littleFingerTip: 'Звіряйся з умовними позначеннями видання. Велика C разом із номером ладу, наприклад C III, може означати баре (cejilla).',
    whichFinger: number => `Який палець позначає цифра ${number}?`,
    whichNumber: name => `Якою цифрою позначають палець «${name.toLowerCase()}»?`,
  },
  en: {
    title: 'Finger notation',
    body: 'A number inside a dot on a chord diagram tells you which finger holds down the string. The fret number tells you where to press. The fretting thumb generally rests behind the neck. In classical guitar, p, i, m and a identify the fingers that pluck the strings.',
    pathIntro: 'Learn what 1–4 mean on chord diagrams and match each number to a finger.',
    fretting: 'Fretting hand', picking: 'Plucking hand', thumb: 'Thumb',
    names: ['Index', 'Middle', 'Ring', 'Little finger'],
    pickingStrings: ['Bass strings: 6th, 5th and 4th', 'Usually the 3rd string', 'Usually the 2nd string', 'Usually the 1st string'],
    pickingTip: 'This is a useful starting pattern. Other patterns may assign different strings to the same fingers. Scores usually use lowercase p, i, m and a.',
    littleFinger: 'Little-finger notation',
    littleFingerIntro: 'The plucking-hand little finger is rarely used in classical arpeggios. It appears in some flamenco techniques, including rasgueado.',
    littleFingerVariants: ['A common marking from chico or chiquito (“little”).', 'From extremo (“outermost”).',
      'A convention used in some approaches to guitar playing.', 'Less common markings found in some editions and methods.'],
    littleFingerTip: 'Check the edition’s notation guide. An uppercase C with a fret number, such as C III, can indicate a barre (cejilla).',
    whichFinger: number => `Which finger does ${number} represent?`,
    whichNumber: name => `Which number represents “${name.toLowerCase()}”?`,
  },
  de: {
    title: 'Fingerbezeichnungen',
    body: 'Die Zahl in einem Punkt im Akkorddiagramm steht für den Finger, der die Saite drückt. Die Bundnummer zeigt, wo du drückst. Der Daumen der Greifhand liegt meist hinter dem Hals. Beim klassischen Gitarrenspiel bezeichnen p, i, m und a die Finger der Zupfhand.',
    pathIntro: 'Lerne, was die Ziffern 1–4 auf Akkorddiagrammen bedeuten, und ordne sie den Fingern zu.',
    fretting: 'Greifhand', picking: 'Zupfhand', thumb: 'Daumen',
    names: ['Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleiner Finger'],
    pickingStrings: ['Basssaiten: 6., 5. und 4.', 'Meist die 3. Saite', 'Meist die 2. Saite', 'Meist die 1. Saite'],
    pickingTip: 'Diese Aufteilung eignet sich für den Einstieg. Bei anderen Zupfmustern können die Finger andere Saiten spielen. In Noten stehen meist die Kleinbuchstaben p, i, m und a.',
    littleFinger: 'Zeichen für den kleinen Finger',
    littleFingerIntro: 'Bei klassischen Arpeggien spielt der kleine Finger der Zupfhand selten mit. Bei manchen Flamenco-Techniken wie dem Rasgueado kommt er zum Einsatz.',
    littleFingerVariants: ['Häufiges Zeichen von chico oder chiquito („klein“).', 'Von extremo („äußerster“).',
      'Zeichen in manchen Gitarrenschulen.', 'Seltenere Zeichen in einzelnen Ausgaben und Schulen.'],
    littleFingerTip: 'Beachte die Zeichenerklärung der Ausgabe. Ein großes C mit Bundnummer, etwa C III, kann einen Barrégriff (cejilla) bezeichnen.',
    whichFinger: number => `Für welchen Finger steht die Zahl ${number}?`,
    whichNumber: name => `Welche Zahl gehört zu „${name}“?`,
  },
  fr: {
    title: 'Notation des doigts',
    body: 'Le chiffre dans le point du diagramme indique quel doigt appuie sur la corde. Le numéro de case indique où appuyer. Le pouce de la main sur le manche se place généralement derrière celui-ci. En guitare classique, p, i, m et a identifient les doigts qui pincent les cordes.',
    pathIntro: 'Apprends à associer les chiffres 1 à 4 des diagrammes d’accords aux doigts.',
    fretting: 'Main sur le manche', picking: 'Main qui pince les cordes', thumb: 'Pouce',
    names: ['Index', 'Majeur', 'Annulaire', 'Auriculaire'],
    pickingStrings: ['Cordes graves : 6e, 5e et 4e', 'Généralement la 3e corde', 'Généralement la 2e corde', 'Généralement la 1re corde'],
    pickingTip: 'Cette répartition aide à débuter. D’autres arpèges utilisent les mêmes doigts sur des cordes différentes. Les partitions emploient généralement les minuscules p, i, m et a.',
    littleFinger: 'Notation de l’auriculaire',
    littleFingerIntro: 'L’auriculaire de la main qui pince joue rarement dans les arpèges classiques. Il intervient dans certaines techniques flamencas, comme le rasgueado.',
    littleFingerVariants: ['Signe courant venant de chico ou chiquito (« petit »).', 'De extremo (« à l’extrémité »).',
      'Signe employé dans certaines méthodes de guitare.', 'Signes plus rares dans certaines éditions et méthodes.'],
    littleFingerTip: 'Consulte les conventions de l’édition. Un C majuscule suivi du numéro de case, comme C III, peut indiquer un barré (cejilla).',
    whichFinger: number => `Quel doigt représente le chiffre ${number} ?`,
    whichNumber: name => `Quel chiffre correspond au doigt « ${name.toLowerCase()} » ?`,
  },
  es: {
    title: 'Notación de los dedos',
    body: 'El número dentro del círculo de un diagrama indica qué dedo pisa la cuerda. El número de traste indica dónde pisar. El pulgar de la mano que pisa suele apoyarse detrás del mástil. En guitarra clásica, p, i, m y a indican los dedos que pulsan las cuerdas.',
    pathIntro: 'Aprende qué significan los números 1–4 de los diagramas de acordes y asócialos a los dedos.',
    fretting: 'Mano que pisa las cuerdas', picking: 'Mano que pulsa las cuerdas', thumb: 'Pulgar',
    names: ['Índice', 'Medio', 'Anular', 'Meñique'],
    pickingStrings: ['Cuerdas graves: 6.ª, 5.ª y 4.ª', 'Normalmente la 3.ª cuerda', 'Normalmente la 2.ª cuerda', 'Normalmente la 1.ª cuerda'],
    pickingTip: 'Este reparto es útil para empezar. En otros arpegios, los dedos pueden pulsar cuerdas distintas. En las partituras se suelen usar las minúsculas p, i, m y a.',
    littleFinger: 'Notación del meñique',
    littleFingerIntro: 'El meñique de la mano que pulsa rara vez se usa en arpegios clásicos. Sí se usa en algunas técnicas del flamenco, como el rasgueado.',
    littleFingerVariants: ['Signo habitual que viene de chico o chiquito.', 'Viene de extremo.',
      'Signo que se usa en algunos métodos de guitarra.', 'Signos menos frecuentes en algunas ediciones y métodos.'],
    littleFingerTip: 'Consulta la leyenda de la edición. Una C mayúscula seguida del número de traste, como C III, puede indicar una cejilla.',
    whichFinger: number => `¿Qué dedo indica el número ${number}?`,
    whichNumber: name => `¿Qué número indica el dedo ${name.toLowerCase()}?`,
  },
};
