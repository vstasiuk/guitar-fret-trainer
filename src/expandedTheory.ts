import { capoText } from './capoTranslations.ts';
import { pentatonicText } from './pentatonicTranslations.ts';
import { fifthsText } from './fifthsTranslations.ts';
import { seventhText } from './seventhTranslations.ts';
import { positionAt } from './music.ts';
import type { Language } from './music.ts';

export const expandedTopics = ['guitarParts', 'standardTuning', 'stringsOnStaff', 'capo', 'durations', 'meters',
  'tablature', 'staffAndTab', 'triads', 'sevenths', 'fifths', 'progression', 'pentatonic'] as const;
export type ExpandedTopic = typeof expandedTopics[number];

export const openStrings = ([6, 5, 4, 3, 2, 1] as const).map(string => positionAt(string, 0));
export const staffFretPositions = openStrings.flatMap(({ string }) =>
  [0, 1, 2, 3].map(fret => positionAt(string, fret)));

export const tabPhrase = [
  { position: positionAt(2, 1), beats: 1 },
  { position: positionAt(2, 3), beats: 1 },
  { position: positionAt(1, 0), beats: 1 },
  { position: positionAt(2, 1), beats: 1 },
];

export const triadChords = ['C', 'Cm'] as const;
export const firstProgression = ['C', 'F', 'G', 'C'] as const;

type Lesson = { title: string; body: string; question: string; choices: [string, string, string] };
type LessonRow = [title: string, body: string, question: string, correct: string, distractor1: string, distractor2: string];
const lesson = ([title, body, question, correct, distractor1, distractor2]: LessonRow): Lesson =>
  ({ title, body, question, choices: [correct, distractor1, distractor2] });

