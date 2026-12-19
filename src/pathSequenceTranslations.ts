import type { Language } from './music';
import type { SequenceId, SequenceStep } from './pathSequences';

type SequenceText = {
  steps: Record<Exclude<SequenceStep, 'melody'>, [title: string, intro: string]>;
  pieces: Record<SequenceId, [title: string, goal: string]>;
  phrase: (current: number, total: number) => string;
  listen: string; tablature: string; staff: string; fretFinger: string; pluckFinger: string; open: string;
  restart: string; restartOnMistake: string; restarted: string; next: string; repeat: string; visualPulse: string; rehearsal: string; demoError: string;
};

export const pathSequenceText: Record<Language, SequenceText> = {
  uk: {
    steps: {
      scales: ['Гами', 'Зіграй до мажор і ля мінор на одну октаву вгору та вниз. Чергуй i і m пальцями руки, яка щипає струни.'],
      classicalMelodies: ['Класичні мелодії', 'Вивчи короткі фрагменти Бетховена й Моцарта. Прослухай кожну фразу, потім зіграй її в зручному темпі.'],
      etudes: ['Етюди', 'Почни з перших чотирьох тактів етюду Сора. Чергуй вказівний і середній пальці, коли переходиш між струнами.'],
    },
    pieces: {
      firstMelody: ['Перша мелодія', 'Грай зліва направо, по одній ноті на удар.'],
      cMajor: ['До мажор', 'Піднімися від C (до) до наступного C і повернися вниз.'],
      aMinor: ['Ля мінор', 'Зіграй натуральний мінор від відкритої струни A (ля).'],
      odeToJoy: ['Бетховен · Ода до радості', 'Повтори тему й послухай, як різняться закінчення двох фраз.'],
      nightMusic: ['Моцарт · Маленька нічна серенада', 'Зіграй спрощений вступний мотив. Почуй стрибок між G (соль) і D (ре).'],
      sor60: ['Сор · Етюд №1, op. 60', 'Тримай рівний звук, коли змінюєш струну. Дай довгим нотам прозвучати.'],
      openArpeggio: ['Арпеджіо Em → Am', 'Зміни бас великим пальцем, а три тонші струни зіграй пальцями i, m, a.'],
    },
    phrase: (a, b) => `Фраза ${a} з ${b}`, listen: 'Прослухати фразу', tablature: 'Табулатура', staff: 'Нотний стан',
    fretFinger: 'На грифі', pluckFinger: 'Щипок', open: 'Відкрита струна', next: 'Наступна фраза', repeat: 'Повторити фразу',
    restart: 'Спочатку', restartOnMistake: 'Починати спочатку після помилки', restarted: 'Повернулися до початку. Спробуй ще раз.',
    visualPulse: 'Візуальний пульс', rehearsal: 'Пульс допомагає тримати темп. Вправа перевіряє ноти.',
    demoError: 'Не вдалося відтворити приклад. Спробуй ще раз.',
  },
  en: {
    steps: {
      scales: ['Scales', 'Play C major and A minor one octave up and down. Alternate i and m on the plucking hand.'],
      classicalMelodies: ['Classical melodies', 'Learn short excerpts by Beethoven and Mozart. Listen to each phrase, then play it at a comfortable pace.'],
      etudes: ['Studies', 'Play the first four bars of Sor’s study. Alternate index and middle fingers when crossing strings.'],
    },
    pieces: {
      firstMelody: ['First melody', 'Play from left to right, one note per beat.'],
      cMajor: ['C major', 'Climb from C to the next C and back down.'], aMinor: ['A minor', 'Play the natural minor scale from the open A string.'],
      odeToJoy: ['Beethoven · Ode to Joy', 'Listen for the different endings of the two phrases.'],
      nightMusic: ['Mozart · Eine kleine Nachtmusik', 'Play a simplified opening motif and listen for the leap between G and D.'],
      sor60: ['Sor · Study No. 1, Op. 60', 'Keep the sound even as you cross strings and let the long notes ring.'],
      openArpeggio: ['Em → Am arpeggio', 'Move the thumb to the next bass string and play the top three strings with i, m and a.'],
    },
    phrase: (a, b) => `Phrase ${a} of ${b}`, listen: 'Hear the phrase', tablature: 'Tablature', staff: 'Staff',
    fretFinger: 'Fretting', pluckFinger: 'Plucking', open: 'Open string', next: 'Next phrase', repeat: 'Repeat phrase',
    restart: 'Start over', restartOnMistake: 'Restart after a mistake', restarted: 'Back at the beginning. Try again.',
    visualPulse: 'Visual pulse', rehearsal: 'Use the pulse to keep time. The exercise checks your notes.',
    demoError: 'Could not play the example. Try again.',
  },
  de: {
    steps: {
      scales: ['Tonleitern', 'Spiele C-Dur und a-Moll eine Oktave auf- und abwärts. Wechsle i und m der Zupfhand ab.'],
      classicalMelodies: ['Klassische Melodien', 'Lerne kurze Ausschnitte von Beethoven und Mozart. Höre jede Phrase und spiele sie in deinem Tempo.'],
      etudes: ['Etüden', 'Spiele die ersten vier Takte von Sors Etüde. Wechsle beim Saitenwechsel Zeige- und Mittelfinger ab.'],
    },
    pieces: {
      firstMelody: ['Erste Melodie', 'Spiele von links nach rechts, eine Note pro Schlag.'],
      cMajor: ['C-Dur', 'Spiele von C zum nächsten C und zurück.'], aMinor: ['a-Moll', 'Spiele die natürliche Molltonleiter ab der leeren A-Saite.'],
      odeToJoy: ['Beethoven · Ode an die Freude', 'Achte auf die unterschiedlichen Schlüsse beider Phrasen.'],
      nightMusic: ['Mozart · Eine kleine Nachtmusik', 'Spiele das vereinfachte Anfangsmotiv und höre den Sprung zwischen G und D.'],
      sor60: ['Sor · Etüde Nr. 1, op. 60', 'Halte den Klang beim Saitenwechsel gleichmäßig und lass lange Töne ausklingen.'],
      openArpeggio: ['Em → Am: Arpeggio', 'Wechsle mit dem Daumen die Basssaite und spiele die drei dünnen Saiten mit i, m und a.'],
    },
    phrase: (a, b) => `Phrase ${a} von ${b}`, listen: 'Phrase anhören', tablature: 'Tabulatur', staff: 'Notensystem',
    fretFinger: 'Greifhand', pluckFinger: 'Zupfhand', open: 'Leersaite', next: 'Nächste Phrase', repeat: 'Phrase wiederholen',
    restart: 'Von vorn', restartOnMistake: 'Nach einem Fehler von vorn beginnen', restarted: 'Wieder am Anfang. Versuche es erneut.',
    visualPulse: 'Sichtbarer Puls', rehearsal: 'Der Puls hilft dir, im Takt zu bleiben. Geprüft werden die Töne.',
    demoError: 'Das Beispiel konnte nicht abgespielt werden. Versuche es erneut.',
  },
  fr: {
    steps: {
      scales: ['Gammes', 'Joue do majeur et la mineur sur une octave, en montant et en descendant. Alterne i et m.'],
      classicalMelodies: ['Mélodies classiques', 'Apprends des extraits de Beethoven et Mozart. Écoute chaque phrase puis joue-la à ton rythme.'],
      etudes: ['Études', 'Joue les quatre premières mesures de l’étude de Sor. Alterne index et majeur en changeant de corde.'],
    },
    pieces: {
      firstMelody: ['Première mélodie', 'Joue de gauche à droite, une note par temps.'],
      cMajor: ['Do majeur', 'Monte de do à l’octave puis redescends.'], aMinor: ['La mineur', 'Joue la gamme mineure naturelle à partir de la corde de la à vide.'],
      odeToJoy: ['Beethoven · Ode à la joie', 'Écoute la différence entre les deux fins de phrase.'],
      nightMusic: ['Mozart · Une petite musique de nuit', 'Joue le motif d’ouverture simplifié et écoute le saut entre sol et ré.'],
      sor60: ['Sor · Étude n° 1, op. 60', 'Garde un son régulier en changeant de corde et laisse résonner les notes longues.'],
      openArpeggio: ['Arpège Em → Am', 'Change de corde grave avec le pouce, puis joue les trois cordes aiguës avec i, m et a.'],
    },
    phrase: (a, b) => `Phrase ${a} sur ${b}`, listen: 'Écouter la phrase', tablature: 'Tablature', staff: 'Portée',
    fretFinger: 'Main sur le manche', pluckFinger: 'Main qui pince', open: 'Corde à vide', next: 'Phrase suivante', repeat: 'Répéter la phrase',
    restart: 'Reprendre au début', restartOnMistake: 'Reprendre au début après une erreur', restarted: 'Retour au début. Réessaie.',
    visualPulse: 'Pulsation visuelle', rehearsal: 'La pulsation aide à garder le tempo. L’exercice vérifie les notes.',
    demoError: 'Impossible de jouer l’exemple. Réessaie.',
  },
  es: {
    steps: {
      scales: ['Escalas', 'Toca do mayor y la menor una octava arriba y abajo. Alterna i y m con la mano que pulsa.'],
      classicalMelodies: ['Melodías clásicas', 'Aprende fragmentos de Beethoven y Mozart. Escucha cada frase y luego tócala a tu ritmo.'],
      etudes: ['Estudios', 'Toca los cuatro primeros compases del estudio de Sor. Alterna índice y medio al cambiar de cuerda.'],
    },
    pieces: {
      firstMelody: ['Primera melodía', 'Toca de izquierda a derecha, una nota por pulso.'],
      cMajor: ['Do mayor', 'Sube desde do hasta el siguiente do y baja.'], aMinor: ['La menor', 'Toca la escala menor natural desde la cuerda de la al aire.'],
      odeToJoy: ['Beethoven · Oda a la alegría', 'Escucha cómo cambian los finales de las dos frases.'],
      nightMusic: ['Mozart · Pequeña serenata nocturna', 'Toca el motivo inicial simplificado y escucha el salto entre sol y re.'],
      sor60: ['Sor · Estudio n.º 1, op. 60', 'Mantén un sonido uniforme al cambiar de cuerda y deja sonar las notas largas.'],
      openArpeggio: ['Arpegio Em → Am', 'Cambia de cuerda grave con el pulgar y toca las tres cuerdas agudas con i, m y a.'],
    },
    phrase: (a, b) => `Frase ${a} de ${b}`, listen: 'Escuchar la frase', tablature: 'Tablatura', staff: 'Pentagrama',
    fretFinger: 'Mano que pisa', pluckFinger: 'Mano que pulsa', open: 'Cuerda al aire', next: 'Siguiente frase', repeat: 'Repetir frase',
    restart: 'Volver al inicio', restartOnMistake: 'Volver al inicio tras un error', restarted: 'De nuevo al principio. Inténtalo otra vez.',
    visualPulse: 'Pulso visual', rehearsal: 'El pulso ayuda a mantener el tempo. El ejercicio verifica las notas.',
    demoError: 'No se pudo reproducir el ejemplo. Inténtalo de nuevo.',
  },
};
