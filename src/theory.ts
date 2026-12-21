import { fingerNotationText } from './fingerNotationContent.ts';
import { positionAt } from './music.ts';
import type { Language } from './music.ts';
import { capoText } from './capoTranslations.ts';
import { expandedLabels, expandedLesson, expandedTopics } from './expandedTheory.ts';
import type { ExpandedTopic } from './expandedTheory.ts';
import { translations } from './translations.ts';

export const theoryGroups = [
  ['guitarParts', 'standardTuning', 'stringsOnStaff'],
  ['notes', 'frets', 'fingers', 'unison', 'octaves', 'bString', 'twelfth'],
  ['staff', 'clefs', 'octaveMarks', 'tablature', 'staffAndTab'],
  ['durations', 'meters'],
  ['intervals', 'major', 'minor', 'pentatonic', 'triads', 'sevenths', 'fifths', 'progression'],
] as const;
export const theoryTopics = theoryGroups.flat();
export type TheoryTopic = typeof theoryTopics[number];
type OriginalTopic = Exclude<TheoryTopic, ExpandedTopic>;
export type FretboardTheoryTopic = Exclude<OriginalTopic, 'fingers'>;

export function isExpandedTheoryTopic(topic: TheoryTopic): topic is ExpandedTopic {
  return expandedTopics.some(value => value === topic);
}

export function restoreTheoryTopic(value: string | null): TheoryTopic {
  return theoryTopics.find(topic => topic === value) ?? theoryTopics[0];
}

export function adjacentTheoryTopic(topic: TheoryTopic, direction: -1 | 1): TheoryTopic | undefined {
  return theoryTopics[theoryTopics.indexOf(topic) + direction];
}


export const examples = {
  intervals: [positionAt(5, 3), positionAt(5, 6), positionAt(5, 7), positionAt(4, 5)],
  major: [positionAt(5, 3), positionAt(5, 5), positionAt(4, 2), positionAt(4, 3),
    positionAt(4, 5), positionAt(3, 2), positionAt(3, 4), positionAt(3, 5)],
  minor: [positionAt(5, 3), positionAt(5, 5), positionAt(5, 6), positionAt(4, 3),
    positionAt(4, 5), positionAt(4, 6), positionAt(3, 3), positionAt(3, 5)],
  notes: [positionAt(5, 3), positionAt(5, 5), positionAt(5, 7)],
  frets: [positionAt(1, 0), positionAt(1, 1), positionAt(1, 2), positionAt(1, 3)],
  staff: [positionAt(5, 3), positionAt(4, 2), positionAt(4, 3)],
  clefs: [positionAt(4, 2), positionAt(3, 0), positionAt(2, 0)],
  octaveMarks: [positionAt(6, 0), positionAt(4, 2), positionAt(1, 0)],
  unison: [positionAt(5, 5), positionAt(4, 0), positionAt(3, 4), positionAt(2, 0)],
  octaves: [positionAt(6, 3), positionAt(4, 5)],
  bString: [positionAt(4, 2), positionAt(2, 5)],
  twelfth: [positionAt(6, 0), positionAt(6, 12), positionAt(1, 0), positionAt(1, 12)],
};