const uk: Record<ExpandedTopic, LessonRow> = {
  capo: [capoText.uk.title, capoText.uk.lesson, 'Як звучить форма G з каподастром на 2-му ладу?', 'A', 'F', 'G'],
  guitarParts: ['Будова гітари', 'Струни натягнуті між підставкою на корпусі та кілками на головці грифа. Верхній поріжок розділяє струни біля головки, а лади на грифі допомагають змінювати висоту звуку. У класичної гітари зазвичай нейлонові струни, в акустичної зі сталевими струнами — сталеві. На типовій електрогітарі коливання струн зчитують звукознімачі.', 'Чим змінюють натяг струни під час налаштування?', 'Кілком', 'Розеткою', 'Ладом'],
  standardTuning: ['Відкриті струни й стандартний стрій', 'Відкрита струна звучить без притискання до грифа. Від найтовстішої до найтоншої стандартний стрій — E–A–D–G–B–E. У деяких посібниках сі позначають літерою H. Прослухай кожну струну й порівняй з власною гітарою в тюнері.', 'Яка нота звучить на відкритій другій струні?', 'B (сі)', 'G (соль)', 'E (мі)'],
  stringsOnStaff: ['Від струни до ноти на стані', 'Торкнися відкритої струни або одного з перших трьох ладів і поглянь, де з’явиться нота. Гітарний запис розташовує ноти на октаву вище від звучання. Наприклад, відкрита шоста струна звучить як E2, а пишеться як E3.', 'На скільки записана гітарна нота вища за звучання?', 'На октаву', 'На півтон', 'На квінту'],
  durations: ['Тривалості нот і паузи', 'Тривалість показує, скільки звучить нота або скільки триває тиша. У розмірі 4/4 чверть дорівнює одній долі. Ціла нота триває весь такт, а дві восьмі тривають стільки ж, як одна чверть.', 'Скільки восьмих тривають стільки ж, як одна чверть?', 'Дві', 'Три', 'Чотири'],
  meters: ['Такти 3/4 та 4/4', 'Верхня цифра показує кількість долей у такті, нижня 4 означає чверть. У 3/4 рахуй «раз, два, три», у 4/4 — «раз, два, три, чотири». Прослухай приклади й простукай першу долю кожного такту.', 'Скільки чвертних долей у такті 3/4?', 'Три', 'Чотири', 'Дві'],
  tablature: ['Як читати гітарну табулатуру', 'Шість ліній TAB відповідають шести струнам. Верхня — найтонша, нижня — найтовстіша. Цифра показує лад, а 0 означає відкриту струну. Читай зліва направо й зіграй чотири позиції.', 'Що означає 0 на верхній лінії табулатури?', 'Відкрита перша струна', 'Перший лад шостої струни', 'Пауза'],
  staffAndTab: ['Та сама фраза в TAB і на нотному стані', 'Нотний стан показує висоту й тривалість. TAB указує струну й лад. Прослухай фразу й простеж за обома записами. Потім зіграй її по одній ноті на удар.', 'Де в цьому прикладі безпосередньо вказаний номер ладу?', 'У TAB', 'У розмірі 4/4', 'У скрипковому ключі'],
  triads: ['Мажорні й мінорні тризвуки', 'Мажорний і мінорний тризвуки мають основну ноту, терцію та чисту квінту. Порівняй C–E–G і C–E♭–G. У мінорному тризвуку терція на півтону нижча. Прослухай обидва акорди й знайди на схемі, де звучить терція.', 'Яка нота перетворює C–E–G на до мінор?', 'E♭ (мі-бемоль) замість E', 'G♭ (соль-бемоль) замість G', 'D (ре) замість C'],
  sevenths: [seventhText.uk.title, seventhText.uk.intro, seventhText.uk.question, ...seventhText.uk.choices],
  fifths: [fifthsText.uk.title, fifthsText.uk.intro, fifthsText.uk.question, ...fifthsText.uk.choices],
  pentatonic: [pentatonicText.uk.title, pentatonicText.uk.intro, pentatonicText.uk.question, ...pentatonicText.uk.choices],
  progression: ['Перша акордова прогресія', 'У до мажорі I — це C, IV — F, V — G. Прослухай послідовність C → F → G → C і зверни увагу, як останній C завершує фразу. Зіграй кожен акорд на початку такту й дай йому звучати чотири долі. Для F спробуй показану форму на чотирьох струнах.', 'Який акорд повертає послідовність до тоніки?', 'C', 'F', 'G'],
};

