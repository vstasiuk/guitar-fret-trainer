import type { Language } from './music';
import { intervalDegrees } from './intervals.ts';

const en = {
  title: 'Intervals and chord formulas', theory: 'Theory', lookup: 'Lookup', practice: 'Practice',
  intervals: 'Intervals', chords: 'Chords', forward: 'Build', reverse: 'Identify',
  root: 'Root note', from: 'First note', to: 'Second note (ascending)', octave: 'Octave above',
  type: 'Chord type', formula: 'Formula', semitones: 'Semitones', positions: 'Positions on the fretboard',
  pickNotes: 'Select the notes of the chord', noMatch: 'No chord in the library matches these notes.',
  openChord: 'View fingerings', listen: 'Listen',
  chordLesson: 'Start with the root (1), then count each degree from it. A major triad uses 1–3–5. Lower the third by one semitone to get 1–♭3–5. A seventh chord adds a fourth note. Compare 7 and ♭7 in the formulas below.',
  practiceIntro: 'Find intervals, build chords one note at a time, and change a single chord tone.',
  intervalTask: 'Find this interval above the marked note',
  buildTask: 'Build this chord from the root up. Play one note per degree.',
  changeTask: 'Play the one new note that changes the first chord into the second.',
  hint: 'Hint', reveal: 'Show a position', distanceHint: 'Semitones from the root', changeHint: 'Compare the changing degrees',
  right: 'Correct', wrong: 'Try again', done: 'Practice complete', restart: 'Practise again',
  qualities: ['Major', 'Minor', 'Diminished', 'Augmented', 'Dominant seventh', 'Major seventh', 'Minor seventh'],
  intervalNames: ['Unison', 'Minor second', 'Major second', 'Minor third', 'Major third', 'Perfect fourth', 'Augmented fourth', 'Diminished fifth', 'Perfect fifth', 'Minor sixth', 'Major sixth', 'Minor seventh', 'Major seventh', 'Octave'],
};
export const harmonyText: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Інтервали й формули акордів', theory: 'Теорія', lookup: 'Пошук', practice: 'Вправи',
    intervals: 'Інтервали', chords: 'Акорди', forward: 'Побудувати', reverse: 'Визначити',
    root: 'Основний тон', from: 'Перша нота', to: 'Друга нота (вгору)', octave: 'На октаву вище',
    type: 'Тип акорду', formula: 'Формула', semitones: 'Півтони', positions: 'Позиції на грифі',
    pickNotes: 'Вибери ноти акорду', noMatch: 'У базі немає акорду з таким набором нот.',
    openChord: 'Показати аплікатури', listen: 'Прослухати',
    chordLesson: 'Почни з основного тону (1) і рахуй кожен ступінь від нього. Формула мажорного тризвуку — 1–3–5. Опусти терцію на півтон, щоб отримати 1–♭3–5. Септакорд додає четверту ноту. Порівняй 7 і ♭7 у формулах нижче.',
    practiceIntro: 'Знайди інтервали, побудуй акорди нота за нотою та зміни одну ноту в акорді.',
    intervalTask: 'Знайди цей інтервал вгору від позначеної ноти',
    buildTask: 'Побудуй цей акорд від основного тону. Грай по одній ноті на кожен ступінь.',
    changeTask: 'Зіграй нову ноту, яка перетворює перший акорд на другий.',
    hint: 'Підказка', reveal: 'Показати позицію', distanceHint: 'Півтонів від основного тону', changeHint: 'Порівняй ступені, що змінюються',
    right: 'Правильно', wrong: 'Спробуй ще раз', done: 'Вправу завершено', restart: 'Повторити вправу',
    qualities: ['Мажорний', 'Мінорний', 'Зменшений', 'Збільшений', 'Домінантсептакорд', 'Великий мажорний септакорд', 'Малий мінорний септакорд'],
    intervalNames: ['Чиста прима', 'Мала секунда', 'Велика секунда', 'Мала терція', 'Велика терція', 'Чиста кварта', 'Збільшена кварта', 'Зменшена квінта', 'Чиста квінта', 'Мала секста', 'Велика секста', 'Мала септима', 'Велика септима', 'Чиста октава'],
  },
  de: {
    title: 'Intervalle und Akkordformeln', theory: 'Theorie', lookup: 'Nachschlagen', practice: 'Übungen',
    intervals: 'Intervalle', chords: 'Akkorde', forward: 'Bilden', reverse: 'Bestimmen',
    root: 'Grundton', from: 'Erster Ton', to: 'Zweiter Ton (aufwärts)', octave: 'Eine Oktave höher',
    type: 'Akkordtyp', formula: 'Formel', semitones: 'Halbtöne', positions: 'Positionen auf dem Griffbrett',
    pickNotes: 'Wähle die Akkordtöne', noMatch: 'Kein Akkord in der Bibliothek enthält genau diese Töne.',
    openChord: 'Griffe anzeigen', listen: 'Anhören',
    chordLesson: 'Zähle die Stufen vom Grundton (1) aus. Ein Dur-Dreiklang hat die Formel 1–3–5. Senke die Terz um einen Halbton ab, um 1–♭3–5 zu erhalten. Ein Septakkord fügt einen vierten Ton hinzu. Vergleiche unten 7 und ♭7.',
    practiceIntro: 'Finde Intervalle, bilde Akkorde Ton für Ton und verändere einen einzelnen Akkordton.',
    intervalTask: 'Finde dieses Intervall über dem markierten Ton',
    buildTask: 'Bilde den Akkord vom Grundton aus. Spiele einen Ton pro Stufe.',
    changeTask: 'Spiele den neuen Ton, der den ersten Akkord in den zweiten verwandelt.',
    hint: 'Tipp', reveal: 'Position zeigen', distanceHint: 'Halbtöne vom Grundton', changeHint: 'Vergleiche die Stufen, die sich ändern',
    right: 'Richtig', wrong: 'Versuche es erneut', done: 'Übung abgeschlossen', restart: 'Übung wiederholen',
    qualities: ['Dur', 'Moll', 'Vermindert', 'Übermäßig', 'Dominantseptakkord', 'Großer Durseptakkord', 'Kleiner Mollseptakkord'],
    intervalNames: ['Prime', 'Kleine Sekunde', 'Große Sekunde', 'Kleine Terz', 'Große Terz', 'Reine Quarte', 'Übermäßige Quarte', 'Verminderte Quinte', 'Reine Quinte', 'Kleine Sexte', 'Große Sexte', 'Kleine Septime', 'Große Septime', 'Oktave'],
  },
  fr: {
    title: 'Intervalles et formules d’accords', theory: 'Théorie', lookup: 'Recherche', practice: 'Exercices',
    intervals: 'Intervalles', chords: 'Accords', forward: 'Construire', reverse: 'Identifier',
    root: 'Fondamentale', from: 'Première note', to: 'Deuxième note (ascendante)', octave: 'À l’octave supérieure',
    type: 'Type d’accord', formula: 'Formule', semitones: 'Demi-tons', positions: 'Positions sur le manche',
    pickNotes: 'Sélectionne les notes de l’accord', noMatch: 'Aucun accord de la bibliothèque ne correspond à ces notes.',
    openChord: 'Voir les doigtés', listen: 'Écouter',
    chordLesson: 'Compte les degrés à partir de la fondamentale (1). Un accord parfait majeur suit 1–3–5. Baisse la tierce d’un demi-ton pour obtenir 1–♭3–5. Un accord de septième ajoute une quatrième note. Compare 7 et ♭7 dans les formules ci-dessous.',
    practiceIntro: 'Trouve des intervalles, construis des accords note par note et change une note d’un accord.',
    intervalTask: 'Trouve cet intervalle au-dessus de la note marquée',
    buildTask: 'Construis l’accord depuis la fondamentale. Joue une note par degré.',
    changeTask: 'Joue la nouvelle note qui transforme le premier accord en second.',
    hint: 'Indice', reveal: 'Montrer une position', distanceHint: 'Demi-tons depuis la fondamentale', changeHint: 'Compare les degrés qui changent',
    right: 'Correct', wrong: 'Réessaie', done: 'Exercice terminé', restart: 'Recommencer',
    qualities: ['Majeur', 'Mineur', 'Diminué', 'Augmenté', 'Septième de dominante', 'Septième majeure', 'Mineur septième'],
    intervalNames: ['Unisson', 'Seconde mineure', 'Seconde majeure', 'Tierce mineure', 'Tierce majeure', 'Quarte juste', 'Quarte augmentée', 'Quinte diminuée', 'Quinte juste', 'Sixte mineure', 'Sixte majeure', 'Septième mineure', 'Septième majeure', 'Octave'],
  },
  es: {
    title: 'Intervalos y fórmulas de acordes', theory: 'Teoría', lookup: 'Búsqueda', practice: 'Ejercicios',
    intervals: 'Intervalos', chords: 'Acordes', forward: 'Construir', reverse: 'Identificar',
    root: 'Fundamental', from: 'Primera nota', to: 'Segunda nota (ascendente)', octave: 'Una octava arriba',
    type: 'Tipo de acorde', formula: 'Fórmula', semitones: 'Semitonos', positions: 'Posiciones en el diapasón',
    pickNotes: 'Selecciona las notas del acorde', noMatch: 'Ningún acorde de la biblioteca coincide con estas notas.',
    openChord: 'Ver digitaciones', listen: 'Escuchar',
    chordLesson: 'Cuenta los grados desde la fundamental (1). Una tríada mayor tiene la fórmula 1–3–5. Baja la tercera un semitono para obtener 1–♭3–5. Un acorde de séptima añade una cuarta nota. Compara 7 y ♭7 en las fórmulas de abajo.',
    practiceIntro: 'Encuentra intervalos, construye acordes nota a nota y cambia una sola nota del acorde.',
    intervalTask: 'Encuentra este intervalo por encima de la nota marcada',
    buildTask: 'Construye el acorde desde la fundamental. Toca una nota por grado.',
    changeTask: 'Toca la nueva nota que transforma el primer acorde en el segundo.',
    hint: 'Pista', reveal: 'Mostrar una posición', distanceHint: 'Semitonos desde la fundamental', changeHint: 'Compara los grados que cambian',
    right: 'Correcto', wrong: 'Inténtalo de nuevo', done: 'Ejercicio terminado', restart: 'Volver a practicar',
    qualities: ['Mayor', 'Menor', 'Disminuido', 'Aumentado', 'Séptima de dominante', 'Séptima mayor', 'Menor séptima'],
    intervalNames: ['Unísono', 'Segunda menor', 'Segunda mayor', 'Tercera menor', 'Tercera mayor', 'Cuarta justa', 'Cuarta aumentada', 'Quinta disminuida', 'Quinta justa', 'Sexta menor', 'Sexta mayor', 'Séptima menor', 'Séptima mayor', 'Octava'],
  },
};

