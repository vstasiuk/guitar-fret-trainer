import type { Language } from './music';

const en = {
  title: 'Fretboard Route', routeCount: (count: number) => `${count} routes`, route: (number: number) => `Route ${number}`,
  intro: 'Find each note on the fretboard. Try different fingerings to stay in a small area.',
  stars: (count: number, total: number) => `Stars ${count}/${total}`,
  goal: (count: number) => `Earn a star by staying within ${count} consecutive fret positions.`,
  guitarGoal: 'Earn a second star by playing the route without a mistake.',
  timeGoal: (seconds: number) => `For three stars, also finish within ${seconds} s.`,
  time: (seconds: string) => `Time ${seconds} s`,
  target: 'Find', wrong: 'Try another position for this note.',
  finished: 'Route complete',
  span: (count: number) => `Fret positions used across the span: ${count}`,
  yours: 'Your route', suggested: 'Suggested route',
  replay: 'Play again', next: 'Next route', routes: 'All routes',
};

export const fretboardRouteText: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Маршрут по грифу', routeCount: count => `Маршрутів ${count}`, route: number => `Маршрут ${number}`,
    intro: 'Знаходь ноти по черзі. Спробуй різні позиції, щоб пройти маршрут із меншим рухом уздовж грифа.',
    stars: (count, total) => `Зірки ${count}/${total}`,
    goal: count => `Для зірки зіграй усі ноти в межах ${count} сусідніх позицій на грифі.`,
    guitarGoal: 'Для другої зірки зіграй маршрут без помилок.',
    timeGoal: seconds => `Для трьох зірок ще й вкладися у ${seconds} с.`,
    time: seconds => `Час ${seconds} с`,
    target: 'Знайди', wrong: 'Спробуй іншу позицію для цієї ноти.',
    finished: 'Маршрут завершено',
    span: count => `Ширина маршруту в позиціях ${count}`,
    yours: 'Твій маршрут', suggested: 'Запропонований маршрут',
    replay: 'Зіграти ще раз', next: 'Наступний маршрут', routes: 'Усі маршрути',
  },
  de: {
    title: 'Griffbrett-Route', routeCount: count => `${count} Routen`, route: number => `Route ${number}`,
    intro: 'Finde die Töne der Reihe nach. Probiere verschiedene Lagen aus.',
    stars: (count, total) => `Sterne ${count}/${total}`,
    goal: count => `Spiele alle Töne innerhalb von ${count} benachbarten Bundpositionen, um einen Stern zu erhalten.`,
    guitarGoal: 'Spiele die Route fehlerfrei, um den zweiten Stern zu erhalten.',
    timeGoal: seconds => `Für drei Sterne spiele die Route außerdem in höchstens ${seconds} s.`,
    time: seconds => `Zeit ${seconds} s`,
    target: 'Finde', wrong: 'Probiere eine andere Position für diesen Ton.',
    finished: 'Route abgeschlossen',
    span: count => `Spannweite in Bundpositionen: ${count}`,
    yours: 'Deine Route', suggested: 'Vorgeschlagene Route',
    replay: 'Noch einmal spielen', next: 'Nächste Route', routes: 'Alle Routen',
  },
  fr: {
    title: 'Parcours sur le manche', routeCount: count => `${count} parcours`, route: number => `Parcours ${number}`,
    intro: 'Trouve les notes dans l’ordre. Essaie plusieurs positions pour limiter tes déplacements.',
    stars: (count, total) => `Étoiles ${count}/${total}`,
    goal: count => `Obtiens une étoile en jouant toutes les notes dans ${count} positions consécutives.`,
    guitarGoal: 'Joue le parcours sans erreur pour obtenir une deuxième étoile.',
    timeGoal: seconds => `Pour trois étoiles, termine aussi en ${seconds} s maximum.`,
    time: seconds => `Temps ${seconds} s`,
    target: 'Trouve', wrong: 'Essaie une autre position pour cette note.',
    finished: 'Parcours terminé',
    span: count => `Étendue en positions : ${count}`,
    yours: 'Ton parcours', suggested: 'Parcours proposé',
    replay: 'Rejouer', next: 'Parcours suivant', routes: 'Tous les parcours',
  },
  es: {
    title: 'Ruta por el diapasón', routeCount: count => `${count} rutas`, route: number => `Ruta ${number}`,
    intro: 'Encuentra las notas en orden. Prueba distintas posiciones para reducir el desplazamiento.',
    stars: (count, total) => `Estrellas ${count}/${total}`,
    goal: count => `Gana una estrella tocando todas las notas dentro de ${count} posiciones consecutivas.`,
    guitarGoal: 'Toca la ruta sin errores para ganar la segunda estrella.',
    timeGoal: seconds => `Para ganar tres estrellas, termina además en ${seconds} s o menos.`,
    time: seconds => `Tiempo ${seconds} s`,
    target: 'Encuentra', wrong: 'Prueba otra posición para esta nota.',
    finished: 'Ruta completada',
    span: count => `Amplitud en posiciones: ${count}`,
    yours: 'Tu ruta', suggested: 'Ruta sugerida',
    replay: 'Jugar de nuevo', next: 'Siguiente ruta', routes: 'Todas las rutas',
  },
};

const routeNames: Partial<Record<string, Record<Language, string>>> = {
  'first-route': { en: 'C, D, E', uk: 'До, ре, мі', de: 'C, D, E', fr: 'Do, ré, mi', es: 'Do, re, mi' },
  'across-strings': {
    en: 'Crossing strings', uk: 'Переходи між струнами', de: 'Saitenwechsel', fr: 'Changements de corde', es: 'Cambios de cuerda',
  },
  'lower-position': {
    en: 'Low notes from C to G', uk: 'Низькі ноти від до до соль', de: 'Tiefe Töne von C bis G',
    fr: 'Notes graves du do au sol', es: 'Notas graves de do a sol',
  },
  'middle-position': {
    en: 'Open strings and first frets', uk: 'Відкриті струни й перші лади', de: 'Leersaiten und erste Bünde',
    fr: 'Cordes à vide et premières frettes', es: 'Cuerdas al aire y primeros trastes',
  },
  'short-stretch': {
    en: 'Six notes across three frets', uk: 'Шість нот у трьох ладах', de: 'Sechs Töne auf drei Bünden',
    fr: 'Six notes sur trois frettes', es: 'Seis notas en tres trastes',
  },
  'bass-strings': { en: 'Bass strings', uk: 'Басові струни', de: 'Basssaiten', fr: 'Cordes graves', es: 'Cuerdas graves' },
  'chromatic-steps': { en: 'Half steps', uk: 'Кроки на півтон', de: 'Halbtonschritte', fr: 'Demi-tons', es: 'Semitonos' },
  'minor-arpeggio': { en: 'Am arpeggio', uk: 'Арпеджіо Am', de: 'Am-Arpeggio', fr: 'Arpège de la mineur', es: 'Arpegio de la menor' },
  'octave-jumps': { en: 'Octave jumps', uk: 'Стрибки на октаву', de: 'Oktavsprünge', fr: 'Sauts d’octave', es: 'Saltos de octava' },
  'upper-register': { en: 'Upper frets', uk: 'Верхні лади', de: 'Hohe Bünde', fr: 'Frettes aiguës', es: 'Trastes altos' },
};

export function fretboardRouteLabel(language: Language, routeId: string, number: number) {
  const label = fretboardRouteText[language].route(number);
  const name = routeNames[routeId]?.[language];
  return name ? `${label} · ${name}` : label;
}