const en: typeof uk = {
  capo: [capoText.en.title, capoText.en.lesson, 'What does a G shape sound like with a capo on fret 2?', 'A', 'F', 'G'],
  guitarParts: ['Parts of a guitar', 'The strings run from the bridge on the body to the tuning pegs on the headstock. The nut spaces the strings near the headstock. Frets on the neck let you change pitch. Classical guitars usually use nylon strings, steel-string acoustics use steel strings, and typical electric guitars use pickups to sense string vibrations.', 'Which part changes string tension when you tune?', 'Tuning peg', 'Rosette', 'Fret'],
  standardTuning: ['Open strings and standard tuning', 'An open string sounds without being pressed against the fretboard. From thickest to thinnest, standard tuning is E–A–D–G–B–E. Some books use H for B. Listen to the strings and compare them with your guitar using the tuner.', 'Which note sounds on the open second string?', 'B', 'G', 'E'],
  stringsOnStaff: ['From string to staff', 'Tap an open string or one of the first three frets to see its written note. Guitar music is written one octave above the sounding pitch. The open sixth string sounds E2 and is written E3.', 'How much higher is a written guitar note than it sounds?', 'One octave', 'One semitone', 'One fifth'],
  durations: ['Note and rest durations', 'Duration tells you how long to play a note or stay silent. In 4/4, a quarter note lasts one beat. A whole note fills the bar, and two eighth notes last as long as one quarter note.', 'How many eighth notes last as long as one quarter note?', 'Two', 'Three', 'Four'],
  meters: ['Bars in 3/4 and 4/4', 'The top number tells you how many beats a bar has. The bottom 4 stands for a quarter note. Count “one, two, three” in 3/4 and “one, two, three, four” in 4/4. Listen and tap the first beat of every bar.', 'How many quarter-note beats are in a bar of 3/4?', 'Three', 'Four', 'Two'],
  tablature: ['Read guitar tablature', 'The six TAB lines represent the six strings. The top line is the thinnest string, and the bottom line is the thickest. A number tells you which fret to play. A 0 means an open string. Play the four positions from left to right.', 'What does 0 on the top TAB line mean?', 'Play the open first string', 'Play fret one on string six', 'Rest'],
  staffAndTab: ['One phrase on the staff and in TAB', 'The staff shows pitch and duration. TAB shows string and fret. Listen to the phrase while following both forms of notation, then try playing one note per beat.', 'Where is the fret number shown directly in this example?', 'In TAB', 'In the 4/4 time signature', 'In the treble clef'],
  triads: ['Major and minor triads', 'Major and minor triads contain a root, a third and a perfect fifth. Compare C–E–G with C–E♭–G. The third of the minor triad is one semitone lower. Listen to both chords and find the third in the diagram.', 'Which note turns C–E–G into C minor?', 'E♭ instead of E', 'G♭ instead of G', 'D instead of C'],
  sevenths: [seventhText.en.title, seventhText.en.intro, seventhText.en.question, ...seventhText.en.choices],
  fifths: [fifthsText.en.title, fifthsText.en.intro, fifthsText.en.question, ...fifthsText.en.choices],
  pentatonic: [pentatonicText.en.title, pentatonicText.en.intro, pentatonicText.en.question, ...pentatonicText.en.choices],
  progression: ['Your first chord progression', 'In C major, I is C, IV is F and V is G. Listen to C → F → G → C and hear how the final C closes the phrase. Play each chord at the start of a bar and let it ring for four beats. Try the four-string shape shown for F.', 'Which chord brings the progression back to the tonic?', 'C', 'F', 'G'],
};