type Lesson = { title: string; body: string };
const uk: Record<OriginalTopic, Lesson> = {
  fingers: fingerNotationText.uk,
  staff: { title: 'Нотний стан', body: 'Нотний стан має п’ять ліній і чотири проміжки. Їх рахують знизу вгору. Нота стоїть на лінії або між лініями. У скрипковому ключі нижня лінія — E (мі), а перший проміжок — F (фа). Короткі додаткові лінії дають змогу записувати ноти за межами стану. Торкнися C (до) в прикладі: воно записане на першій додатковій лінії знизу.' },
  clefs: { title: 'Музичні ключі', body: 'Ключ визначає, які ноти стоять на лініях і в проміжках. Скрипковий ключ закручується навколо другої лінії знизу — це G (соль). Дві крапки басового ключа оточують четверту лінію — F (фа). Ключ до вказує, де записане середнє до: на третій лінії в альтовому ключі й на четвертій у теноровому. Гітарні партії зазвичай читають зі скрипкового ключа.' },
  octaveMarks: { title: 'Октавні позначки', body: 'Маленька 8 під скрипковим ключем означає, що ноти звучать на октаву нижче від запису. Наприклад, відкрита 6-та струна звучить як E2 (мі), а на стані записується як E3 (мі). У гітарних партіях це правило діє й без цифри 8. Позначки 8va над уривком і 8vb під ним зміщують лише позначені ноти на одну октаву вгору або вниз. Позначки 15ma та 15mb зміщують їх на дві октави.' },
  intervals: { title: 'Інтервали', body: 'Інтервал — відстань між двома звуками. На одній струні один лад дорівнює півтону, два лади — цілому тону. Зіграй C (до), потім E♭ (мі-бемоль): три півтони утворюють малу терцію. Повернись до C (до) і зіграй E (мі): чотири півтони дають велику терцію. Від C (до) до G (соль) — сім півтонів, чиста квінта. Щоразу починай із C (до), щоб почути різницю.' },
  major: { title: 'Мажор', body: 'Лад визначає, як ноти пов’язані з головною нотою — тонікою. Гама проходить його ступені по черзі. Відстані в мажорній гамі: тон, тон, півтон, тон, тон, тон, півтон. Зіграй до мажор угору: C (до) → D (ре) → E (мі) → F (фа) → G (соль) → A (ля) → B (сі) → C (до). Зверни увагу: півтони тут між E (мі) і F (фа) та між B (сі) і C (до). Щоб почути мажорний тризвук, зіграй лише C (до) → E (мі) → G (соль).' },
  minor: { title: 'Натуральний мінор', body: 'У натуральному мінорі кроки такі: тон, півтон, тон, тон, півтон, тон, тон. Зіграй до мінор: C (до) → D (ре) → E♭ (мі-бемоль) → F (фа) → G (соль) → A♭ (ля-бемоль) → B♭ (сі-бемоль) → C (до). Порівняй із до мажором: третій, шостий і сьомий ступені нижчі на півтону. Зіграй мінорний тризвук C (до) → E♭ (мі-бемоль) → G (соль), а тоді мажорний C (до) → E (мі) → G (соль) у сусідній темі. Послухай, як зміна однієї ноти змінює звучання.' },
  notes: { title: 'Назви нот', body: 'Назви й літери нот: C (до), D (ре), E (мі), F (фа), G (соль), A (ля), B (сі). Після сі знову йде до. Струни рахують від найтоншої (1) до найтовстішої (6). На п’ятій струні зіграй до → ре → мі на ладах 3, 5 і 7.' },
  frets: { title: 'Крок між нотами', body: 'Лад 0 — відкрита струна. Кожен наступний лад підвищує звук на півтону. Між мі й фа та між сі й до — один лад, між іншими сусідніми основними нотами — два. На першій струні зіграй E (мі) → F (фа) → F♯ (фа-дієз) → G (соль). Дієз ♯ підвищує ноту на півтону, бемоль ♭ знижує: F♯ (фа-дієз) і G♭ (соль-бемоль) тут звучать однаково.' },
  unison: { title: 'Та сама висота', body: 'На 5-му ладу товстішої струни зазвичай звучить та сама нота, що й на сусідній відкритій тоншій. Порівняй дві D (ре). Виняток — перехід із 3-ї струни на 2-гу: зіграй 4-й лад на 3-й і відкриту 2-гу. Обидві дадуть B (сі) тієї самої висоти.' },
  octaves: { title: 'Форма октави', body: 'Октава — та сама назва ноти, але звук вищий або нижчий. Від 6-ї або 5-ї струни перейди через одну струну до тоншої й додай два лади. Наприклад, G (соль) на 6-й струні, 3-му ладу, повторюється октавою вище на 4-й струні, 5-му ладу. Зсувай обидві точки на один лад разом — форма збережеться.' },
  bString: { title: 'Через струну B (сі)', body: 'Якщо починаєш на 4-й або 3-й струні, октава через одну струну до тоншої лежить на три лади далі. Це через стрій пари G (соль)–B (сі). Зіграй дві E (мі): 4-та струна, 2-й лад → 2-га струна, 5-й лад.' },
  twelfth: { title: 'Орієнтир на 12-му ладу', body: 'На 12-му ладу кожної струни повертається назва відкритої ноти — октавою вище. Спробуй відкриту 6-ту струну й її 12-й лад. Ще один орієнтир: обидві крайні струни налаштовані на E (мі), тому на однакових ладах назви нот збігаються, а висота відрізняється на дві октави.' },
};

