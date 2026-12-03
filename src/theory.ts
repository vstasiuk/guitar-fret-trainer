import { positionAt } from './music.ts';

export const theoryTopics = ['notes', 'frets', 'unison', 'octaves', 'bString', 'twelfth', 'intervals', 'major', 'minor'] as const;
export type TheoryTopic = typeof theoryTopics[number];

export const examples = {
  intervals: [positionAt(5, 3), positionAt(5, 6), positionAt(5, 7), positionAt(4, 5)],
  major: [positionAt(5, 3), positionAt(5, 5), positionAt(4, 2), positionAt(4, 3),
    positionAt(4, 5), positionAt(3, 2), positionAt(3, 4), positionAt(3, 5)],
  minor: [positionAt(5, 3), positionAt(5, 5), positionAt(5, 6), positionAt(4, 3),
    positionAt(4, 5), positionAt(4, 6), positionAt(3, 3), positionAt(3, 5)],
  notes: [positionAt(5, 3), positionAt(5, 5), positionAt(5, 7)],
  frets: [positionAt(1, 0), positionAt(1, 1), positionAt(1, 2), positionAt(1, 3)],
  unison: [positionAt(5, 5), positionAt(4, 0), positionAt(3, 4), positionAt(2, 0)],
  octaves: [positionAt(6, 3), positionAt(4, 5)],
  bString: [positionAt(4, 2), positionAt(2, 5)],
  twelfth: [positionAt(6, 0), positionAt(6, 12), positionAt(1, 0), positionAt(1, 12)],
};

type Lesson = { title: string; body: string };
const uk: Record<TheoryTopic, Lesson> = {
  intervals: { title: 'Інтервали', body: 'Інтервал — відстань між двома звуками. На одній струні один лад дорівнює півтону, два лади — цілому тону. Зіграй до (C), потім мі-бемоль (E♭): три півтони утворюють малу терцію. Повернись до C і зіграй мі (E): чотири півтони дають велику терцію. Від C до соль (G) — сім півтонів, чиста квінта. Щоразу починай із C, щоб почути різницю.' },
  major: { title: 'Мажор', body: 'Лад визначає, як ноти пов’язані з головною нотою — тонікою. Гама проходить його ступені по черзі. Відстані в мажорній гамі: тон, тон, півтон, тон, тон, тон, півтон. Зіграй до мажор угору: C → D → E → F → G → A → B → C. Зверни увагу: півтони тут між E і F та між B і C. Щоб почути мажорний тризвук, зіграй лише C → E → G.' },
  minor: { title: 'Натуральний мінор', body: 'У натуральному мінорі кроки такі: тон, півтон, тон, тон, півтон, тон, тон. Зіграй до мінор: C → D → E♭ → F → G → A♭ → B♭ → C. Порівняй із до мажором: третій, шостий і сьомий ступені нижчі на півтону. Зіграй мінорний тризвук C → E♭ → G, а тоді мажорний C → E → G у сусідній темі. Послухай, як зміна однієї ноти змінює звучання.' },
  notes: { title: 'Назви нот', body: 'До, ре, мі, фа, соль, ля, сі позначають буквами C, D, E, F, G, A, B. Після сі знову йде до. Струни рахують від найтоншої (1) до найтовстішої (6). На п’ятій струні зіграй до → ре → мі на ладах 3, 5 і 7.' },
  frets: { title: 'Крок між нотами', body: 'Лад 0 — відкрита струна. Кожен наступний лад підвищує звук на півтону. Між мі й фа та між сі й до — один лад, між іншими сусідніми основними нотами — два. На першій струні зіграй E → F → F♯ → G. Дієз ♯ підвищує ноту на півтону, бемоль ♭ знижує: F♯ і G♭ тут звучать однаково.' },
  unison: { title: 'Та сама висота', body: 'На 5-му ладу товстішої струни зазвичай звучить та сама нота, що й на сусідній відкритій тоншій. Порівняй дві D. Виняток — перехід із 3-ї струни на 2-гу: зіграй 4-й лад на 3-й і відкриту 2-гу. Обидві дадуть B тієї самої висоти.' },
  octaves: { title: 'Форма октави', body: 'Октава — та сама назва ноти, але звук вищий або нижчий. Від 6-ї або 5-ї струни перейди через одну струну до тоншої й додай два лади. Наприклад, G на 6-й струні, 3-му ладу, повторюється октавою вище на 4-й струні, 5-му ладу. Зсувай обидві точки на один лад разом — форма збережеться.' },
  bString: { title: 'Через струну B', body: 'Якщо починаєш на 4-й або 3-й струні, октава через одну струну до тоншої лежить на три лади далі. Це через стрій пари G–B. Зіграй дві E: 4-та струна, 2-й лад → 2-га струна, 5-й лад.' },
  twelfth: { title: 'Орієнтир на 12-му ладу', body: 'На 12-му ладу кожної струни повертається назва відкритої ноти — октавою вище. Спробуй відкриту 6-ту струну й її 12-й лад. Ще один орієнтир: обидві крайні струни налаштовані на E, тому на однакових ладах назви нот збігаються, а висота відрізняється на дві октави.' },
};