const de: typeof uk = {
  capo: [capoText.de.title, capoText.de.lesson, 'Welcher Akkord klingt beim G-Griff mit Kapodaster am 2. Bund?', 'A', 'F', 'G'],
  guitarParts: ['Teile der Gitarre', 'Die Saiten laufen vom Steg am Korpus zu den Stimmmechaniken an der Kopfplatte. Der Sattel hält die Saiten auf Abstand. Die Bünde ändern die Tonhöhe. Klassische Gitarren haben meist Nylonsaiten, Westerngitarren Stahlsaiten. Bei E-Gitarren erfassen Tonabnehmer die Saitenschwingungen.', 'Womit stellst du die Saitenspannung beim Stimmen ein?', 'Stimmmechanik', 'Rosette', 'Bund'],
  standardTuning: ['Leersaiten und Standardstimmung', 'Eine Leersaite klingt, ohne dass du sie am Griffbrett drückst. Von dick nach dünn lautet die Standardstimmung E–A–D–G–B–E. Das internationale B heißt in deutschen Noten oft H. Höre die Saiten an und vergleiche sie mit deiner Gitarre im Stimmgerät.', 'Wie heißt die leere zweite Saite international?', 'B (deutsch H)', 'G', 'E'],
  stringsOnStaff: ['Von der Saite zur Notenzeile', 'Tippe eine Leersaite oder einen der ersten drei Bünde an. Gitarrennoten stehen eine Oktave höher, als sie klingen. Die leere sechste Saite klingt als E2 und steht als E3 in den Noten.', 'Wie weit liegt der geschriebene Ton über dem klingenden?', 'Eine Oktave', 'Ein Halbton', 'Eine Quinte'],
  durations: ['Notenwerte und Pausen', 'Der Notenwert gibt an, wie lange ein Ton oder eine Pause dauert. Im 4/4-Takt dauert eine Viertelnote einen Schlag. Eine ganze Note füllt den Takt und zwei Achtel dauern so lang wie ein Viertel.', 'Wie viele Achtel dauern so lang wie ein Viertel?', 'Zwei', 'Drei', 'Vier'],
  meters: ['Takte in 3/4 und 4/4', 'Die obere Zahl gibt die Schläge pro Takt an. Die untere 4 steht für Viertelnoten. Zähle im 3/4-Takt bis drei und im 4/4-Takt bis vier. Klopfe beim Zuhören auf die Eins.', 'Wie viele Viertelschläge hat ein 3/4-Takt?', 'Drei', 'Vier', 'Zwei'],
  tablature: ['Gitarrentabulatur lesen', 'Die sechs TAB-Linien entsprechen den sechs Saiten. Oben steht die dünnste Saite, unten die dickste. Die Zahl gibt den Bund an, 0 steht für die Leersaite. Spiele die vier Positionen von links nach rechts.', 'Was bedeutet eine 0 auf der obersten TAB-Linie?', 'Leere erste Saite', 'Erster Bund auf Saite sechs', 'Pause'],
  staffAndTab: ['Eine Phrase in Noten und TAB', 'Die Notenzeile zeigt Tonhöhe und Dauer. TAB zeigt Saite und Bund. Höre die Phrase und folge beiden Schreibweisen. Spiele danach eine Note pro Schlag.', 'Wo steht in diesem Beispiel die Bundnummer direkt?', 'In der TAB', 'In der Taktangabe 4/4', 'Im Violinschlüssel'],
  triads: ['Dur- und Molldreiklänge', 'Dur- und Molldreiklänge bestehen aus Grundton, Terz und reiner Quinte. Vergleiche C–E–G mit C–E♭–G. Die Mollterz liegt einen Halbton tiefer. Höre beide Akkorde und finde die Terz im Diagramm.', 'Welche Note macht aus C–E–G einen c-Moll-Dreiklang?', 'E♭ statt E', 'G♭ statt G', 'D statt C'],
  sevenths: [seventhText.de.title, seventhText.de.intro, seventhText.de.question, ...seventhText.de.choices],
  fifths: [fifthsText.de.title, fifthsText.de.intro, fifthsText.de.question, ...fifthsText.de.choices],
  pentatonic: [pentatonicText.de.title, pentatonicText.de.intro, pentatonicText.de.question, ...pentatonicText.de.choices],
  progression: ['Deine erste Akkordfolge', 'In C-Dur ist I der C-Akkord, IV ist F und V ist G. Höre C → F → G → C und achte darauf, wie das letzte C die Phrase abschließt. Spiele jeden Akkord am Taktanfang und lass ihn vier Schläge klingen. Probiere die gezeigte F-Form auf vier Saiten.', 'Welcher Akkord führt zur Tonika zurück?', 'C', 'F', 'G'],
};

