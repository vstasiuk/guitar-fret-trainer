import type { Language } from './music';
import type { SequenceId, SequenceStep } from './pathSequences';

type SequenceText = {
  steps: Record<Exclude<SequenceStep, 'melody'>, [title: string, intro: string]>;
  pieces: Record<SequenceId, [title: string, goal: string]>;
  phrase: (current: number, total: number) => string;
  phrasesDone: (current: number, total: number) => string;
  phraseCount: (count: number) => string;
  choose: string; difficulty: [string, string, string];
  listen: string; tablature: string; staff: string; fretFinger: string; pluckFinger: string; open: string;
  restart: string; restartOnMistake: string; restarted: string; next: string; repeat: string; visualPulse: string; rehearsal: string; demoError: string;
};

export const pathSequenceText: Record<Language, SequenceText> = {
  uk: {
    steps: {
      scales: ['Гами', 'Обери повну гаму й зіграй її вгору та вниз.'],
      classicalMelodies: ['Класичні мелодії', 'Обери мелодію й зіграй усі її фрази.'],
      etudes: ['Етюди', 'Обери завершений етюд і відпрацюй його фрази.'],
    },
    pieces: {
      frereJacques: ['Брате Якове', 'Зіграй усі чотири фрази французької мелодії.'],
      gMajor: ['Соль мажор', 'Зіграй від соль до наступної соль. Перед верхньою нотою є фа-дієз.'],
      eMinor: ['Мі мінор', 'Почни з відкритої шостої струни. У мі мінорі є фа-дієз.'],
      twinkle: ['Сяй, сяй, зіронько', 'Послухай, як початкова фраза повертається після середньої частини.'],
      alternatingStudy: ['Чергуй i та m', 'Чергуй вказівний і середній пальці, поки мелодія переходить між струнами.'],
      sixEightStudy: ['Арпеджіо у 6/8', 'Грай по три восьмі на кожен удар пульсу. Великий палець починає такт із баса.'],
      firstMelody: ['Перша мелодія', 'Грай зліва направо, по одній ноті на удар.'],
      cMajor: ['До мажор', 'Піднімися від C (до) до наступного C і повернися вниз.'],
      aMinor: ['Ля мінор', 'Зіграй натуральний мінор від відкритої струни A (ля).'],
      odeToJoy: ['Бетховен · Ода до радості', 'Вивчи повну тему Бетховена та її контрастну середину.'],
      openArpeggio: ['Арпеджіо зі зміною баса', 'Зміни бас великим пальцем, а три тонші струни зіграй пальцями i, m, a.'],
    },
    phraseCount: count => `Фраз · ${count}`,
    choose: 'Обери твір', difficulty: ['Легка', 'Середня', 'Складніша'], phrasesDone: (done, total) => `Фрази ${done}/${total}`,
    phrase: (a, b) => `Фраза ${a} з ${b}`, listen: 'Прослухати фразу', tablature: 'Табулатура', staff: 'Нотний стан',
    fretFinger: 'На грифі', pluckFinger: 'Щипок', open: 'Відкрита струна', next: 'Наступна фраза', repeat: 'Повторити фразу',
    restart: 'Спочатку', restartOnMistake: 'Починати фразу спочатку після помилки', restarted: 'Повернулися до початку фрази. Спробуй ще раз.',
    visualPulse: 'Візуальний пульс', rehearsal: 'Пульс допомагає тримати темп. Вправа перевіряє ноти.',
    demoError: 'Не вдалося відтворити приклад. Спробуй ще раз.',
  },
  en: {
    steps: {
      scales: ['Scales', 'Choose a complete scale and play it up and down.'],
      classicalMelodies: ['Classical melodies', 'Choose a melody and play all its phrases.'],
      etudes: ['Studies', 'Choose a complete study and work through its phrases.'],
    },
    pieces: {
      frereJacques: ['Frère Jacques', 'Play all four phrases of this French round.'],
      gMajor: ['G major', 'Play from G to the next G. F sharp leads to the top note.'],
      eMinor: ['E minor', 'Start on the open sixth string. E natural minor uses F sharp.'],
      twinkle: ['Twinkle, Twinkle, Little Star', 'Listen for the opening phrase returning after the middle section.'],
      alternatingStudy: ['Alternate i and m', 'Alternate index and middle fingers as the melody crosses strings.'],
      sixEightStudy: ['6/8 arpeggio', 'Play three eighth notes per pulse. Start each measure with the thumb on the bass.'],
      firstMelody: ['First melody', 'Play from left to right, one note per beat.'],
      cMajor: ['C major', 'Climb from C to the next C and back down.'], aMinor: ['A minor', 'Play the natural minor scale from the open A string.'],
      odeToJoy: ['Beethoven · Ode to Joy', 'Learn the complete Beethoven theme and its contrasting middle section.'],
      openArpeggio: ['Arpeggio with a changing bass', 'Move the thumb to the next bass string and play the top three strings with i, m and a.'],
    },
    phraseCount: count => `Phrases · ${count}`,
    choose: 'Choose a piece', difficulty: ['Easy', 'Intermediate', 'More challenging'], phrasesDone: (done, total) => `Phrases ${done}/${total}`,
    phrase: (a, b) => `Phrase ${a} of ${b}`, listen: 'Hear the phrase', tablature: 'Tablature', staff: 'Staff',
    fretFinger: 'Fretting', pluckFinger: 'Plucking', open: 'Open string', next: 'Next phrase', repeat: 'Repeat phrase',
    restart: 'Start over', restartOnMistake: 'Restart the phrase after a mistake', restarted: 'Back at the start of the phrase. Try again.',
    visualPulse: 'Visual pulse', rehearsal: 'Use the pulse to keep time. The exercise checks your notes.',
    demoError: 'Could not play the example. Try again.',
  },
  de: {
    steps: {
      scales: ['Tonleitern', 'Wähle eine vollständige Tonleiter und spiele sie auf- und abwärts.'],
      classicalMelodies: ['Klassische Melodien', 'Wähle eine Melodie und spiele alle Phrasen.'],
      etudes: ['Etüden', 'Wähle eine vollständige Etüde und übe ihre Phrasen.'],
    },
    pieces: {
      frereJacques: ['Bruder Jakob', 'Spiele alle vier Phrasen dieses französischen Kanons.'],
      gMajor: ['G-Dur', 'Spiele von G zum nächsten G. Vor dem höchsten Ton steht Fis.'],
      eMinor: ['e-Moll', 'Beginne auf der leeren sechsten Saite. In e-Moll steht Fis.'],
      twinkle: ['Morgen kommt der Weihnachtsmann', 'Achte darauf, wie die Anfangsphrase nach dem Mittelteil zurückkehrt.'],
      alternatingStudy: ['Wechsel zwischen i und m', 'Wechsle beim Saitenwechsel Zeige- und Mittelfinger ab.'],
      sixEightStudy: ['Arpeggio im 6/8-Takt', 'Spiele drei Achtel pro Pulsschlag. Beginne jeden Takt mit dem Daumen im Bass.'],
      firstMelody: ['Erste Melodie', 'Spiele von links nach rechts, eine Note pro Schlag.'],
      cMajor: ['C-Dur', 'Spiele von C zum nächsten C und zurück.'], aMinor: ['a-Moll', 'Spiele die natürliche Molltonleiter ab der leeren A-Saite.'],
      odeToJoy: ['Beethoven · Ode an die Freude', 'Lerne Beethovens ganzes Thema und den kontrastierenden Mittelteil.'],
      openArpeggio: ['Arpeggio mit wechselndem Bass', 'Wechsle mit dem Daumen die Basssaite und spiele die drei dünnen Saiten mit i, m und a.'],
    },
    phraseCount: count => `Phrasen · ${count}`,
    choose: 'Stück wählen', difficulty: ['Leicht', 'Mittel', 'Anspruchsvoller'], phrasesDone: (done, total) => `Phrasen ${done}/${total}`,
    phrase: (a, b) => `Phrase ${a} von ${b}`, listen: 'Phrase anhören', tablature: 'Tabulatur', staff: 'Notensystem',
    fretFinger: 'Greifhand', pluckFinger: 'Zupfhand', open: 'Leersaite', next: 'Nächste Phrase', repeat: 'Phrase wiederholen',
    restart: 'Von vorn', restartOnMistake: 'Nach einem Fehler zum Phrasenanfang', restarted: 'Zurück am Phrasenanfang. Versuche es erneut.',
    visualPulse: 'Sichtbarer Puls', rehearsal: 'Der Puls hilft dir, im Takt zu bleiben. Geprüft werden die Töne.',
    demoError: 'Das Beispiel konnte nicht abgespielt werden. Versuche es erneut.',
  },
  fr: {
    steps: {
      scales: ['Gammes', 'Choisis une gamme complète et joue-la en montant puis en descendant.'],
      classicalMelodies: ['Mélodies classiques', 'Choisis une mélodie et joue toutes ses phrases.'],
      etudes: ['Études', 'Choisis une étude complète et travaille ses phrases.'],
    },
    pieces: {
      frereJacques: ['Frère Jacques', 'Joue les quatre phrases de ce canon français.'],
      gMajor: ['Sol majeur', 'Joue de sol à sol. Le fa dièse précède la note du haut.'],
      eMinor: ['Mi mineur', 'Commence sur la sixième corde à vide. Mi mineur naturel contient un fa dièse.'],
      twinkle: ['Ah ! vous dirai-je, maman', 'Écoute le retour de la première phrase après la partie centrale.'],
      alternatingStudy: ['Alterner i et m', 'Alterne index et majeur quand la mélodie change de corde.'],
      sixEightStudy: ['Arpège en 6/8', 'Joue trois croches par pulsation. Le pouce commence chaque mesure dans le grave.'],
      firstMelody: ['Première mélodie', 'Joue de gauche à droite, une note par temps.'],
      cMajor: ['Do majeur', 'Monte de do à l’octave puis redescends.'], aMinor: ['La mineur', 'Joue la gamme mineure naturelle à partir de la corde de la à vide.'],
      odeToJoy: ['Beethoven · Ode à la joie', 'Apprends le thème complet de Beethoven et sa partie centrale contrastée.'],
      openArpeggio: ['Arpège avec changement de basse', 'Change de corde grave avec le pouce, puis joue les trois cordes aiguës avec i, m et a.'],
    },
    phraseCount: count => `Phrases · ${count}`,
    choose: 'Choisir un morceau', difficulty: ['Facile', 'Intermédiaire', 'Plus difficile'], phrasesDone: (done, total) => `Phrases ${done}/${total}`,
    phrase: (a, b) => `Phrase ${a} sur ${b}`, listen: 'Écouter la phrase', tablature: 'Tablature', staff: 'Portée',
    fretFinger: 'Main sur le manche', pluckFinger: 'Main qui pince', open: 'Corde à vide', next: 'Phrase suivante', repeat: 'Répéter la phrase',
    restart: 'Reprendre au début', restartOnMistake: 'Reprendre la phrase après une erreur', restarted: 'Retour au début de la phrase. Réessaie.',
    visualPulse: 'Pulsation visuelle', rehearsal: 'La pulsation aide à garder le tempo. L’exercice vérifie les notes.',
    demoError: 'Impossible de jouer l’exemple. Réessaie.',
  },
  es: {
    steps: {
      scales: ['Escalas', 'Elige una escala completa y tócala hacia arriba y hacia abajo.'],
      classicalMelodies: ['Melodías clásicas', 'Elige una melodía y toca todas sus frases.'],
      etudes: ['Estudios', 'Elige un estudio completo y practica sus frases.'],
    },
    pieces: {
      frereJacques: ['Fray Santiago', 'Toca las cuatro frases de este canon francés.'],
      gMajor: ['Sol mayor', 'Toca de sol a sol. El fa sostenido precede a la nota más aguda.'],
      eMinor: ['Mi menor', 'Empieza en la sexta cuerda al aire. Mi menor natural incluye un fa sostenido.'],
      twinkle: ['Estrellita, ¿dónde estás?', 'Escucha cómo regresa la primera frase después de la sección central.'],
      alternatingStudy: ['Alterna i y m', 'Alterna índice y medio cuando la melodía cambie de cuerda.'],
      sixEightStudy: ['Arpegio en 6/8', 'Toca tres corcheas por pulso. Empieza cada compás con el pulgar en el bajo.'],
      firstMelody: ['Primera melodía', 'Toca de izquierda a derecha, una nota por pulso.'],
      cMajor: ['Do mayor', 'Sube desde do hasta el siguiente do y baja.'], aMinor: ['La menor', 'Toca la escala menor natural desde la cuerda de la al aire.'],
      odeToJoy: ['Beethoven · Oda a la alegría', 'Aprende el tema completo de Beethoven y su sección central contrastante.'],
      openArpeggio: ['Arpegio con cambio de bajo', 'Cambia de cuerda grave con el pulgar y toca las tres cuerdas agudas con i, m y a.'],
    },
    phraseCount: count => `Frases · ${count}`,
    choose: 'Elige una pieza', difficulty: ['Fácil', 'Intermedia', 'Más difícil'], phrasesDone: (done, total) => `Frases ${done}/${total}`,
    phrase: (a, b) => `Frase ${a} de ${b}`, listen: 'Escuchar la frase', tablature: 'Tablatura', staff: 'Pentagrama',
    fretFinger: 'Mano que pisa', pluckFinger: 'Mano que pulsa', open: 'Cuerda al aire', next: 'Siguiente frase', repeat: 'Repetir frase',
    restart: 'Volver al inicio', restartOnMistake: 'Reiniciar la frase tras un error', restarted: 'De nuevo al inicio de la frase. Inténtalo otra vez.',
    visualPulse: 'Pulso visual', rehearsal: 'El pulso ayuda a mantener el tempo. El ejercicio verifica las notas.',
    demoError: 'No se pudo reproducir el ejemplo. Inténtalo de nuevo.',
  },
};
