import type { Language } from './music.ts';

export const frettingFingers = [1, 2, 3, 4] as const;
export const pickingFingers = ['p', 'i', 'm', 'a'] as const;
export const fingerQuestions = [
  { finger: 1, askForNumber: false },
  { finger: 3, askForNumber: true },
  { finger: 2, askForNumber: false },
  { finger: 4, askForNumber: true },
] as const;

type FingerText = {
  title: string; body: string; pathIntro: string; fretting: string; picking: string;
  thumb: string; names: [string, string, string, string];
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
    whichFinger: number => `Який палець позначає цифра ${number}?`,
    whichNumber: name => `Якою цифрою позначають палець «${name.toLowerCase()}»?`,
  },
  en: {
    title: 'Finger notation',
    body: 'A number inside a dot on a chord diagram tells you which finger holds down the string. The fret number tells you where to press. The fretting thumb generally rests behind the neck. In classical guitar, p, i, m and a identify the fingers that pluck the strings.',
    pathIntro: 'Learn what 1–4 mean on chord diagrams and match each number to a finger.',
    fretting: 'Fretting hand', picking: 'Plucking hand', thumb: 'Thumb',
    names: ['Index', 'Middle', 'Ring', 'Little finger'],
    whichFinger: number => `Which finger does ${number} represent?`,
    whichNumber: name => `Which number represents “${name.toLowerCase()}”?`,
  },
  de: {
    title: 'Fingerbezeichnungen',
    body: 'Die Zahl in einem Punkt im Akkorddiagramm steht für den Finger, der die Saite drückt. Die Bundnummer zeigt, wo du drückst. Der Daumen der Greifhand liegt meist hinter dem Hals. Beim klassischen Gitarrenspiel bezeichnen p, i, m und a die Finger der Zupfhand.',
    pathIntro: 'Lerne, was die Ziffern 1–4 auf Akkorddiagrammen bedeuten, und ordne sie den Fingern zu.',
    fretting: 'Greifhand', picking: 'Zupfhand', thumb: 'Daumen',
    names: ['Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleiner Finger'],
    whichFinger: number => `Für welchen Finger steht die Zahl ${number}?`,
    whichNumber: name => `Welche Zahl gehört zu „${name}“?`,
  },
  fr: {
    title: 'Notation des doigts',
    body: 'Le chiffre dans le point du diagramme indique quel doigt appuie sur la corde. Le numéro de case indique où appuyer. Le pouce de la main sur le manche se place généralement derrière celui-ci. En guitare classique, p, i, m et a identifient les doigts qui pincent les cordes.',
    pathIntro: 'Apprends à associer les chiffres 1 à 4 des diagrammes d’accords aux doigts.',
    fretting: 'Main sur le manche', picking: 'Main qui pince les cordes', thumb: 'Pouce',
    names: ['Index', 'Majeur', 'Annulaire', 'Auriculaire'],
    whichFinger: number => `Quel doigt représente le chiffre ${number} ?`,
    whichNumber: name => `Quel chiffre correspond au doigt « ${name.toLowerCase()} » ?`,
  },
  es: {
    title: 'Notación de los dedos',
    body: 'El número dentro del círculo de un diagrama indica qué dedo pisa la cuerda. El número de traste indica dónde pisar. El pulgar de la mano que pisa suele apoyarse detrás del mástil. En guitarra clásica, p, i, m y a indican los dedos que pulsan las cuerdas.',
    pathIntro: 'Aprende qué significan los números 1–4 de los diagramas de acordes y asócialos a los dedos.',
    fretting: 'Mano que pisa las cuerdas', picking: 'Mano que pulsa las cuerdas', thumb: 'Pulgar',
    names: ['Índice', 'Medio', 'Anular', 'Meñique'],
    whichFinger: number => `¿Qué dedo indica el número ${number}?`,
    whichNumber: name => `¿Qué número indica el dedo ${name.toLowerCase()}?`,
  },
};
