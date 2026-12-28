import type { Language } from './music.ts';

const en = {
  title: 'Capo', calculator: 'Capo calculator',
  lesson: 'A capo clamps all six strings at the same fret. Place it just behind the fret wire, on the side toward the headstock, and use only enough pressure for each string to ring clearly. Check the tuning after you fit it.\n\nThe capo acts as a new nut. Each fret raises the pitch by one semitone while the chord shapes stay the same. With the capo at fret 2, a G shape sounds as A. Guitarists use this to suit a singer’s range or keep familiar open chord shapes.',
  forward: 'Find the sounding chord', reverse: 'Find an open shape',
  intro: 'A capo raises each string by one semitone for every fret. Keep the same open chord shape and count from the capo.',
  shape: 'Open shape', fret: 'Capo fret', noCapo: 'No capo', sounding: 'Sounds as',
  target: 'Which chord should sound?', options: 'Open shapes for this chord', relativeFrets: 'The diagram counts frets from the capo.',
  listen: 'Listen',
};
export const capoText: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Каподастр', calculator: 'Калькулятор каподастра',
    lesson: 'Каподастр притискає всі шість струн на одному ладу. Став його впритул до металевого поріжка ладу з боку головки грифа. Притисни так, щоб усі струни звучали чисто, і перевір стрій після встановлення.\n\nКаподастр стає новим поріжком, від якого відраховують лади в акордових формах. Кожен лад підвищує звучання на півтон. Наприклад, із каподастром на 2-му ладу форма G звучить як A. Так можна підібрати тональність під голос і грати знайомими відкритими акордами.',
    forward: 'Що звучатиме?', reverse: 'Яку форму зіграти?',
    intro: 'Кожен лад каподастра піднімає всі струни на півтон. Грай знайому відкриту форму й рахуй лади від каподастра.',
    shape: 'Відкрита форма', fret: 'Лад каподастра', noCapo: 'Без каподастра', sounding: 'Звучить як',
    target: 'Який акорд має звучати?', options: 'Відкриті форми для цього акорду', relativeFrets: 'На схемі лади відраховуються від каподастра.',
    listen: 'Прослухати',
  },
  de: {
    title: 'Kapodaster', calculator: 'Kapodaster-Rechner',
    lesson: 'Ein Kapodaster drückt alle sechs Saiten am selben Bund ab. Setze ihn dicht hinter das Bundstäbchen auf der Seite zum Gitarrenkopf. Drücke nur so fest, dass alle Saiten klar klingen, und kontrolliere danach die Stimmung.\n\nDer Kapodaster dient als neuer Sattel. Mit jedem Bund steigt der Ton um einen Halbton, die Griffe bleiben gleich. Ein G-Griff mit Kapodaster am 2. Bund klingt als A. So lassen sich die Tonart an die Stimme anpassen und vertraute offene Griffe weiterspielen.',
    forward: 'Klingenden Akkord finden', reverse: 'Offenen Griff finden',
    intro: 'Pro Bund erhöht der Kapodaster alle Saiten um einen Halbton. Spiele den vertrauten offenen Griff und zähle die Bünde ab dem Kapodaster.',
    shape: 'Offener Griff', fret: 'Kapodasterbund', noCapo: 'Ohne Kapodaster', sounding: 'Klingt als',
    target: 'Welcher Akkord soll klingen?', options: 'Offene Griffe für diesen Akkord', relativeFrets: 'Das Diagramm zählt die Bünde ab dem Kapodaster.',
    listen: 'Anhören',
  },
  fr: {
    title: 'Capodastre', calculator: 'Calculateur de capodastre',
    lesson: 'Le capodastre pince les six cordes à la même case. Place-le juste derrière la frette, du côté de la tête, et serre juste assez pour que toutes les cordes sonnent clairement. Vérifie ensuite l’accordage.\n\nLe capodastre sert de nouveau sillet. Chaque case monte le son d’un demi-ton et les doigtés restent les mêmes. À la 2e case, une forme de sol (G) sonne comme un la (A). Tu peux ainsi adapter la tonalité à la voix tout en gardant des accords ouverts familiers.',
    forward: 'Trouver l’accord entendu', reverse: 'Trouver un doigté ouvert',
    intro: 'Le capodastre hausse toutes les cordes d’un demi-ton par case. Garde le même doigté ouvert et compte les cases à partir du capodastre.',
    shape: 'Doigté ouvert', fret: 'Case du capodastre', noCapo: 'Sans capodastre', sounding: 'Accord entendu',
    target: 'Quel accord veux-tu entendre ?', options: 'Doigtés ouverts pour cet accord', relativeFrets: 'Le diagramme compte les cases à partir du capodastre.',
    listen: 'Écouter',
  },
  es: {
    title: 'Cejilla', calculator: 'Calculadora de cejilla',
    lesson: 'La cejilla sujeta las seis cuerdas en el mismo traste. Colócala justo detrás de la barra metálica, hacia el clavijero, y aprieta lo justo para que todas las cuerdas suenen limpias. Comprueba la afinación después de colocarla.\n\nLa cejilla hace de cejuela nueva. Cada traste eleva el sonido un semitono y las formas de los acordes se mantienen. Con la cejilla en el segundo traste, una forma de sol (G) suena como la (A). Así puedes adaptar la tonalidad a la voz y conservar digitaciones abiertas conocidas.',
    forward: 'Encontrar el acorde que suena', reverse: 'Encontrar una forma abierta',
    intro: 'La cejilla sube todas las cuerdas un semitono por traste. Mantén la forma abierta y cuenta los trastes desde la cejilla.',
    shape: 'Forma abierta', fret: 'Traste de la cejilla', noCapo: 'Sin cejilla', sounding: 'Suena como',
    target: '¿Qué acorde debe sonar?', options: 'Formas abiertas para este acorde', relativeFrets: 'El diagrama cuenta los trastes desde la cejilla.',
    listen: 'Escuchar',
  },
};
