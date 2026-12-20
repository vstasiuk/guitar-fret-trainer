import { pentatonicText } from './pentatonicTranslations';
import { seventhText } from './seventhTranslations';
import { cagedText } from './cagedTranslations';
import { harmonyText } from './harmonyTranslations';
import { fingerNotationText } from './fingerNotationContent';
import { pathSequenceText } from './pathSequenceTranslations';
import type { Language } from './music';
import type { LearningStep } from './learningPath';

type PathText = {
  title: string; chapter: string; goal: string; begin: string; resume: string; review: string;
  progress: (done: number, total: number) => string;
  lessonProgress: (done: number, total: number) => string;
  nextUp: string; notCompleted: string; completed: string; finished: string; toMap: string;
  practice: string; check: string; retry: string; loading: string; storageError: string; match: string; matchBack: string; matchHint: string;
  listen: string; previewError: string;
  pulse: string; pulseReset: string; beat: string; chordSwitch: string; rhythmCheck: string;
  playChord: (chord: string) => string; chordString: (number: number) => string;
  staffHint: string; theoryGuide: string; practiceGuides: [string, string, string]; chordGoal: string;
  steps: Record<LearningStep, [title: string, lesson: string]>;
};

export const learningPathText: Record<Language, PathText> = {
  uk: {
    title: 'Шлях гітариста', chapter: 'Перші кроки', goal: 'Зіграй першу мелодію в ритмі. Можна почати без гітари.',
    begin: 'Почати', resume: 'Продовжити', review: 'Повторити', progress: (a, b) => `Пройдено ${a} з ${b} зупинок`,
    nextUp: 'Що далі', notCompleted: 'Ще не пройдено', lessonProgress: (done, total) => `Виконано завдань: ${done} з ${total}`, completed: 'Пройдено',
    finished: 'Ти зіграв свою першу мелодію. Тепер можеш повторити будь-який крок.',
    toMap: 'До карти', practice: 'Спробувати', check: 'Завершити крок', retry: 'Спробувати ще раз', loading: 'Завантажуємо карту…', storageError: 'Не вдалося завантажити або зберегти прогрес шляху.',
    listen: 'Прослухати ноту', previewError: 'Не вдалося відтворити ноту. Торкнися ще раз.', match: 'Знайди назву для', matchBack: 'Знайди літеру для', matchHint: 'Ця пара ще раз з’явиться наприкінці.',
    pulse: 'Торкнися в ритмі', pulseReset: 'Почни відлік знову. Залишай близько секунди між дотиками.',
    beat: 'Удар', chordSwitch: 'Обери наступний акорд', rhythmCheck: 'Увімкнути пульс',
    staffHint: 'Показати назву ноти', theoryGuide: 'Гітара, ноти, ритм, гами й акорди.',
    practiceGuides: ['Назви ноту, позначену на грифі.', 'Знайди задану ноту на вказаній струні.', 'Знайди всі позиції заданої ноти в обраному діапазоні.'],
    playChord: chord => `Зіграй ${chord}`, chordString: number => `Зіграй струну ${number}`,
    chordGoal: 'Спробуй чотири переходи поспіль без зупинки. Після кожного переходу перевір на слух, чи чисто звучать струни.',
    steps: {
      notes: ['Познайомся з нотами', 'У нот є звичні назви й літери. Торкнися кожної пари, щоб почути звук. Потім потренуйся впізнавати назву за літерою та літеру за назвою.'],
      strings: ['Струни й лади', 'Струна 1 найтонша, а 6 найтовстіша. Лад 0 означає відкриту струну. Знайди обидві відкриті струни й натисни перший лад найтоншої.'],
      rhythm: ['Відчуй пульс', 'Пульс — рівні удари, під які можна рахувати. При 60 BPM проходить одна секунда між ударами. Вистукай чотири рівні удари.'],
      frets: ['Перші ноти на грифі', 'На першій струні E (мі) звучить на ладу 0, F (фа) — на ладу 1, G (соль) — на ладу 3. Знайди ці ноти на грифі.'],
      staff: ['Прочитай три ноти', 'На нотному стані звук піднімається від лінії до проміжку й далі. Зістав три зображення нот із ладами 0, 1 та 3 першої струни.'],
      fingers: [fingerNotationText.uk.title, fingerNotationText.uk.pathIntro],
      ...pathSequenceText.uk.steps,
      harmony: [harmonyText.uk.title, harmonyText.uk.practiceIntro],
      caged: [cagedText.uk.title, cagedText.uk.practiceIntro],
      sevenths: [seventhText.uk.title, seventhText.uk.practiceIntro],
      pentatonic: [pentatonicText.uk.title, pentatonicText.uk.practiceIntro],
      chords: ['Перші акорди', 'Акорд — кілька нот, зіграних разом. На схемі ○ позначає відкриту струну, × — струну, якої не торкаємося. Почни з Em і потренуй чотири переходи до Am і назад.'],
      melody: ['Зіграй першу мелодію', 'З’єднай знайомі ноти в коротку мелодію. Спершу зіграй у своєму темпі, а потім спробуй по одній ноті на удар метронома.'],
    },
  },
  en: {
    title: 'Guitar Path', chapter: 'First Steps', goal: 'Play your first melody in time. You can start without a guitar.',
    begin: 'Start', resume: 'Continue', review: 'Review', progress: (a, b) => `${a} of ${b} stops complete`,
    nextUp: 'Up next', notCompleted: 'Not completed yet', lessonProgress: (done, total) => `${done} of ${total} tasks complete`, completed: 'Complete', finished: 'You played your first melody. You can now revisit any step.',
    toMap: 'Back to the map', practice: 'Try it', check: 'Finish step', retry: 'Try again', loading: 'Loading the map…', storageError: 'Could not load or save your path progress.',
    listen: 'Listen to the note', previewError: 'Could not play the note. Tap again to retry.', match: 'Find the name for', matchBack: 'Find the letter for', matchHint: 'You’ll see this pair again at the end.',
    pulse: 'Tap the beat', pulseReset: 'Count again. Leave about one second between taps.', beat: 'Beat',
    chordSwitch: 'Choose the next chord', rhythmCheck: 'Start the pulse', staffHint: 'Show the note name', theoryGuide: 'Guitar, notation, rhythm, scales and chords.',
    practiceGuides: ['Name the note shown on the fretboard.', 'Find the given note on the indicated string.', 'Find all positions of the given note in the selected range.'],
    playChord: chord => `Play ${chord}`, chordString: number => `Pluck string ${number}`,
    chordGoal: 'Try four changes without stopping. Listen for a clear sound from each string after you switch.',
    steps: {
      notes: ['Meet the notes', 'Notes have letter names and solfège syllables. Tap each pair to hear its sound, then practise matching letters and syllables both ways.'],
      strings: ['Strings and frets', 'String 1 is the thinnest and string 6 is the thickest. Fret 0 is an open string. Find both open strings, then tap the first fret on the thinnest string.'],
      rhythm: ['Feel the pulse', 'A pulse is a series of even beats you can count along to. At 60 BPM there’s one second between beats. Tap four even beats.'],
      frets: ['Find your first notes', 'On string 1, E is at fret 0, F at fret 1 and G at fret 3. Find each note on the fretboard.'],
      staff: ['Read three notes', 'Higher notes move upwards from line to space and on to the next line. Match the three written notes to frets 0, 1 and 3 on string 1.'],
      fingers: [fingerNotationText.en.title, fingerNotationText.en.pathIntro],
      ...pathSequenceText.en.steps,
      harmony: [harmonyText.en.title, harmonyText.en.practiceIntro],
      caged: [cagedText.en.title, cagedText.en.practiceIntro],
      sevenths: [seventhText.en.title, seventhText.en.practiceIntro],
      pentatonic: [pentatonicText.en.title, pentatonicText.en.practiceIntro],
      chords: ['Play your first chords', 'A chord combines several notes. On the diagram, ○ means play the open string and × means skip that string. Start on Em and practise four changes to Am and back.'],
      melody: ['Play your first melody', 'Put familiar notes together into a short melody. Play it at your own pace, then try one note per metronome beat.'],
    },
  },
  de: {
    title: 'Gitarren-Lernpfad', chapter: 'Erste Schritte', goal: 'Spiele deine erste Melodie im Takt. Du kannst ohne Gitarre anfangen.',
    begin: 'Starten', resume: 'Fortsetzen', review: 'Wiederholen', progress: (a, b) => `${a} von ${b} Stationen abgeschlossen`,
    nextUp: 'Als Nächstes', notCompleted: 'Noch nicht abgeschlossen', lessonProgress: (done, total) => `${done} von ${total} Aufgaben erledigt`, completed: 'Abgeschlossen', finished: 'Du hast deine erste Melodie gespielt und kannst jede Station wiederholen.',
    toMap: 'Zur Karte', practice: 'Ausprobieren', check: 'Schritt abschließen', retry: 'Erneut versuchen', loading: 'Karte wird geladen…', storageError: 'Der Fortschritt konnte nicht geladen oder gespeichert werden.',
    listen: 'Note anhören', previewError: 'Die Note konnte nicht abgespielt werden. Tippe erneut.', match: 'Finde die Silbe für', matchBack: 'Finde den Buchstaben für', matchHint: 'Dieses Paar kommt am Ende noch einmal.',
    pulse: 'Tippe den Puls', pulseReset: 'Beginne erneut und lass etwa eine Sekunde zwischen den Schlägen.', beat: 'Schlag',
    chordSwitch: 'Wähle den nächsten Akkord', rhythmCheck: 'Puls starten', staffHint: 'Notennamen anzeigen', theoryGuide: 'Gitarre, Noten, Rhythmus, Tonleitern und Akkorde.',
    practiceGuides: ['Benenne die Note auf dem Griffbrett.', 'Finde die Note auf der angegebenen Saite.', 'Finde alle Positionen der Note im gewählten Bundbereich.'],
    playChord: chord => `Spiele ${chord}`, chordString: number => `Schlage Saite ${number} an`,
    chordGoal: 'Wechsle viermal ohne Pause. Prüfe nach jedem Wechsel, ob die Saiten sauber klingen.',
    steps: {
      notes: ['Lerne die Noten kennen', 'Noten haben Buchstaben und Solmisationssilben. Tippe auf die Paare, um sie zu hören. Ordne dann Buchstaben und Silben in beide Richtungen zu.'],
      strings: ['Saiten und Bünde', 'Saite 1 ist am dünnsten, Saite 6 am dicksten. Bund 0 bedeutet Leersaite. Finde beide Leersaiten und dann Bund 1 auf der dünnsten Saite.'],
      rhythm: ['Spüre den Puls', 'Ein Puls besteht aus gleichmäßigen Schlägen. Bei 60 BPM liegt eine Sekunde zwischen den Schlägen. Tippe vier gleichmäßige Schläge.'],
      frets: ['Finde erste Noten', 'Auf Saite 1 liegt E bei Bund 0, F bei Bund 1 und G bei Bund 3. Finde diese Noten.'],
      staff: ['Lies drei Noten', 'Höhere Noten wandern von Linie zu Zwischenraum nach oben. Ordne drei Noten den Bünden 0, 1 und 3 auf Saite 1 zu.'],
      fingers: [fingerNotationText.de.title, fingerNotationText.de.pathIntro],
      ...pathSequenceText.de.steps,
      harmony: [harmonyText.de.title, harmonyText.de.practiceIntro],
      caged: [cagedText.de.title, cagedText.de.practiceIntro],
      sevenths: [seventhText.de.title, seventhText.de.practiceIntro],
      pentatonic: [pentatonicText.de.title, pentatonicText.de.practiceIntro],
      chords: ['Erste Akkorde', 'Ein Akkord besteht aus mehreren Noten. Im Diagramm steht ○ für eine Leersaite und × für eine ausgelassene Saite. Beginne mit Em und wechsle viermal zwischen Em und Am.'],
      melody: ['Spiele eine Melodie', 'Verbinde die bekannten Noten zu einer kurzen Melodie. Spiele zuerst in deinem Tempo und dann eine Note pro Metronomschlag.'],
    },
  },
  fr: {
    title: 'Parcours guitare', chapter: 'Premiers pas', goal: 'Joue ta première mélodie en rythme. Tu peux commencer sans guitare.',
    begin: 'Commencer', resume: 'Continuer', review: 'Revoir', progress: (a, b) => `${a} étapes sur ${b} terminées`,
    nextUp: 'À suivre', notCompleted: 'Pas encore terminée', lessonProgress: (done, total) => `${done} tâches sur ${total} terminées`, completed: 'Terminée', finished: 'Tu as joué ta première mélodie. Tu peux revoir chaque étape.',
    toMap: 'Retour au parcours', practice: 'Essayer', check: 'Terminer l’étape', retry: 'Réessayer', loading: 'Chargement du parcours…', storageError: 'Impossible de charger ou d’enregistrer ta progression.',
    listen: 'Écouter la note', previewError: 'Impossible de jouer la note. Touche à nouveau.', match: 'Trouve le nom correspondant à', matchBack: 'Trouve la lettre correspondant à', matchHint: 'Tu reverras cette paire à la fin.',
    pulse: 'Tape la pulsation', pulseReset: 'Recommence en laissant environ une seconde entre les frappes.', beat: 'Temps',
    chordSwitch: 'Choisis l’accord suivant', rhythmCheck: 'Lancer la pulsation', staffHint: 'Afficher le nom de la note', theoryGuide: 'Guitare, notation, rythme, gammes et accords.',
    practiceGuides: ['Nomme la note affichée sur le manche.', 'Trouve la note sur la corde indiquée.', 'Trouve toutes les positions de cette note dans la zone choisie.'],
    playChord: chord => `Joue ${chord}`, chordString: number => `Pince la corde ${number}`,
    chordGoal: 'Essaie quatre changements sans t’arrêter. Vérifie à l’oreille que les cordes sonnent clairement.',
    steps: {
      notes: ['Découvre les notes', 'Les notes ont un nom et une lettre. Touche chaque paire pour écouter, puis associe les lettres et les noms dans les deux sens.'],
      strings: ['Cordes et cases', 'La corde 1 est la plus fine et la 6 la plus grosse. La case 0 correspond à la corde à vide. Trouve les deux cordes à vide, puis la première case de la corde la plus fine.'],
      rhythm: ['Sens la pulsation', 'La pulsation est une suite de temps réguliers. À 60 BPM, une seconde sépare deux temps. Tape quatre temps réguliers.'],
      frets: ['Premières notes sur le manche', 'Sur la corde 1, E (mi) est en case 0, F (fa) en case 1 et G (sol) en case 3. Retrouve ces notes.'],
      staff: ['Lis trois notes', 'Une note plus aiguë monte de la ligne à l’interligne. Associe les trois notes sur la portée aux cases 0, 1 et 3 de la corde 1.'],
      fingers: [fingerNotationText.fr.title, fingerNotationText.fr.pathIntro],
      ...pathSequenceText.fr.steps,
      harmony: [harmonyText.fr.title, harmonyText.fr.practiceIntro],
      caged: [cagedText.fr.title, cagedText.fr.practiceIntro],
      sevenths: [seventhText.fr.title, seventhText.fr.practiceIntro],
      pentatonic: [pentatonicText.fr.title, pentatonicText.fr.practiceIntro],
      chords: ['Premiers accords', 'Un accord réunit plusieurs notes. Sur le schéma, ○ indique une corde à vide et × une corde à éviter. Commence par Em et alterne quatre fois avec Am.'],
      melody: ['Joue ta première mélodie', 'Enchaîne les notes apprises. Joue d’abord à ton rythme, puis essaie une note par temps du métronome.'],
    },
  },
  es: {
    title: 'Ruta de guitarra', chapter: 'Primeros pasos', goal: 'Toca tu primera melodía a tempo. Puedes empezar sin guitarra.',
    begin: 'Empezar', resume: 'Continuar', review: 'Repasar', progress: (a, b) => `${a} de ${b} etapas completadas`,
    nextUp: 'Siguiente paso', notCompleted: 'Aún sin completar', lessonProgress: (done, total) => `${done} de ${total} tareas completadas`, completed: 'Completada', finished: 'Has tocado tu primera melodía. Ahora puedes repasar cualquier paso.',
    toMap: 'Volver al mapa', practice: 'Practicar', check: 'Terminar paso', retry: 'Reintentar', loading: 'Cargando el mapa…', storageError: 'No se pudo cargar o guardar tu progreso en la ruta.',
    listen: 'Escuchar la nota', previewError: 'No se pudo reproducir la nota. Toca de nuevo.', match: 'Encuentra el nombre de', matchBack: 'Encuentra la letra de', matchHint: 'Volverás a ver esta pareja al final.',
    pulse: 'Marca el pulso', pulseReset: 'Empieza de nuevo dejando cerca de un segundo entre toques.', beat: 'Pulso',
    chordSwitch: 'Elige el siguiente acorde', rhythmCheck: 'Iniciar pulso', staffHint: 'Mostrar el nombre de la nota', theoryGuide: 'Guitarra, notación, ritmo, escalas y acordes.',
    practiceGuides: ['Nombra la nota señalada en el diapasón.', 'Encuentra la nota en la cuerda indicada.', 'Encuentra todas las posiciones de la nota en el rango elegido.'],
    playChord: chord => `Toca ${chord}`, chordString: number => `Pulsa la cuerda ${number}`,
    chordGoal: 'Intenta cuatro cambios sin parar. Tras cada cambio, escucha si las cuerdas suenan limpias.',
    steps: {
      notes: ['Conoce las notas', 'Las notas tienen nombre y letra. Toca cada pareja para escucharla y después relaciona nombres y letras en ambos sentidos.'],
      strings: ['Cuerdas y trastes', 'La cuerda 1 es la más fina y la 6 la más gruesa. El traste 0 significa cuerda al aire. Encuentra ambas cuerdas al aire y luego el traste 1 en la más fina.'],
      rhythm: ['Siente el pulso', 'El pulso son golpes regulares que puedes contar. A 60 BPM pasa un segundo entre golpes. Marca cuatro pulsos regulares.'],
      frets: ['Primeras notas en el diapasón', 'En la cuerda 1, E (mi) está en el traste 0, F (fa) en el 1 y G (sol) en el 3. Encuentra las tres notas.'],
      staff: ['Lee tres notas', 'Las notas más agudas suben de una línea al espacio siguiente. Relaciona tres notas escritas con los trastes 0, 1 y 3 de la cuerda 1.'],
      fingers: [fingerNotationText.es.title, fingerNotationText.es.pathIntro],
      ...pathSequenceText.es.steps,
      harmony: [harmonyText.es.title, harmonyText.es.practiceIntro],
      caged: [cagedText.es.title, cagedText.es.practiceIntro],
      sevenths: [seventhText.es.title, seventhText.es.practiceIntro],
      pentatonic: [pentatonicText.es.title, pentatonicText.es.practiceIntro],
      chords: ['Primeros acordes', 'Un acorde combina varias notas. En el dibujo, ○ es una cuerda al aire y × una cuerda que no se toca. Empieza en Em y alterna con Am cuatro veces.'],
      melody: ['Toca tu primera melodía', 'Reúne las notas conocidas para tocar una melodía corta. Empieza a tu ritmo y luego intenta tocar una nota por pulso.'],
    },
  },
};
