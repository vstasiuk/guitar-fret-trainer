import type { Language } from './music';
import type { MusicXmlIssue } from './musicXml';

type ImportText = {
  action: string;
  help: string;
  steps: string;
  format: string;
  limits: string;
  imported: string;
  saved: string;
  failed: string;
  errors: Record<MusicXmlIssue, string>;
};

export const musicXmlText: Record<Language, ImportText> = {
  uk: {
    action: 'Імпортувати MusicXML', help: 'Який файл підходить?',
    steps: 'У нотному редакторі експортуй партитуру як незапакований MusicXML (.musicxml) у UTF-8. Вибери файл у бібліотеці. Збережену мелодію шукай у «Мої мелодії».',
    format: 'Підготуй одну партію на одному нотному стані, по одній ноті за раз. Використовуй повні такти в одному розмірі (2/4, 3/4, 4/4 або 6/8), звичайні ноти від восьмої до цілої та восьмі, чверті й половинні з крапкою. Розпиши повтори. Акорди, паузи, ліги продовження, тріолі й форшлаги поки не підтримуються.',
    limits: 'До 128 тактів і 256 КБ на файл. Ноти мають вкладатися в діапазон 0–12 ладів стандартного строю. Застосунок підбирає таби, ділить мелодію на фрази по два такти й починає з 60 BPM. Темп можна змінити у вправі.',
    imported: 'Мої мелодії', saved: 'Мелодію збережено.', failed: 'Не вдалося відкрити або зберегти файл. Спробуй ще раз.',
    errors: {
      extension: 'Вибери незапакований файл .musicxml.', size: 'Файл має містити від 1 до 128 тактів і займати до 256 КБ.',
      xml: 'Не вдалося прочитати партитуру. Експортуй її як звичайний .musicxml (score-partwise).',
      arrangement: 'Потрібна одна мелодична лінія без акордів, пауз, ліг продовження, тріолей і записаних знаками повторів.',
      rhythm: 'Перевір розмір, повноту тактів і тривалості нот.',
      range: 'Одна або кілька нот виходять за діапазон 0–12 ладів стандартного строю.',
      libraryFull: 'Досягнуто ліміту пам’яті для імпортованих мелодій.',
    },
  },
  en: {
    action: 'Import MusicXML', help: 'Which files can I import?',
    steps: 'Export your score as uncompressed MusicXML (.musicxml) in UTF‑8. Pick the file here and find the saved piece under My melodies.',
    format: 'Use a single part on one staff, one note at a time. Use complete bars in a single meter (2/4, 3/4, 4/4 or 6/8), eighth to whole notes and compatible single-dotted values. Write out repeats. Chords, rests, ties, tuplets and grace notes are unsupported.',
    limits: 'Up to 128 bars and 256 KB per file. Notes must fit frets 0–12 in standard tuning. The app generates tabs, groups bars into two-bar phrases and starts at 60 BPM. Change tempo in the exercise.',
    imported: 'My melodies', saved: 'Melody saved.', failed: 'Could not open or save the file. Try again.',
    errors: {
      extension: 'Choose an uncompressed .musicxml file.', size: 'The file must have 1–128 bars and be at most 256 KB.',
      xml: 'Could not read the score. Export it as plain .musicxml (score-partwise).',
      arrangement: 'Use a single melodic line without chords, rests, ties, tuplets or repeat signs.',
      rhythm: 'Check the meter, complete bars and note durations.',
      range: 'Some notes are outside frets 0–12 in standard tuning.', libraryFull: 'The imported melody library has reached its storage limit.',
    },
  },
  de: {
    action: 'MusicXML importieren', help: 'Welche Dateien kann ich importieren?',
    steps: 'Exportiere die Partitur als unkomprimierte MusicXML-Datei (.musicxml) in UTF‑8. Wähle sie hier aus. Das Stück erscheint unter „Meine Melodien“.',
    format: 'Verwende eine einstimmige Partie auf einem Notensystem und vollständige Takte derselben Taktart (2/4, 3/4, 4/4 oder 6/8). Möglich sind Achtel- bis ganze Noten und passende einfach punktierte Werte. Schreibe Wiederholungen aus. Akkorde, Pausen, Haltebögen, N-tolen und Vorschläge werden nicht unterstützt.',
    limits: 'Bis zu 128 Takte und 256 KB pro Datei. Alle Noten müssen in Standardstimmung auf die Bünde 0–12 passen. Die App erstellt Tabs, gruppiert je zwei Takte und startet mit 60 BPM. Das Tempo lässt sich in der Übung ändern.',
    imported: 'Meine Melodien', saved: 'Melodie gespeichert.', failed: 'Datei konnte nicht geöffnet oder gespeichert werden. Versuche es erneut.',
    errors: {
      extension: 'Wähle eine unkomprimierte .musicxml-Datei.', size: 'Die Datei braucht 1–128 Takte und darf höchstens 256 KB groß sein.',
      xml: 'Partitur konnte nicht gelesen werden. Exportiere sie als .musicxml (score-partwise).',
      arrangement: 'Verwende eine Melodielinie ohne Akkorde, Pausen, Haltebögen, N-tolen oder Wiederholungszeichen.',
      rhythm: 'Prüfe Taktart, vollständige Takte und Notenwerte.',
      range: 'Einige Noten liegen außerhalb der Bünde 0–12 in Standardstimmung.', libraryFull: 'Die importierte Melodiensammlung hat ihr Speicherlimit erreicht.',
    },
  },
  fr: {
    action: 'Importer un MusicXML', help: 'Quels fichiers puis-je importer ?',
    steps: 'Exporte la partition en MusicXML non compressé (.musicxml) en UTF‑8. Sélectionne le fichier ici et retrouve le morceau dans « Mes mélodies ».',
    format: 'Utilise une partie monodique sur une portée, avec des mesures complètes dans une seule métrique (2/4, 3/4, 4/4 ou 6/8). De la croche à la ronde, avec valeurs pointées compatibles. Écris les reprises en entier. Accords, silences, liaisons de prolongation, divisions irrégulières et notes d’ornement ne sont pas pris en charge.',
    limits: 'Jusqu’à 128 mesures et 256 Ko par fichier. Les notes doivent être jouables sur les cases 0–12 en accordage standard. L’application génère les tablatures, groupe deux mesures par phrase et démarre à 60 BPM. Le tempo est réglable dans l’exercice.',
    imported: 'Mes mélodies', saved: 'Mélodie enregistrée.', failed: 'Impossible d’ouvrir ou d’enregistrer le fichier. Réessaie.',
    errors: {
      extension: 'Choisis un fichier .musicxml non compressé.', size: 'Le fichier doit contenir 1 à 128 mesures et peser au plus 256 Ko.',
      xml: 'Partition illisible. Exporte-la en .musicxml (score-partwise).',
      arrangement: 'Utilise une seule ligne mélodique sans accords, silences, liaisons, divisions irrégulières ni signes de reprise.',
      rhythm: 'Vérifie la métrique, les mesures complètes et les durées.',
      range: 'Certaines notes dépassent les cases 0–12 en accordage standard.', libraryFull: 'La bibliothèque des mélodies importées a atteint sa limite de stockage.',
    },
  },
  es: {
    action: 'Importar MusicXML', help: '¿Qué archivos puedo importar?',
    steps: 'Exporta la partitura como MusicXML sin comprimir (.musicxml) en UTF‑8. Elige el archivo aquí y encontrarás la pieza en «Mis melodías».',
    format: 'Usa una parte monódica en un pentagrama, con compases completos en un único compás (2/4, 3/4, 4/4 o 6/8). Se admiten notas de corchea a redonda y valores compatibles con un puntillo. Escribe las repeticiones completas. No se admiten acordes, silencios, ligaduras de prolongación, grupos irregulares ni notas de adorno.',
    limits: 'Hasta 128 compases y 256 KB por archivo. Las notas deben caber en los trastes 0–12 con afinación estándar. La aplicación genera tablaturas, agrupa dos compases por frase y comienza a 60 BPM. Puedes cambiar el tempo en el ejercicio.',
    imported: 'Mis melodías', saved: 'Melodía guardada.', failed: 'No se pudo abrir o guardar el archivo. Inténtalo de nuevo.',
    errors: {
      extension: 'Elige un archivo .musicxml sin comprimir.', size: 'El archivo debe contener entre 1 y 128 compases y ocupar hasta 256 KB.',
      xml: 'No se pudo leer la partitura. Expórtala como .musicxml (score-partwise).',
      arrangement: 'Usa una línea melódica sin acordes, silencios, ligaduras, grupos irregulares ni signos de repetición.',
      rhythm: 'Comprueba el compás, que todos estén completos y la duración de las notas.',
      range: 'Algunas notas quedan fuera de los trastes 0–12 con afinación estándar.', libraryFull: 'La biblioteca de melodías importadas ha alcanzado su límite de almacenamiento.',
    },
  },
};