const fr: typeof uk = {
  capo: [capoText.fr.title, capoText.fr.lesson, 'Quel accord sonne avec une forme de sol et un capodastre à la 2e case ?', 'La (A)', 'Fa (F)', 'Sol (G)'],
  guitarParts: ['Les parties de la guitare', 'Les cordes relient le chevalet sur la caisse aux mécaniques sur la tête. Le sillet espace les cordes et les frettes changent la hauteur des notes. Les guitares classiques ont généralement des cordes en nylon, les acoustiques folk des cordes en acier. Les micros d’une électrique captent les vibrations.', 'Quelle pièce sert à régler la tension d’une corde ?', 'La mécanique', 'La rosace', 'La frette'],
  standardTuning: ['Cordes à vide et accordage standard', 'Une corde à vide sonne sans appuyer sur le manche. De la plus grosse à la plus fine, les notes sont E–A–D–G–B–E. Certaines méthodes écrivent H pour si. Écoute les cordes, puis compare avec ta guitare à l’aide de l’accordeur.', 'Quelle note donne la deuxième corde à vide ?', 'Si (B)', 'Sol (G)', 'Mi (E)'],
  stringsOnStaff: ['De la corde à la portée', 'Touche une corde à vide ou l’une des trois premières cases. Les notes de guitare s’écrivent une octave au-dessus du son réel. La sixième corde à vide sonne E2 et s’écrit E3.', 'De combien la note écrite dépasse-t-elle la note jouée ?', 'Une octave', 'Un demi-ton', 'Une quinte'],
  durations: ['Durées des notes et des silences', 'La durée indique combien de temps jouer une note ou garder le silence. En 4/4, la noire vaut un temps. Une ronde remplit la mesure et deux croches durent autant qu’une noire.', 'Combien de croches durent autant qu’une noire ?', 'Deux', 'Trois', 'Quatre'],
  meters: ['Mesures à 3/4 et à 4/4', 'Le chiffre du haut donne le nombre de temps par mesure. Le 4 du bas désigne la noire. Compte jusqu’à trois en 3/4 et jusqu’à quatre en 4/4. Écoute et tape le premier temps.', 'Combien de temps de noire compte une mesure à 3/4 ?', 'Trois', 'Quatre', 'Deux'],
  tablature: ['Lire une tablature de guitare', 'Les six lignes du TAB représentent les six cordes. La plus fine est en haut, la plus grosse en bas. Le chiffre indique la case. Un 0 signifie corde à vide. Joue les quatre positions de gauche à droite.', 'Que signifie un 0 sur la première ligne en haut ?', 'Première corde à vide', 'Première case sur la sixième corde', 'Un silence'],
  staffAndTab: ['La même phrase en partition et en TAB', 'La portée donne la hauteur et la durée. Le TAB indique la corde et la case. Écoute la phrase en suivant les deux écritures, puis joue une note par temps.', 'Où le numéro de case est-il indiqué directement ?', 'Dans le TAB', 'Dans la mesure 4/4', 'Dans la clé de sol'],
  triads: ['Accords parfaits majeurs et mineurs', 'Ces accords contiennent une fondamentale, une tierce et une quinte juste. Compare do–mi–sol à do–mi♭–sol. La tierce mineure est un demi-ton plus bas. Écoute les deux accords et trouve la tierce sur le diagramme.', 'Quelle note transforme do–mi–sol en do mineur ?', 'Mi♭ à la place de mi', 'Sol♭ à la place de sol', 'Ré à la place de do'],
  sevenths: [seventhText.fr.title, seventhText.fr.intro, seventhText.fr.question, ...seventhText.fr.choices],
  fifths: [fifthsText.fr.title, fifthsText.fr.intro, fifthsText.fr.question, ...fifthsText.fr.choices],
  pentatonic: [pentatonicText.fr.title, pentatonicText.fr.intro, pentatonicText.fr.question, ...pentatonicText.fr.choices],
  progression: ['Ta première suite d’accords', 'En do majeur, I est C, IV est F et V est G. Écoute C → F → G → C et la fin de la phrase sur C. Joue chaque accord au début d’une mesure et laisse-le sonner quatre temps. Essaie la forme de F à quatre cordes du diagramme.', 'Quel accord ramène la progression à la tonique ?', 'C', 'F', 'G'],
};

