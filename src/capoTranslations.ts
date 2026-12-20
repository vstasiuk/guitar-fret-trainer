import type { Language } from './music.ts';

const en = {
  title: 'Capo', forward: 'Find the sounding chord', reverse: 'Find an open shape',
  intro: 'A capo raises each string by one semitone for every fret. Keep the same open chord shape and count from the capo.',
  shape: 'Open shape', fret: 'Capo fret', noCapo: 'No capo', sounding: 'Sounds as',
  target: 'Which chord should sound?', options: 'Open shapes for this chord', relativeFrets: 'The diagram counts frets from the capo.',
  listen: 'Listen',
};
export const capoText: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Каподастр', forward: 'Що звучатиме?', reverse: 'Яку форму зіграти?',
    intro: 'Кожен лад каподастра піднімає всі струни на півтон. Грай знайому відкриту форму й рахуй лади від каподастра.',
    shape: 'Відкрита форма', fret: 'Лад каподастра', noCapo: 'Без каподастра', sounding: 'Звучить як',
    target: 'Який акорд має звучати?', options: 'Відкриті форми для цього акорду', relativeFrets: 'На схемі лади відраховуються від каподастра.',
    listen: 'Прослухати',
  },
  de: {
    title: 'Kapodaster', forward: 'Klingenden Akkord finden', reverse: 'Offenen Griff finden',
    intro: 'Pro Bund erhöht der Kapodaster alle Saiten um einen Halbton. Spiele den vertrauten offenen Griff und zähle die Bünde ab dem Kapodaster.',
    shape: 'Offener Griff', fret: 'Kapodasterbund', noCapo: 'Ohne Kapodaster', sounding: 'Klingt als',
    target: 'Welcher Akkord soll klingen?', options: 'Offene Griffe für diesen Akkord', relativeFrets: 'Das Diagramm zählt die Bünde ab dem Kapodaster.',
    listen: 'Anhören',
  },
  fr: {
    title: 'Capodastre', forward: 'Trouver l’accord entendu', reverse: 'Trouver un doigté ouvert',
    intro: 'Le capodastre hausse toutes les cordes d’un demi-ton par case. Garde le même doigté ouvert et compte les cases à partir du capodastre.',
    shape: 'Doigté ouvert', fret: 'Case du capodastre', noCapo: 'Sans capodastre', sounding: 'Accord entendu',
    target: 'Quel accord veux-tu entendre ?', options: 'Doigtés ouverts pour cet accord', relativeFrets: 'Le diagramme compte les cases à partir du capodastre.',
    listen: 'Écouter',
  },
  es: {
    title: 'Cejilla', forward: 'Encontrar el acorde que suena', reverse: 'Encontrar una forma abierta',
    intro: 'La cejilla sube todas las cuerdas un semitono por traste. Mantén la forma abierta y cuenta los trastes desde la cejilla.',
    shape: 'Forma abierta', fret: 'Traste de la cejilla', noCapo: 'Sin cejilla', sounding: 'Suena como',
    target: '¿Qué acorde debe sonar?', options: 'Formas abiertas para este acorde', relativeFrets: 'El diagrama cuenta los trastes desde la cejilla.',
    listen: 'Escuchar',
  },
};
