import { HelpDisclosure } from './HelpDisclosure';
import type { Language } from './music';

const rulesText = {
  uk: {
    title: 'Правила використання пісень',
    paragraphs: [
      'Натисни назву пісні, щоб відкрити текст і акорди.',
      'У каталозі «+» додає пісню до «Моїх пісень». Галочка «✓» показує, що пісню вже додано. Щоб прибрати її з добірки, натисни «✓» у каталозі або «×» у «Моїх піснях».',
      'Пісні та акордові підбори з каталогу Guitar Note Quest призначені лише для особистого використання та практики.',
    ],
  },
  en: {
    title: 'Song usage rules',
    paragraphs: [
      'Tap a song title to open its lyrics and chords.',
      'In the catalog, + adds a song to My songs. A check mark (✓) shows that it’s already there. To remove it from your list, tap ✓ in the catalog or × in My songs.',
      'Songs and chord sheets in the Guitar Note Quest catalog are for personal use and practice only.',
    ],
  },
  de: {
    title: 'Nutzungsregeln für Songs',
    paragraphs: [
      'Tippe auf einen Songtitel, um den Text und die Akkorde zu öffnen.',
      'Mit + fügst du einen Song aus dem Katalog zu „Meine Songs“ hinzu. Ein Häkchen (✓) zeigt, dass der Song bereits dort ist. Zum Entfernen tippe im Katalog auf ✓ oder unter „Meine Songs“ auf ×.',
      'Die Songs und Akkordblätter im Guitar Note Quest-Katalog sind ausschließlich für die persönliche Nutzung und zum Üben bestimmt.',
    ],
  },
  fr: {
    title: 'Règles d’utilisation des chansons',
    paragraphs: [
      'Appuie sur le titre d’une chanson pour ouvrir les paroles et les accords.',
      'Dans le catalogue, le bouton + ajoute la chanson à « Mes chansons ». La coche ✓ indique qu’elle y figure déjà. Pour la retirer de ta liste, appuie sur ✓ dans le catalogue ou sur × dans « Mes chansons ».',
      'Les chansons et grilles d’accords du catalogue Guitar Note Quest sont réservées à l’usage et à la pratique personnels.',
    ],
  },
  es: {
    title: 'Reglas de uso de las canciones',
    paragraphs: [
      'Toca el título de una canción para abrir la letra y los acordes.',
      'En el catálogo, + añade una canción a «Mis canciones». La marca ✓ indica que ya está en la lista. Para quitarla, toca ✓ en el catálogo o × en «Mis canciones».',
      'Las canciones y las hojas de acordes del catálogo de Guitar Note Quest son solo para uso personal y práctica.',
    ],
  },
} satisfies Record<Language, { title: string; paragraphs: string[] }>;

export function SongUseRules({ language }: { language: Language }) {
  return <HelpDisclosure {...rulesText[language]} />;
}