const es: typeof uk = {
  capo: [capoText.es.title, capoText.es.lesson, '¿Qué acorde suena con la forma de sol y la cejilla en el segundo traste?', 'La (A)', 'Fa (F)', 'Sol (G)'],
  guitarParts: ['Partes de la guitarra', 'Las cuerdas van del puente del cuerpo a las clavijas de la pala. La cejuela separa las cuerdas y los trastes cambian la altura. La guitarra clásica suele usar nailon, la acústica de cuerdas de acero usa acero y las pastillas de la eléctrica captan las vibraciones.', '¿Con qué pieza cambias la tensión de una cuerda al afinar?', 'Clavija', 'Roseta', 'Traste'],
  standardTuning: ['Cuerdas al aire y afinación estándar', 'Una cuerda al aire suena sin pulsarla contra el diapasón. De gruesa a fina, la afinación es E–A–D–G–B–E. En algunos libros, si se escribe H. Escucha las cuerdas y compáralas con tu guitarra con el afinador.', '¿Qué nota suena en la segunda cuerda al aire?', 'Si (B)', 'Sol (G)', 'Mi (E)'],
  stringsOnStaff: ['De la cuerda al pentagrama', 'Toca una cuerda al aire o uno de los tres primeros trastes. La guitarra se escribe una octava por encima de lo que suena. La sexta cuerda al aire suena E2 y se escribe E3.', '¿Cuánto más aguda es la nota escrita que la que suena?', 'Una octava', 'Un semitono', 'Una quinta'],
  durations: ['Duración de notas y silencios', 'La duración indica cuánto mantener una nota o un silencio. En 4/4, una negra dura un pulso. Una redonda llena el compás y dos corcheas duran lo mismo que una negra.', '¿Cuántas corcheas duran lo mismo que una negra?', 'Dos', 'Tres', 'Cuatro'],
  meters: ['Compases de 3/4 y 4/4', 'El número superior indica los pulsos por compás. El 4 inferior representa la negra. Cuenta hasta tres en 3/4 y hasta cuatro en 4/4. Escucha y marca el primer pulso de cada compás.', '¿Cuántos pulsos de negra tiene un compás de 3/4?', 'Tres', 'Cuatro', 'Dos'],
  tablature: ['Leer tablatura de guitarra', 'Las seis líneas del TAB representan las seis cuerdas. La de arriba es la más fina y la de abajo es la más gruesa. El número indica el traste. El 0 es una cuerda al aire. Toca las cuatro posiciones de izquierda a derecha.', '¿Qué indica un 0 en la línea superior del TAB?', 'Primera cuerda al aire', 'Primer traste de la sexta cuerda', 'Silencio'],
  staffAndTab: ['Una frase en pentagrama y TAB', 'El pentagrama muestra la altura y la duración. El TAB indica la cuerda y el traste. Escucha la frase siguiendo ambas escrituras y después toca una nota por pulso.', '¿Dónde se indica directamente el traste en este ejemplo?', 'En el TAB', 'En el compás 4/4', 'En la clave de sol'],
  triads: ['Tríadas mayores y menores', 'Las tríadas mayores y menores tienen fundamental, tercera y quinta justa. Compara do–mi–sol con do–mi♭–sol. La tercera menor está un semitono más abajo. Escucha ambos acordes y busca la tercera en el diagrama.', '¿Qué nota convierte do–mi–sol en do menor?', 'Mi♭ en vez de mi', 'Sol♭ en vez de sol', 'Re en vez de do'],
  sevenths: [seventhText.es.title, seventhText.es.intro, seventhText.es.question, ...seventhText.es.choices],
  fifths: [fifthsText.es.title, fifthsText.es.intro, fifthsText.es.question, ...fifthsText.es.choices],
  pentatonic: [pentatonicText.es.title, pentatonicText.es.intro, pentatonicText.es.question, ...pentatonicText.es.choices],
  progression: ['Tu primera progresión de acordes', 'En do mayor, I es C, IV es F y V es G. Escucha C → F → G → C y cómo el último C cierra la frase. Toca cada acorde al inicio de un compás y déjalo sonar cuatro pulsos. Prueba la forma de F en cuatro cuerdas del diagrama.', '¿Qué acorde devuelve la progresión a la tónica?', 'C', 'F', 'G'],
};

const lessons = { uk, en, de, fr, es };
export const expandedLesson = (language: Language, topic: ExpandedTopic) => lesson(lessons[language][topic]);

