import { parseChordPro } from './chordPro.ts';
import type { ChordProSong } from './chordPro.ts';

export type BundledSong = ChordProSong & { id: string; sourceNote: string };

function bundledSong(id: string, sourceNote: string, chart: string): BundledSong {
  return { ...parseChordPro(chart, id), id, sourceNote };
}

export const bundledSongs: readonly BundledSong[] = [
  // Historical score: https://irbis-nbuv.gov.ua/dlib/item/0000022
  // Text: Українські колядки (Відень, 1916), with modernized spelling.
  bundledSong('nova-radist-stala', 'К. Стеценко, «Українські колядки і щедрівки», ч. 2 (1917–1918)', `
{title: Нова радість стала}
{artist: Українська народна колядка}
{key: Am}
{sov}
[Am]Нова радість [E]стала, [Am]яка не бувала,
[Dm]Над вертепом [Am]звізда ясна [E]світу зася[Am]яла.
[Dm]Над вертепом [Am]звізда ясна [E]світу зася[Am]яла.
{eov}
{sov}
[Am]Де Христос ро[E]дився, [Am]з Діви воплотився,
[Dm]Як чоловік [Am]пеленами [E]убого впо[Am]вився.
[Dm]Як чоловік [Am]пеленами [E]убого впо[Am]вився.
{eov}
{sov}
[Am]Ангели спі[E]вають, [Am]славу, честь звіщають,
[Dm]На небеси [Am]і на землі [E]мир пропові[Am]дають.
[Dm]На небеси [Am]і на землі [E]мир пропові[Am]дають.
{eov}
{sov}
[Am]Давид вигра[E]ває, [Am]в гуслі ударяє,
[Dm]Милозвучно [Am]і предивно [E]Бога вихва[Am]ляє.
[Dm]Милозвучно [Am]і предивно [E]Бога вихва[Am]ляє.
{eov}
{sov}
[Am]Тому й ми спі[E]ваймо, [Am]Христа прославляймо
[Dm]І з Марії [Am]родженого [E]в покорі бла[Am]гаймо.
[Dm]І з Марії [Am]родженого [E]в покорі бла[Am]гаймо.
{eov}
{sov}
[Am]Просим Тебе, [E]Царю, [Am]неба Володарю!
[Dm]Даруй літа [Am]щасливії [E]сьому госпо[Am]дарю.
[Dm]Даруй літа [Am]щасливії [E]сьому госпо[Am]дарю.
{eov}
{sov}
[Am]Дай нам мирно [E]жити, [Am]Тобі угодити
[Dm]І з Тобою [Am]в царстві Твоїм [E]повік віки [Am]жити.
[Dm]І з Тобою [Am]в царстві Твоїм [E]повік віки [Am]жити.
{eov}
`),
  // Historical score: https://irbis-nbuv.gov.ua/dlib/item/0000022
  bundledSong('dobryi-vechir-tobi', 'К. Стеценко, «Українські колядки і щедрівки», ч. 2 (1917–1918)', `
{title: Добрий вечір тобі}
{artist: Українська народна колядка}
{key: D}
{sov}
[D]Добрий вечір тобі, [A7]пане госпо[D]дарю!
{eov}
{soc}
[D]Радуйся! [G]Ой радуйся, [D]земле,
[G]Син Божий [D]наро[A7]див[D]ся!
{eoc}
{sov}
[D]Застеляйте столи [A7]та все кили[D]мами,
{eov}
{chorus}
{sov}
[D]Та кладіть калачі [A7]з ярої пше[D]ниці.
{eov}
{chorus}
{sov}
[D]Бо прийдуть до тебе [A7]три празники [D]в гості.
{eov}
{chorus}
{sov}
[D]Ой перший же празник — [A7]то Різдво Хри[D]стове,
{eov}
{chorus}
{sov}
[D]А другий же празник — [A7]святого Ва[D]силя,
{eov}
{chorus}
{sov}
[D]А третій же празник — [A7]святе Водо[D]хреще.
{eov}
{chorus}
`),
  // Musical source: Beethoven, Op. 107 No. 7, N. Simrock (ca. 1820).
  // Ukrainian text: Д. Багалій, «Історія Слободської України» (1918).
  bundledSong('yikhav-kozak-za-dunai', 'Д. Багалій (1918) · L. van Beethoven, Op. 107 № 7 (бл. 1820)', `
{title: Їхав козак за Дунай}
{artist: Семен Климовський}
{key: Am}
{sov}
[Am]Їхав козак за Дунай,
[Dm]Сказав: дівчино, прощай,
[Am]Ти, конику вороненький,
[E7]Неси та гу[Am]ляй.
{eov}
{sov}
[Am]Постой, постой, козаче,
[Dm]Твоя дівчина плаче,
[Am]Як ти мене покидаєш,
[E7]Тільки поду[Am]май.
{eov}
{sov}
[Am]Білих ручок не ламай,
[Dm]Сірих очок не стирай,
[Am]Мене з війни со славою
[E7]К собі дожи[Am]дай.
{eov}
{sov}
[Am]Не хочу я нічого,
[Dm]Тільки тебе одного,
[Am]Ти будь здоров, мій миленький,
[E7]А все пропа[Am]дай.
{eov}
`),
  // Historical edition: https://www.loc.gov/item/2023812429/
  bundledSong('jingle-bells', 'J. Pierpont, The One Horse Open Sleigh (Boston, 1857)', `
{title: Jingle Bells}
{artist: James Lord Pierpont}
{key: G}
{sov}
[G]Dashing thro’ the snow,
In a one-horse open [C]sleigh,
O’er the hills we [D7]go,
Laughing all the [G]way.
Bells on bobtail ring,
Making spirits [C]bright,
Oh, what sport to [G]ride and sing
A [D7]sleighing song to[G]night!
{eov}
{soc}
[G]Jingle bells, jingle bells, jingle all the way!
[C]Oh, what joy it [G]is to ride in a [A7]one-horse open [D7]sleigh!
[G]Jingle bells, jingle bells, jingle all the way!
[C]Oh, what joy it [G]is to ride in a [D7]one-horse open [G]sleigh!
{eoc}
{sov}
[G]A day or two ago,
I thought I’d take a [C]ride,
And soon Miss Fanny [D7]Bright
Was seated by my [G]side.
The horse was lean and lank,
Misfortune seemed his [C]lot,
He got into a [G]drifted bank,
And [D7]we — we got up[G]sot.
{eov}
{chorus}
{sov}
[G]A day or two ago,
The story I must [C]tell,
I went out on the [D7]snow,
And on my back I [G]fell.
A gent was riding by
In a one-horse open [C]sleigh,
He laughed as there I [G]sprawling lie,
But [D7]quickly drove a[G]way.
{eov}
{chorus}
{sov}
[G]Now the ground is white,
Go it while you’re [C]young,
Take the girls to[D7]night
And sing this sleighing [G]song.
Just get a bobtailed bay,
Two forty as his [C]speed,
Hitch him to an [G]open sleigh,
And [D7]crack, you’ll take the [G]lead!
{eov}
{chorus}
`),
  // Early German edition (fig. 2): https://www.hymnologyarchive.com/stille-nacht-silent-night
  bundledSong('stille-nacht', 'Vier ächte Tyroler-Lieder (Dresden, ca. 1833)', `
{title: Stille Nacht (Silent Night)}
{artist: Franz Xaver Gruber · Joseph Mohr}
{key: G}
{sov}
[G]Stille Nacht, heilige Nacht!
[D7]Alles schläft, [G]einsam wacht
[C]Nur das traute hoch[G]heilige Paar.
[C]Holder Knabe im [G]lockigen Haar,
[D7]Schlaf in himmlischer [G]Ruh,
[G]Schlaf in [D7]himmlischer [G]Ruh.
{eov}
{sov}
[G]Stille Nacht, heilige Nacht!
[D7]Hirten erst [G]kundgemacht,
[C]Durch der Engel Halle[G]luja
[C]Tönt es laut von [G]fern und nah:
[D7]Christ, der Retter ist [G]da,
[G]Christ, der [D7]Retter ist [G]da!
{eov}
{sov}
[G]Stille Nacht, heilige Nacht!
[D7]Gottes Sohn, [G]o wie lacht
[C]Lieb aus deinem [G]göttlichen Mund,
[C]Da uns schlägt die [G]rettende Stund,
[D7]Christ, in deiner Ge[G]burt,
[G]Christ, in [D7]deiner Ge[G]burt!
{eov}
`),
];
