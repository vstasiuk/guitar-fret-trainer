import type { Language } from './music.ts';
import type { SeventhType } from './sevenths.ts';

type SeventhText = {
  title: string;
  intro: string;
  compare: string;
  compareHint: string;
  arpeggio: string;
  resolutionTitle: string;
  resolution: string;
  practice: string;
  practiceIntro: string;
  add: string;
  question: string;
  choices: [string, string, string];
  names: Record<SeventhType, string>;
  explanations: Record<SeventhType, string>;
};

export const seventhText: Record<Language, SeventhText> = {
  uk: {
    title: 'Септакорди',
    intro: 'Септакорд має чотири різні ноти. Почни з тризвуку (1–3–5) і додай септиму — сьомий ступінь від основного тону. У до-мажорі тризвук C складається з до, мі й соль. Додай сі — отримаєш Cmaj7. Додай сі-бемоль — отримаєш C7.',
    compare: 'Один основний тон, п’ять септакордів',
    compareHint: 'Почни з C, Cmaj7 і C7. Прослухай ноти по черзі й порівняй останню. Далі порівняй Cm7, Cm7♭5 і Cdim7, щоб почути, як змінюються терція, квінта та септима.',
    arpeggio: 'Прослухати ноти по черзі',
    resolutionTitle: 'Як G7 веде до C',
    resolution: 'У тональності до-мажор G7 часто переходить у C. Сі в G7 піднімається на півтону до до, а фа опускається на півтону до мі. Прослухай перехід і зверни увагу на ці дві ноти.',
    practice: 'Тренувати септакорди',
    practiceIntro: 'Додай четверту ноту до знайомого тризвуку, зміни один ступінь і побудуй септакорд нота за нотою.',
    add: 'Знайди й зіграй лише нову ноту, яку треба додати до тризвуку.',
    question: 'Яку ноту треба додати до тризвуку C, щоб отримати C7?',
    choices: ['B♭ (сі-бемоль)', 'B (сі)', 'A (ля)'],
    names: { maj7: 'Мажорний із великою септимою', '7': 'Домінантсептакорд', m7: 'Мінорний із малою септимою', m7b5: 'Напівзменшений', dim7: 'Зменшений' },
    explanations: {
      maj7: 'До мажорного тризвуку додаємо велику септиму (7), на півтону нижчу від октави.',
      '7': 'До мажорного тризвуку додаємо малу септиму (♭7), на цілий тон нижчу від октави. У назві акорду цей тип позначають просто 7.',
      m7: 'До мінорного тризвуку додаємо малу септиму (♭7). Мінорний характер задає мала терція (♭3).',
      m7b5: 'Понизь квінту Cm7 на півтону. Отримаєш Cm7♭5, який також пишуть Cø7.',
      dim7: 'Понизь септиму Cm7♭5 ще на півтону. B♭ стає B♭♭. Написання зберігає сьомий ступінь B, хоча B♭♭ звучить як A. Інше позначення акорду — C°7.',
    },
  },
  en: {
    title: 'Seventh chords',
    intro: 'A seventh chord has four distinct notes. Start with a triad (1–3–5) and add the seventh degree above its root. The C major triad contains C, E and G. Add B to get Cmaj7, or add B♭ to get C7.',
    compare: 'Five seventh chords on the same root',
    compareHint: 'Start with C, Cmaj7 and C7. Listen to the notes in order and compare the last note. Then compare Cm7, Cm7♭5 and Cdim7 to hear how the third, fifth and seventh change.',
    arpeggio: 'Hear the notes in order',
    resolutionTitle: 'How G7 leads to C',
    resolution: 'In C major, G7 often resolves to C. The B in G7 can rise a semitone to C, while F can fall a semitone to E. Listen for these two notes in the progression.',
    practice: 'Practise seventh chords',
    practiceIntro: 'Add a fourth note to a familiar triad, change one degree and build a seventh chord one note at a time.',
    add: 'Find and play the one new note to add to the triad.',
    question: 'Which note do you add to the C triad to get C7?',
    choices: ['B♭', 'B', 'A'],
    names: { maj7: 'Major seventh', '7': 'Dominant seventh', m7: 'Minor seventh', m7b5: 'Half-diminished', dim7: 'Diminished seventh' },
    explanations: {
      maj7: 'Add a major seventh (7), one semitone below the octave, to a major triad.',
      '7': 'Add a minor seventh (♭7), a whole step below the octave, to a major triad. This chord type uses the suffix 7.',
      m7: 'Add a minor seventh (♭7) to a minor triad. The minor third (♭3) gives the chord its minor quality.',
      m7b5: 'Lower the fifth of Cm7 one semitone. The result is Cm7♭5, also written Cø7.',
      dim7: 'Lower the seventh of Cm7♭5 one more semitone. B♭ becomes B♭♭. The spelling keeps the letter B for the seventh degree, even though B♭♭ sounds like A. The chord is also written C°7.',
    },
  },
  de: {
    title: 'Septakkorde',
    intro: 'Ein Septakkord hat vier verschiedene Töne. Beginne mit einem Dreiklang (1–3–5) und füge die siebte Stufe über dem Grundton hinzu. Der C-Dur-Dreiklang enthält C, E und G. Mit B (H) erhältst du Cmaj7, mit B♭ (B) erhältst du C7.',
    compare: 'Fünf Septakkorde mit demselben Grundton',
    compareHint: 'Beginne mit C, Cmaj7 und C7. Höre die Töne nacheinander und vergleiche den letzten. Vergleiche danach Cm7, Cm7♭5 und Cdim7. Achte auf Terz, Quinte und Septime.',
    arpeggio: 'Töne nacheinander anhören',
    resolutionTitle: 'Wie G7 zu C führt',
    resolution: 'In C-Dur löst sich G7 oft nach C auf. B (H) aus G7 kann einen Halbton nach C steigen, während F einen Halbton nach E sinkt. Höre auf diese beiden Töne.',
    practice: 'Septakkorde üben',
    practiceIntro: 'Füge einem Dreiklang einen vierten Ton hinzu, ändere eine Stufe und bilde einen Septakkord Ton für Ton.',
    add: 'Finde und spiele den Ton, der zum Dreiklang hinzukommt.',
    question: 'Welchen Ton fügst du zum C-Dreiklang hinzu, um C7 zu bilden?',
    choices: ['B♭ (B)', 'B (H)', 'A'],
    names: { maj7: 'Dur mit großer Septime', '7': 'Dominantseptakkord', m7: 'Moll mit kleiner Septime', m7b5: 'Halbvermindert', dim7: 'Verminderter Septakkord' },
    explanations: {
      maj7: 'Füge zum Dur-Dreiklang die große Septime (7) hinzu. Sie liegt einen Halbton unter der Oktave.',
      '7': 'Füge zum Dur-Dreiklang die kleine Septime (♭7) hinzu. Sie liegt einen Ganzton unter der Oktave. Der Akkordtyp trägt den Zusatz 7.',
      m7: 'Füge zum Moll-Dreiklang die kleine Septime (♭7) hinzu. Die kleine Terz (♭3) bestimmt den Mollcharakter.',
      m7b5: 'Senke die Quinte von Cm7 um einen Halbton. So entsteht Cm7♭5, auch Cø7 genannt.',
      dim7: 'Senke die Septime von Cm7♭5 um einen weiteren Halbton. B♭ wird zu B♭♭. Die Schreibweise zeigt die siebte Stufe, obwohl B♭♭ wie A klingt. Du findest auch das Symbol C°7.',
    },
  },
  fr: {
    title: 'Accords de septième',
    intro: 'Un accord de septième contient quatre notes différentes. Pars d’une triade (1–3–5) et ajoute le septième degré au-dessus de la fondamentale. La triade de do majeur contient do, mi et sol. Ajoute si pour obtenir Cmaj7 ou si bémol pour obtenir C7.',
    compare: 'Cinq accords de septième sur la même fondamentale',
    compareHint: 'Commence par C, Cmaj7 et C7. Écoute les notes dans l’ordre et compare la dernière. Compare ensuite Cm7, Cm7♭5 et Cdim7. Écoute la tierce, la quinte et la septième.',
    arpeggio: 'Écouter les notes dans l’ordre',
    resolutionTitle: 'Comment G7 mène à C',
    resolution: 'En do majeur, G7 se résout souvent sur C. Le si de G7 peut monter d’un demi-ton vers do, et le fa descendre d’un demi-ton vers mi. Écoute ces deux notes dans l’enchaînement.',
    practice: 'Travailler les accords de septième',
    practiceIntro: 'Ajoute une quatrième note à une triade, change un degré et construis un accord de septième note par note.',
    add: 'Trouve et joue la nouvelle note à ajouter à la triade.',
    question: 'Quelle note faut-il ajouter à la triade de do pour obtenir C7 ?',
    choices: ['Si♭ (B♭)', 'Si (B)', 'La (A)'],
    names: { maj7: 'Septième majeure', '7': 'Septième de dominante', m7: 'Mineur septième', m7b5: 'Demi-diminué', dim7: 'Septième diminuée' },
    explanations: {
      maj7: 'Ajoute à la triade majeure une septième majeure (7), située un demi-ton sous l’octave.',
      '7': 'Ajoute à la triade majeure une septième mineure (♭7), située un ton sous l’octave. Le suffixe de l’accord est 7.',
      m7: 'Ajoute une septième mineure (♭7) à la triade mineure. La tierce mineure (♭3) donne son caractère mineur.',
      m7b5: 'Baisse la quinte de Cm7 d’un demi-ton. Tu obtiens Cm7♭5, aussi écrit Cø7.',
      dim7: 'Baisse la septième de Cm7♭5 d’un demi-ton supplémentaire. Si♭ devient si♭♭. L’écriture conserve le septième degré, même si si♭♭ sonne comme la. On écrit aussi C°7.',
    },
  },
  es: {
    title: 'Acordes de séptima',
    intro: 'Un acorde de séptima tiene cuatro notas distintas. Empieza con una tríada (1–3–5) y añade el séptimo grado desde la fundamental. La tríada de do mayor contiene do, mi y sol. Añade si para obtener Cmaj7 o si bemol para obtener C7.',
    compare: 'Cinco acordes de séptima con la misma fundamental',
    compareHint: 'Empieza con C, Cmaj7 y C7. Escucha las notas en orden y compara la última. Luego compara Cm7, Cm7♭5 y Cdim7. Fíjate en la tercera, la quinta y la séptima.',
    arpeggio: 'Escuchar las notas en orden',
    resolutionTitle: 'Cómo G7 lleva a C',
    resolution: 'En do mayor, G7 suele resolver en C. El si de G7 puede subir un semitono a do, mientras el fa baja un semitono a mi. Escucha esas dos notas en la progresión.',
    practice: 'Practicar acordes de séptima',
    practiceIntro: 'Añade una cuarta nota a una tríada, cambia un grado y construye un acorde de séptima nota por nota.',
    add: 'Encuentra y toca la nota nueva que debes añadir a la tríada.',
    question: '¿Qué nota debes añadir a la tríada de do para obtener C7?',
    choices: ['Si♭ (B♭)', 'Si (B)', 'La (A)'],
    names: { maj7: 'Séptima mayor', '7': 'Séptima de dominante', m7: 'Menor séptima', m7b5: 'Semidisminuido', dim7: 'Séptima disminuida' },
    explanations: {
      maj7: 'Añade una séptima mayor (7), un semitono por debajo de la octava, a una tríada mayor.',
      '7': 'Añade una séptima menor (♭7), un tono por debajo de la octava, a una tríada mayor. El sufijo del acorde es 7.',
      m7: 'Añade una séptima menor (♭7) a una tríada menor. La tercera menor (♭3) le da su carácter menor.',
      m7b5: 'Baja un semitono la quinta de Cm7. Obtendrás Cm7♭5, también escrito Cø7.',
      dim7: 'Baja un semitono más la séptima de Cm7♭5. Si♭ pasa a si♭♭. La escritura conserva el séptimo grado, aunque si♭♭ suena como la. También se escribe C°7.',
    },
  },
};