const en: typeof uk = {
  intervals: { title: 'Intervals', body: 'An interval is the distance between two pitches. On one string, one fret is a semitone and two frets make a whole tone. Play C, then E♭: three semitones make a minor third. Start again at C and play E: four semitones make a major third. C to G spans seven semitones, a perfect fifth. Return to C before each pair to hear the difference.' },
  major: { title: 'Major', body: 'The tonic is the note that feels like home. A scale puts the notes in order from one tonic to the next. The major scale goes up in these steps: whole, whole, half, whole, whole, whole, half. Play C major: C → D → E → F → G → A → B → C. Listen for the half steps from E to F and B to C. Then play just C → E → G to hear the major triad.' },
  minor: { title: 'Natural minor', body: 'The natural minor scale goes up in these steps: whole, half, whole, whole, half, whole, whole. Play C minor: C → D → E♭ → F → G → A♭ → B♭ → C. Compared with C major, the third, sixth and seventh notes are one semitone lower. Play the minor triad C → E♭ → G, then try C → E → G in the Major topic. Listen to how changing one note changes the sound.' },
  notes: { title: 'Note names', body: 'Do, re, mi, fa, sol, la and ti are C, D, E, F, G, A and B in fixed-do notation. After B comes C again. Strings are numbered from the thinnest (1) to the thickest (6). On string 5, play C → D → E at frets 3, 5 and 7.' },
  frets: { title: 'Steps and frets', body: 'Fret 0 means an open string. Each fret raises the pitch by one semitone. E to F and B to C take one fret. The other adjacent natural notes take two. Play E → F → F♯ → G on string 1. A sharp (♯) raises a note by one semitone and a flat (♭) lowers it: F♯ and G♭ sound the same here.' },
  unison: { title: 'Same pitch', body: 'Fret 5 on a thicker string usually matches the next thinner open string. Compare the two D notes. The exception is the move from string 3 to string 2: play fret 4 on string 3 and then open string 2. Both give you B at the same pitch.' },
  octaves: { title: 'Octave shape', body: 'An octave gives you the same note name at a higher or lower pitch. Starting on string 6 or 5, move two strings toward the thinner strings and add two frets. Try G on string 6, fret 3, then G one octave higher on string 4, fret 5. Slide both positions one fret together and the shape still works.' },
  bString: { title: 'Across the B string', body: 'Starting on string 4 or 3, move two strings toward the thinner strings and add three frets for an octave. The extra fret comes from the tuning between G and B. Try both E notes: string 4, fret 2 → string 2, fret 5.' },
  twelfth: { title: 'Fret 12 landmark', body: 'At fret 12 each string repeats its open note one octave higher. Compare open string 6 with its 12th fret. Another shortcut: both outer strings are tuned to E. At matching frets they share a note name, two octaves apart.' },
};

export const theoryLessons = { uk, en };