const alteredDegrees = ['♯1', '♯2', '♭4', '♯5', '♯6', '♭♭7', '♭8'] as const;
const alteredNames: Record<Language, readonly string[]> = {
  en: ['Augmented unison', 'Augmented second', 'Diminished fourth', 'Augmented fifth', 'Augmented sixth', 'Diminished seventh', 'Diminished octave'],
  uk: ['Збільшена прима', 'Збільшена секунда', 'Зменшена кварта', 'Збільшена квінта', 'Збільшена секста', 'Зменшена септима', 'Зменшена октава'],
  de: ['Übermäßige Prime', 'Übermäßige Sekunde', 'Verminderte Quarte', 'Übermäßige Quinte', 'Übermäßige Sexte', 'Verminderte Septime', 'Verminderte Oktave'],
  fr: ['Unisson augmenté', 'Seconde augmentée', 'Quarte diminuée', 'Quinte augmentée', 'Sixte augmentée', 'Septième diminuée', 'Octave diminuée'],
  es: ['Unísono aumentado', 'Segunda aumentada', 'Cuarta disminuida', 'Quinta aumentada', 'Sexta aumentada', 'Séptima disminuida', 'Octava disminuida'],
};

export function intervalName(degree: string, language: Language) {
  const index = intervalDegrees.findIndex(value => value === degree);
  if (index >= 0) return harmonyText[language].intervalNames[index];
  return alteredNames[language][alteredDegrees.findIndex(value => value === degree)] ?? degree;
}
