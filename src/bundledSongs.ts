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
];
