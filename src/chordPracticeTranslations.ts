import type { Language } from './music';

const en = {
  title: 'Chord transitions',
  sequence: 'Chord sequence',
  add: 'Add a chord',
  earlier: 'Move earlier',
  later: 'Move later',
  remove: 'Remove chord',
  current: 'Play now',
  next: 'Up next',
  hint: 'Strum on beat 1. Let the chord ring for four beats, then switch.',
  needTwo: 'Add at least two chords to start.',
  limit: (count: number) => `Use up to ${count} chords in a sequence.`,
};

export const chordPracticeTranslations: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Переходи між акордами', sequence: 'Послідовність акордів', add: 'Додати акорд',
    earlier: 'Перемістити раніше', later: 'Перемістити пізніше', remove: 'Видалити акорд',
    current: 'Грай зараз', next: 'Наступний',
    hint: 'Зіграй акорд на першій долі. Дай йому прозвучати чотири долі, потім зміни акорд.',
    needTwo: 'Додай щонайменше два акорди, щоб почати.',
    limit: count => `У послідовності може бути до ${count} акордів.`,
  },
  de: {
    title: 'Akkordwechsel', sequence: 'Akkordfolge', add: 'Akkord hinzufügen',
    earlier: 'Nach oben verschieben', later: 'Nach unten verschieben', remove: 'Akkord entfernen',
    current: 'Jetzt spielen', next: 'Als Nächstes',
    hint: 'Schlage auf Zählzeit 1 an. Lass den Akkord vier Schläge lang klingen und wechsle dann.',
    needTwo: 'Füge zum Start mindestens zwei Akkorde hinzu.',
    limit: count => `Eine Folge kann bis zu ${count} Akkorde enthalten.`,
  },
  fr: {
    title: 'Enchaînements d’accords', sequence: 'Suite d’accords', add: 'Ajouter un accord',
    earlier: 'Déplacer vers le haut', later: 'Déplacer vers le bas', remove: 'Retirer l’accord',
    current: 'À jouer', next: 'Accord suivant',
    hint: 'Joue sur le premier temps. Laisse sonner l’accord pendant quatre temps, puis change.',
    needTwo: 'Ajoute au moins deux accords pour commencer.',
    limit: count => `Une suite peut contenir jusqu’à ${count} accords.`,
  },
  es: {
    title: 'Cambios de acordes', sequence: 'Secuencia de acordes', add: 'Añadir acorde',
    earlier: 'Mover hacia arriba', later: 'Mover hacia abajo', remove: 'Quitar acorde',
    current: 'Toca ahora', next: 'Siguiente acorde',
    hint: 'Toca en el primer pulso. Deja sonar el acorde durante cuatro pulsos y luego cambia.',
    needTwo: 'Añade al menos dos acordes para empezar.',
    limit: count => `Una secuencia puede tener hasta ${count} acordes.`,
  },
};
