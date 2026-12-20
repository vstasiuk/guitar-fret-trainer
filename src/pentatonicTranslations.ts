import type { Language } from './music.ts';

type PentatonicText = {
  title: string; intro: string; map: string; root: string; shared: string; overlap: string;
  practice: string; practiceIntro: string; tasks: string[]; question: string; choices: [string, string, string];
};

export const pentatonicText: Record<Language, PentatonicText> = {
  uk: {
    title: 'Пентатоніка', intro: 'Ля-мінорна пентатоніка має п’ять нот: ля, до, ре, мі й соль. На гітарі їх можна знайти в п’яти сусідніх позиціях. Почни з ля на 5-му ладу 6-ї струни й зіграй ноти, доки не дістанешся наступного ля.',
    map: 'Позиції на грифі', root: 'Основний тон A', shared: 'Спільна нота', overlap: 'Відкрий сусідню позицію. Позначка ○ показує ноти, які є в обох позиціях. Спробуй перейти через одну з них.',
    practice: 'Тренувати пентатоніку', practiceIntro: 'Зіграй гамму в першій позиції, повтори фразу в іншому місці та потренуй переходи між сусідніми позиціями.',
    tasks: ['Зіграй від нижнього ля до наступного ля в першій позиції.', 'Зіграй фразу до–ре–мі–соль двічі. Почни в першій позиції, а потім повтори ті самі висоти в другій.', 'Почни в першій позиції. Мі на 7-му ладу 5-ї струни спільне для обох. Перейди через нього до другої позиції й повернися.', 'З’єднай другу й третю позиції через до на 10-му ладу 4-ї струни.', 'З’єднай третю й четверту позиції через ля на 12-му ладу 5-ї струни.', 'З’єднай четверту й п’яту позиції через до на 15-му ладу 5-ї струни.'],
    question: 'Які ноти входять до ля-мінорної пентатоніки?', choices: ['A–C–D–E–G', 'A–B–C–D–E', 'A–C–D–F–G'],
  },
  en: {
    title: 'Pentatonic scale', intro: 'The A minor pentatonic scale has five notes: A, C, D, E and G. You can find them in five neighbouring positions. Start at A on fret 5 of string 6 and play until you reach the next A.',
    map: 'Positions on the fretboard', root: 'Root note A', shared: 'Shared note', overlap: 'Open a neighbouring position. The ○ marks notes in both positions. Try using one to move between them.',
    practice: 'Practise the pentatonic scale', practiceIntro: 'Play the scale in the first position, repeat a phrase elsewhere and practise moving between neighbouring positions.',
    tasks: ['Play from the low A to the next A in position 1.', 'Play C–D–E–G twice. Start in position 1, then repeat the same pitches in position 2.', 'Start in position 1. Both positions share E on string 5, fret 7. Use it to move into position 2 and back.', 'Connect positions 2 and 3 through C on string 4, fret 10.', 'Connect positions 3 and 4 through A on string 5, fret 12.', 'Connect positions 4 and 5 through C on string 5, fret 15.'],
    question: 'Which notes make up the A minor pentatonic scale?', choices: ['A–C–D–E–G', 'A–B–C–D–E', 'A–C–D–F–G'],
  },
  de: {
    title: 'Pentatonik', intro: 'Die a-Moll-Pentatonik besteht aus A, C, D, E und G. Du findest diese fünf Töne in fünf benachbarten Lagen. Beginne mit A auf Saite 6 in Bund 5 und spiele bis zum nächsten A.',
    map: 'Lagen auf dem Griffbrett', root: 'Grundton A', shared: 'Gemeinsamer Ton', overlap: 'Öffne eine benachbarte Lage. Das Zeichen ○ markiert Töne in beiden Lagen. Nutze einen davon für den Wechsel.',
    practice: 'Pentatonik üben', practiceIntro: 'Spiele die Tonleiter in der ersten Lage, wiederhole eine Phrase in einer anderen Lage und übe die Lagenwechsel.',
    tasks: ['Spiele in Lage 1 vom tiefen A bis zum nächsten A.', 'Spiele C–D–E–G zweimal. Beginne in Lage 1 und wiederhole dieselben Tonhöhen in Lage 2.', 'Beginne in Lage 1. E auf Saite 5 in Bund 7 liegt in beiden Lagen. Wechsle über diesen Ton in Lage 2 und zurück.', 'Verbinde Lage 2 und 3 über C auf Saite 4 in Bund 10.', 'Verbinde Lage 3 und 4 über A auf Saite 5 in Bund 12.', 'Verbinde Lage 4 und 5 über C auf Saite 5 in Bund 15.'],
    question: 'Welche Töne gehören zur a-Moll-Pentatonik?', choices: ['A–C–D–E–G', 'A–B–C–D–E', 'A–C–D–F–G'],
  },
  fr: {
    title: 'Gamme pentatonique', intro: 'La pentatonique de la mineur contient cinq notes : la, do, ré, mi et sol. Sur la guitare, elles se retrouvent dans cinq positions voisines. Pars du la à la case 5 sur la corde 6 et joue jusqu’au la suivant.',
    map: 'Positions sur le manche', root: 'Fondamentale A', shared: 'Note commune', overlap: 'Ouvre une position voisine. Le symbole ○ signale les notes communes. Utilise l’une d’elles pour changer de position.',
    practice: 'Travailler la pentatonique', practiceIntro: 'Joue la gamme dans la première position, répète une phrase ailleurs puis entraîne-toi à changer de position.',
    tasks: ['Joue du la grave au la suivant dans la position 1.', 'Joue do–ré–mi–sol deux fois. Commence en position 1, puis reprends les mêmes hauteurs en position 2.', 'Pars de la position 1. Le mi en case 7 sur la corde 5 appartient aux deux positions. Passe par ce mi pour aller en position 2 et revenir.', 'Relie les positions 2 et 3 par le do en case 10 sur la corde 4.', 'Relie les positions 3 et 4 par le la en case 12 sur la corde 5.', 'Relie les positions 4 et 5 par le do en case 15 sur la corde 5.'],
    question: 'Quelles notes composent la pentatonique de la mineur ?', choices: ['A–C–D–E–G', 'A–B–C–D–E', 'A–C–D–F–G'],
  },
  es: {
    title: 'Escala pentatónica', intro: 'La pentatónica de la menor tiene cinco notas: la, do, re, mi y sol. Puedes encontrarlas en cinco posiciones vecinas. Empieza en la, en el traste 5 de la cuerda 6, y toca hasta el siguiente la.',
    map: 'Posiciones en el diapasón', root: 'Fundamental A', shared: 'Nota común', overlap: 'Abre una posición vecina. El símbolo ○ señala las notas comunes. Usa una de ellas para pasar de una posición a otra.',
    practice: 'Practicar la pentatónica', practiceIntro: 'Toca la escala en la primera posición, repite una frase en otro lugar y practica el paso entre posiciones vecinas.',
    tasks: ['Toca del la grave al siguiente la en la posición 1.', 'Toca do–re–mi–sol dos veces. Empieza en la posición 1 y repite las mismas alturas en la posición 2.', 'Empieza en la posición 1. El mi del traste 7 de la cuerda 5 pertenece a ambas posiciones. Úsalo para pasar a la posición 2 y volver.', 'Une las posiciones 2 y 3 pasando por do en el traste 10 de la cuerda 4.', 'Une las posiciones 3 y 4 pasando por la en el traste 12 de la cuerda 5.', 'Une las posiciones 4 y 5 pasando por do en el traste 15 de la cuerda 5.'],
    question: '¿Qué notas forman la pentatónica de la menor?', choices: ['A–C–D–E–G', 'A–B–C–D–E', 'A–C–D–F–G'],
  },
};