const en: typeof uk = {
  fingers: fingerNotationText.en,
  staff: { title: 'The staff', body: 'The staff has five lines and four spaces, counted from the bottom. A note sits on a line or in a space. In treble clef, the bottom line is E and the first space is F. Short ledger lines extend the staff for notes outside it. Tap C in the example to see it on the first ledger line below the staff.' },
  clefs: { title: 'Musical clefs', body: 'A clef tells you which notes occupy the lines and spaces. The treble clef curls around the second line from the bottom, which is G. The bass clef’s two dots surround the fourth line, which is F. A C clef marks middle C on the third line in alto clef and on the fourth line in tenor clef. Guitar music usually uses treble clef.' },
  octaveMarks: { title: 'Octave markings', body: 'A small 8 below the treble clef means the notes sound an octave below their written pitch. The open sixth string sounds E2 and is written E3. Guitar parts follow this convention even when the 8 is omitted. An 8va line above a passage or an 8vb line below it shifts only the marked notes up or down one octave. The markings 15ma and 15mb shift them by two octaves.' },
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

const de: typeof uk = {
  fingers: fingerNotationText.de,
  staff: { title: 'Das Notensystem', body: 'Das Notensystem hat fünf Linien und vier Zwischenräume, die von unten gezählt werden. Eine Note steht auf einer Linie oder in einem Zwischenraum. Im Violinschlüssel steht E auf der untersten Linie und F im ersten Zwischenraum. Hilfslinien erweitern das System. Tippe im Beispiel auf C: Es steht auf der ersten Hilfslinie unter dem System.' },
  clefs: { title: 'Notenschlüssel', body: 'Der Notenschlüssel ordnet den Linien und Zwischenräumen Töne zu. Der Violinschlüssel umschließt die zweite Linie von unten, auf der G liegt. Die Punkte des Bassschlüssels umgeben die vierte Linie, auf der F liegt. Der C-Schlüssel zeigt das mittlere C an: auf der dritten Linie im Altschlüssel und der vierten im Tenorschlüssel. Gitarrennoten stehen gewöhnlich im Violinschlüssel.' },
  octaveMarks: { title: 'Oktavierungszeichen', body: 'Eine kleine 8 unter dem Violinschlüssel bedeutet, dass die Noten eine Oktave tiefer klingen als geschrieben. Die leere 6. Saite klingt als E2 und wird als E3 notiert. Bei Gitarrenstimmen gilt das auch ohne die 8. Eine 8va-Linie über einem Abschnitt oder eine 8vb-Linie darunter verschiebt nur die gekennzeichneten Noten um eine Oktave nach oben oder unten. Mit 15ma oder 15mb sind es zwei Oktaven.' },
  notes: { title: 'Notennamen', body: 'Die App verwendet die internationalen Notennamen C, D, E, F, G, A, B. Das internationale B heißt auf Deutsch H. B♭ entspricht dem deutschen B. Nach B beginnt die Reihe wieder bei C. Die dünnste Saite ist die 1., die dickste die 6. Spiele auf Saite 5 die Töne C → D → E an den Bünden 3, 5 und 7.' },
  frets: { title: 'Tonschritte und Bünde', body: 'Bund 0 bedeutet, dass du die Saite leer spielst. Jeder weitere Bund erhöht den Ton um einen Halbton. Von E nach F und von B nach C ist es ein Bund, zwischen den übrigen benachbarten Stammtönen sind es zwei. Spiele auf Saite 1 die Folge E → F → F♯ → G. Ein Kreuz (♯) erhöht den Ton um einen Halbton, ein Be (♭) erniedrigt ihn. F♯ und G♭ klingen hier gleich.' },
  unison: { title: 'Gleiche Tonhöhe', body: 'Der 5. Bund einer dickeren Saite klingt meist genauso hoch wie die nächstdünnere leere Saite. Vergleiche die beiden D. Eine Ausnahme ist der Wechsel von Saite 3 zu Saite 2. Spiele den 4. Bund auf Saite 3 und dann die leere Saite 2. Beide ergeben B in derselben Tonhöhe.' },
  octaves: { title: 'Oktavgriff', body: 'Bei einer Oktave bleibt der Notenname gleich. Beginne auf Saite 6 oder 5, gehe zwei Saiten in Richtung der dünneren Saiten und zwei Bünde weiter. Spiele G auf Saite 6 am 3. Bund und dann auf Saite 4 am 5. Bund. Das zweite G liegt eine Oktave höher. Verschiebst du beide Positionen um denselben Abstand, bleibt die Oktave erhalten.' },
  bString: { title: 'Über die B-Saite', body: 'Beginnst du auf Saite 4 oder 3, liegt die Oktave zwei Saiten in Richtung der dünneren Saiten und drei Bünde weiter. Der zusätzliche Bund ergibt sich aus der Stimmung der G- und B-Saite. Probiere die beiden E aus: Saite 4 am 2. Bund und Saite 2 am 5. Bund.' },
  twelfth: { title: 'Der 12. Bund', body: 'Am 12. Bund jeder Saite erklingt der Ton der leeren Saite eine Oktave höher. Vergleiche die leere 6. Saite mit ihrem 12. Bund. Auch die beiden äußeren Saiten helfen bei der Orientierung: Beide sind auf E gestimmt. Am gleichen Bund haben ihre Töne denselben Namen und liegen zwei Oktaven auseinander.' },
  intervals: { title: 'Intervalle', body: 'Ein Intervall ist der Abstand zwischen zwei Tönen. Auf einer Saite entspricht ein Bund einem Halbton, zwei Bünde ergeben einen Ganzton. Spiele C und dann E♭. Diese drei Halbtöne bilden eine kleine Terz. Spiele nun C und E: Vier Halbtöne ergeben eine große Terz. Von C bis G sind es sieben Halbtöne, eine reine Quinte. Beginne jeden Vergleich bei C und höre auf den Unterschied.' },
  major: { title: 'Dur', body: 'Der Grundton ist der Ton, auf dem eine Melodie zur Ruhe kommen kann. Eine Durtonleiter steigt in diesen Schritten: Ganzton, Ganzton, Halbton, Ganzton, Ganzton, Ganzton, Halbton. Spiele C-Dur: C → D → E → F → G → A → B → C. Die Halbtonschritte liegen zwischen E und F sowie zwischen B und C. Spiele danach nur C → E → G, um den Durdreiklang zu hören.' },
  minor: { title: 'Natürliches Moll', body: 'Die natürliche Molltonleiter steigt in diesen Schritten: Ganzton, Halbton, Ganzton, Ganzton, Halbton, Ganzton, Ganzton. Spiele c-Moll: C → D → E♭ → F → G → A♭ → B♭ → C. Im Vergleich zu C-Dur liegen die dritte, sechste und siebte Stufe einen Halbton tiefer. Vergleiche den Molldreiklang C → E♭ → G mit dem Durdreiklang C → E → G aus dem Thema „Dur“. Wie verändert der mittlere Ton den Klang?' },
};

const fr: typeof uk = {
  fingers: fingerNotationText.fr,
  staff: { title: 'La portée', body: 'La portée a cinq lignes et quatre interlignes, comptés à partir du bas. Une note se place sur une ligne ou dans un interligne. En clé de sol, la ligne du bas correspond à mi (E) et le premier interligne à fa (F). Des lignes supplémentaires prolongent la portée. Touche le do (C) de l’exemple pour le voir sur la première ligne supplémentaire en dessous.' },
  clefs: { title: 'Les clés musicales', body: 'La clé attribue des notes aux lignes et aux interlignes. La clé de sol s’enroule autour de la deuxième ligne en partant du bas, celle de sol (G). Les points de la clé de fa entourent la quatrième ligne, celle de fa (F). La clé d’ut indique le do central sur la troisième ligne en clé d’alto et sur la quatrième en clé de ténor. Les partitions de guitare utilisent généralement la clé de sol.' },
  octaveMarks: { title: 'Les indications d’octave', body: 'Un petit 8 sous la clé de sol indique que les notes sonnent une octave plus bas qu’elles ne sont écrites. La sixième corde à vide sonne E2 et s’écrit E3. Cette convention s’applique aussi quand le 8 est omis dans une partition de guitare. Une ligne 8va au-dessus d’un passage ou 8vb en dessous déplace seulement les notes indiquées d’une octave vers le haut ou le bas. Avec 15ma ou 15mb, le déplacement est de deux octaves.' },
  notes: { title: 'Le nom des notes', body: 'Sur le manche, les lettres C, D, E, F, G, A et B correspondent à do, ré, mi, fa, sol, la et si. Après si, on retrouve do. Les cordes se comptent de la plus fine (1) à la plus épaisse (6). Sur la corde 5, joue do → ré → mi aux cases 3, 5 et 7.' },
  frets: { title: 'Tons et demi-tons', body: 'La case 0 indique une corde à vide. Chaque case fait monter la note d’un demi-ton. De mi à fa et de si à do, il suffit d’une case. Entre les autres notes naturelles voisines, il en faut deux. Sur la corde 1, joue mi → fa → fa♯ → sol. Un dièse (♯) monte la note d’un demi-ton et un bémol (♭) la baisse d’autant. Fa♯ et sol♭ correspondent ici à la même case.' },
  unison: { title: 'À l’unisson', body: 'À la case 5, une corde donne généralement la même note que la corde voisine plus fine jouée à vide. Compare les deux ré (D). Pour passer de la corde 3 à la corde 2, joue plutôt la case 4 de la corde 3, puis la corde 2 à vide. Tu entends deux si (B) de même hauteur.' },
  octaves: { title: 'Repérer une octave', body: 'À l’octave, deux notes portent le même nom, mais l’une est plus aiguë. Pars de la corde 6 ou 5, saute une corde vers les cordes plus fines et avance de deux cases. Joue sol sur la corde 6, case 3, puis sol sur la corde 4, case 5. Décale les deux positions d’une case dans le même sens : tu retrouves la même forme.' },
  bString: { title: 'Le passage par la corde de si', body: 'En partant de la corde 4 ou 3, saute une corde vers les cordes plus fines et avance de trois cases pour trouver l’octave. Cette case supplémentaire vient de l’accordage des cordes de sol et de si. Compare les deux mi (E) : corde 4, case 2, puis corde 2, case 5.' },
  twelfth: { title: 'La douzième case', body: 'À la case 12, tu retrouves la note de la corde à vide, une octave plus haut. Compare la corde 6 à vide avec sa case 12. Autre repère : les deux cordes extérieures sont accordées en mi. À la même case, leurs notes portent donc le même nom, à deux octaves d’écart.' },
  intervals: { title: 'Les intervalles', body: 'Un intervalle est la distance entre deux notes. Sur une corde, une case correspond à un demi-ton et deux cases à un ton. Joue do puis mi♭ : ces trois demi-tons forment une tierce mineure. Repars de do et joue mi : quatre demi-tons donnent une tierce majeure. De do à sol, il y a sept demi-tons, une quinte juste. Reviens à do entre chaque paire pour entendre la différence.' },
  major: { title: 'La gamme majeure', body: 'La tonique est la note qui donne une impression de repos. Pour monter la gamme majeure à partir de cette note, suis ces pas : ton, ton, demi-ton, ton, ton, ton, demi-ton. Joue do majeur : do → ré → mi → fa → sol → la → si → do. Les demi-tons se trouvent entre mi et fa, puis entre si et do. Joue ensuite do → mi → sol pour entendre l’accord de do majeur.' },
  minor: { title: 'La gamme mineure naturelle', body: 'La gamme mineure naturelle monte par ces pas : ton, demi-ton, ton, ton, demi-ton, ton, ton. Joue do mineur : do → ré → mi♭ → fa → sol → la♭ → si♭ → do. Par rapport à do majeur, les degrés 3, 6 et 7 sont abaissés d’un demi-ton. Joue l’accord mineur do → mi♭ → sol, puis l’accord majeur do → mi → sol dans le thème précédent. Écoute comment la note du milieu change la sonorité.' },
};

const es: typeof uk = {
  fingers: fingerNotationText.es,
  staff: { title: 'El pentagrama', body: 'El pentagrama tiene cinco líneas y cuatro espacios, que se cuentan desde abajo. Una nota puede estar sobre una línea o en un espacio. En clave de sol, la línea inferior corresponde a mi (E) y el primer espacio a fa (F). Las líneas adicionales permiten escribir notas fuera del pentagrama. Toca el do (C) del ejemplo para verlo sobre la primera línea adicional inferior.' },
  clefs: { title: 'Las claves musicales', body: 'La clave asigna notas a las líneas y los espacios. La clave de sol rodea la segunda línea desde abajo, que corresponde a sol (G). Los puntos de la clave de fa rodean la cuarta línea, que corresponde a fa (F). La clave de do sitúa el do central en la tercera línea en clave de alto y en la cuarta en clave de tenor. La guitarra se escribe normalmente en clave de sol.' },
  octaveMarks: { title: 'Signos de octava', body: 'Un 8 pequeño debajo de la clave de sol indica que las notas suenan una octava por debajo de lo escrito. La sexta cuerda al aire suena E2 y se escribe E3. Esta convención también se aplica si el 8 se omite en una partitura de guitarra. Una línea 8va encima de un pasaje u 8vb debajo desplaza solo las notas indicadas una octava hacia arriba o abajo. 15ma y 15mb indican dos octavas.' },
  notes: { title: 'Nombres de las notas', body: 'Las letras C, D, E, F, G, A y B del diapasón corresponden a do, re, mi, fa, sol, la y si. Después de si viene do otra vez. Las cuerdas se numeran desde la más fina (1) hasta la más gruesa (6). En la cuerda 5, toca do → re → mi en los trastes 3, 5 y 7.' },
  frets: { title: 'Tonos y semitonos', body: 'El traste 0 indica que la cuerda se toca al aire. Cada traste sube la nota un semitono. De mi a fa y de si a do hay un traste. Entre las demás notas naturales consecutivas hay dos. Toca mi → fa → fa♯ → sol en la primera cuerda. Un sostenido (♯) sube la nota un semitono y un bemol (♭) la baja un semitono. Fa♯ y sol♭ suenan igual en la guitarra.' },
  unison: { title: 'Notas al unísono', body: 'El quinto traste de una cuerda suele dar la misma nota que la siguiente cuerda más fina al aire. Compara los dos re (D). Al pasar de la cuerda 3 a la 2, la regla cambia: toca el cuarto traste de la cuerda 3 y luego la cuerda 2 al aire. Ambos son si (B) a la misma altura.' },
  octaves: { title: 'Cómo encontrar la octava', body: 'Dos notas a distancia de octava tienen el mismo nombre, pero una suena más aguda. Desde la cuerda 6 o la 5, salta una cuerda hacia el lado de las más finas y avanza dos trastes. Toca sol en la cuerda 6, traste 3, y después en la cuerda 4, traste 5. El segundo sol está una octava por encima. Desplaza ambas posiciones un traste en la misma dirección: la forma se mantiene.' },
  bString: { title: 'Al cruzar la cuerda de si', body: 'Si partes de la cuerda 4 o la 3, salta una cuerda hacia las más finas y avanza tres trastes para encontrar la octava. El traste adicional se debe a la afinación entre las cuerdas de sol y si. Prueba con mi (E): cuerda 4, traste 2, y cuerda 2, traste 5.' },
  twelfth: { title: 'El traste 12', body: 'En el traste 12 de cada cuerda vuelve a sonar la nota de la cuerda al aire, una octava más aguda. Compara la cuerda 6 al aire con su traste 12. Otra referencia: las dos cuerdas de los extremos están afinadas en mi. En el mismo traste dan notas con el mismo nombre, separadas por dos octavas.' },
  intervals: { title: 'Intervalos', body: 'Un intervalo es la distancia entre dos notas. En una misma cuerda, un traste equivale a un semitono y dos trastes forman un tono. Toca do y después mi♭: tres semitonos forman una tercera menor. Vuelve a do y toca mi: cuatro semitonos forman una tercera mayor. De do a sol hay siete semitonos, una quinta justa. Empieza cada par en do para oír la diferencia.' },
  major: { title: 'La escala mayor', body: 'La tónica es la nota que da sensación de reposo. Desde ella, la escala mayor asciende así: tono, tono, semitono, tono, tono, tono, semitono. Toca do mayor: do → re → mi → fa → sol → la → si → do. Fíjate en los semitonos entre mi y fa y entre si y do. Luego toca solo do → mi → sol para oír el acorde de do mayor.' },
  minor: { title: 'La escala menor natural', body: 'La escala menor natural asciende así: tono, semitono, tono, tono, semitono, tono, tono. Toca do menor: do → re → mi♭ → fa → sol → la♭ → si♭ → do. En comparación con do mayor, los grados tercero, sexto y séptimo bajan un semitono. Compara el acorde menor do → mi♭ → sol con el acorde mayor do → mi → sol del tema anterior. Escucha cómo cambia el sonido al mover solo la nota central.' },
};

export const theoryLessons = { uk, en, de, fr, es };

export function theoryLesson(language: Language, topic: TheoryTopic): Lesson {
  return isExpandedTheoryTopic(topic) ? expandedLesson(language, topic) : theoryLessons[language][topic];
}

function theorySearchTokens(value: string) {
  return value.toLowerCase().replace(/([a-g])([♯♭])/gu, (_, note, accidental) => note + (accidental === '♯' ? '#' : 'b'))
    .normalize('NFKD').replace(/\p{Mark}/gu, '').match(/[\p{Letter}\p{Number}#]+/gu) ?? [];
}

export function searchTheoryGroups(language: Language, query: string, libraryLabel: string) {
  const terms = theorySearchTokens(query);
  function matches(value: string) {
    const words = theorySearchTokens(value);
    return terms.length > 0 && terms.every(term => words.some(word => term.length === 1 ? word === term : word.startsWith(term)));
  }

  const groups = theoryGroups.map((group, index) => group.filter(topic => {
    if (!query.trim()) return true;
    const { title, body } = theoryLesson(language, topic);
    const labels = expandedLabels[language];
    const parts = topic === 'guitarParts' ? labels.parts.join(' ') : '';
    return matches(`${title} ${body} ${parts} ${labels.groups[index]}`);
  }));
  return { groups, matchesCapo: matches(capoText[language].title), matchesLibrary: matches(libraryLabel),
    matchesMap: matches(translations[language].map) };
}