export const expandedLabels = {
  uk: { groups: ['Знайомство з гітарою', 'Гриф і аплікатура', 'Нотний запис і TAB', 'Ритм', 'Інтервали, гами й акорди'],
    parts: ['Корпус', 'Розетка', 'Підставка', 'Гриф і лади', 'Верхній поріжок', 'Головка грифа й кілки'],
    mnemonic: 'Жартівлива асоціація', memory: 'Барабан нагадує корпус гітари. Довга шия птаха-грифа нагадує гриф, а його голова — головку грифа.',
    listen: 'Прослухати приклад', correct: 'Правильно', retry: 'Спробуй ще раз', tap: 'Простукай фразу', count: ['1', '2', 'і', '3', '4'], rest: 'Чвертна пауза', choosePart: 'Торкнися цифри або назви деталі' },
  en: { groups: ['Meet the guitar', 'Fretboard and fingering', 'Notation and TAB', 'Rhythm', 'Intervals, scales and chords'],
    parts: ['Body', 'Rosette', 'Bridge', 'Neck and frets', 'Nut', 'Headstock and pegs'],
    mnemonic: 'A playful memory aid', memory: 'The drum stands for the body, the vulture’s long neck for the guitar neck, and its head for the headstock.',
    listen: 'Listen to the example', correct: 'Correct', retry: 'Try again', tap: 'Tap the phrase', count: ['1', '2', '&', '3', '4'], rest: 'Quarter rest', choosePart: 'Tap a number or a part name' },
  de: { groups: ['Die Gitarre kennenlernen', 'Griffbrett und Fingersatz', 'Noten und TAB', 'Rhythmus', 'Intervalle, Tonleitern und Akkorde'],
    parts: ['Korpus', 'Rosette', 'Steg', 'Hals und Bünde', 'Sattel', 'Kopfplatte und Mechaniken'],
    mnemonic: 'Eine spielerische Eselsbrücke', memory: 'Die Trommel steht für den Korpus, der lange Hals des Geiers für den Gitarrenhals und sein Kopf für die Kopfplatte.',
    listen: 'Beispiel anhören', correct: 'Richtig', retry: 'Versuche es noch einmal', tap: 'Klopfe die Phrase', count: ['1', '2', 'und', '3', '4'], rest: 'Viertelpause', choosePart: 'Tippe auf eine Zahl oder den Namen eines Teils' },
  fr: { groups: ['Découvrir la guitare', 'Manche et doigtés', 'Partition et TAB', 'Rythme', 'Intervalles, gammes et accords'],
    parts: ['Caisse', 'Rosace', 'Chevalet', 'Manche et frettes', 'Sillet', 'Tête et mécaniques'],
    mnemonic: 'Un moyen mnémotechnique', memory: 'Le tambour rappelle la caisse, le long cou du vautour rappelle le manche et sa tête rappelle la tête de la guitare.',
    listen: 'Écouter l’exemple', correct: 'Bonne réponse', retry: 'Réessaie', tap: 'Tape le rythme', count: ['1', '2', 'et', '3', '4'], rest: 'Soupir', choosePart: 'Touche un numéro ou le nom d’une pièce' },
  es: { groups: ['Conoce la guitarra', 'Diapasón y digitación', 'Notación y TAB', 'Ritmo', 'Intervalos, escalas y acordes'],
    parts: ['Cuerpo', 'Roseta', 'Puente', 'Mástil y trastes', 'Cejuela', 'Pala y clavijas'],
    mnemonic: 'Una ayuda visual', memory: 'El tambor recuerda al cuerpo, el cuello largo al mástil y la cabeza a la pala.',
    listen: 'Escuchar el ejemplo', correct: 'Correcto', retry: 'Inténtalo de nuevo', tap: 'Marca la frase', count: ['1', '2', 'y', '3', '4'], rest: 'Silencio de negra', choosePart: 'Toca un número o el nombre de una pieza' },
};
