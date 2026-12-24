import { parseChordPro } from './chordPro.ts';
import type { ChordProSong } from './chordPro.ts';

export type BundledSong = ChordProSong & { id: string };

const sources = [
  {
    id: "okean-elzy-ya-na-nebi",
    source: `{title: Я на небі}
{artist: Океан Ельзи}
{capo: 2}
{start_of_intro: Вступ ×2}
Каподастр на 2-му ладу
[Em] [Am] [C] [D] [Em]
{end_of_intro}

{start_of_verse: Куплет 1}
[Em]Там, де для когось тільки лютий за вікном,
На моїй [Am]вулиц[G]і давно у[Em]же весна.
[Em]І дух захоплює, немов від висоти,
Бо так [Am]живу, немов [G]літаю я,
[D]Так, немо[Am]в літаю я
[C]Кожну мить, [G]коли зі м[D]но[Em]ю ти.
{end_of_verse}

{start_of_chorus: Приспів}
І я на [Em]небі, мила мо[Am]я, на небі,
Зоре моя, на н[C]еб[D]і, відкол[Em]и тебе знайшов.
І я на [Em]небі, мов на зе[Am]мному небі,
Мила, коли з т[C]обою, [D]л[Em]ітаю і знов і знов.
{end_of_chorus}

{start_of_verse: Куплет 2}
[Em]І я не знаю, як світанок настає,
І як [Am]закінчи[G]вся улюбл[Em]ений альбом,
[Em]Бо не бажаю ні хвилини самоти
І так [Am]живу, не[G]мов літаю я,
[D]Так, немов [Am]літаю я
[C]Кожну мить, [G]коли [D]зі [Em]мною ти.
{end_of_verse}

{start_of_chorus: Приспів}
І я на [Em]небі, мила мо[Am]я, на небі,
Зоре моя, на н[C]еб[D]і, відкол[Em]и тебе знайшов.
І я на [Em]небі, мов на зе[Am]мному небі,
Мила, коли з т[C]обою, [D]л[Em]ітаю і знов і знов.
{end_of_chorus}

{start_of_verse: Куплет 3}
[B]А часом, коли
[Em]Я сам не свій,
[C]І в голові ди[G]вні думки,
І на душі сумно,
[B]Згадую я
[Em]Очі твої,
[C]І все стає, мов [G]навпаки,
Теплим [B]таким.
{end_of_verse}

{start_of_chorus: Приспів ×2}
І я на [Em]небі, мила моя, [Am]на небі,
Зоре моя, на [C]не[D]бі, відколи [Em]тебе знайшов.
І я н[Em]а небі, мов на земн[Am]ому небі,
Мила коли з то[C]бою
Лі[D]таю і зно[Em]в і знов,
Лі[D]таю і знов [Em]і знов.
{end_of_chorus}
`,
  },
  {
    id: "okean-elzy-kvitka",
    source: `{title: Квітка}
{artist: Океан Ельзи}

{start_of_intro: Вступ}
[Am] [Em] [Dm] [Em]
Am (V лад), Em (VII лад), Dm (V лад)
{end_of_intro}

{start_of_verse: Куплет 1}
[Am]Холодна[Em], голодна й [Dm]не[Em]вчасна
[Am]То свiтл[Em]а, то темна [Dm]й [Em]неясна
[Am]До кров[Em]i, до болi й [Dm]до [Em]ночi
[Am]Я з[Em]наю, я буду, [Dm]я хочу, [G]я хочу
{end_of_verse}

{start_of_chorus: Приспів}
  [Am]Шукай в тел[Em]ефонi мiй слiд
  [F]Цiлуй [Dm]в вiкно мої губи
  [Am]Як знак на [Em]моєму плечi
  Ти [Dm]квiтка, ти квiтка
  [Am]Шукай в тел[Em]ефонi мiй слiд
  [F]Цiлуй [Dm]в вiкно мої губи
 Т[Am]ак швидко в [Em]моєму життi,
 Так [F]ш[Dm]вид[Em]ко [Am]ти квiтка
{end_of_chorus}

{start_of_section: Програш ×2}
[Am] [Em] [F] [Dm] [Am] [Em] [Dm]
{end_of_section}

{start_of_verse: Куплет 2}
[Am]З т[Em]обою по колу п[Dm]рощ[Em]ались
[Am]По [Em]колу з тобою л[Dm]iта[Em]ли
[Am]Без [Em]болi, без пра[Dm]ва [Em]надiї
[Am]Так швид[Em]ко, так сильно, [Dm]й так мало, ой як мало...
{end_of_verse}

{start_of_chorus: Приспів}
  [Am]Шукай в тел[Em]ефонi мiй слiд
  [F]Цiлуй [Dm]в вiкно мої губи
  [Am]Як знак на [Em]моєму плечi
  Ти [Dm]квiтка, ти квiтка
  [Am]Шукай в тел[Em]ефонi мiй слiд
  [F]Цiлуй [Dm]в вiкно мої губи
  [Am]Так швидко в [Em]моєму життi,
  Так [F]шв[Dm]идк[Em]о т[Am]и квiтка
{end_of_chorus}

{start_of_section: Програш ×2}
[Am] [Em] [F] [Dm] [Am] [Em] [Dm]
{end_of_section}
`,
  },
];

export const bundledSongs: readonly BundledSong[] = sources.map(({ id, source }) => ({
  ...parseChordPro(source, id), id,
}));
