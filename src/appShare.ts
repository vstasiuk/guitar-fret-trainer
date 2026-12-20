import type { Language } from './music.ts';

type AppShareText = {
  share: string;
  copy: string;
  copied: string;
  shareError: string;
  copyError: string;
  message: string;
  hashtags: string;
};

export const appShareText: Record<Language, AppShareText> = {
  uk: {
    share: 'Поділитися застосунком',
    copy: 'Скопіювати запрошення',
    copied: 'Текст і посилання скопійовано',
    shareError: 'Не вдалося відкрити меню поширення.',
    copyError: 'Не вдалося скопіювати текст. Спробуй ще раз.',
    message: 'Хочеш швидше знаходити ноти на грифі? Спробуй Guitar Note Quest. Вчи ноти й акорди та тренуйся на екрані або зі своєю гітарою. 🎸',
    hashtags: '#гітара #вчусяграти',
  },
  en: {
    share: 'Share the app',
    copy: 'Copy invitation',
    copied: 'Text and link copied',
    shareError: 'Could not open the share menu.',
    copyError: 'Could not copy the text. Try again.',
    message: 'Want to find notes faster on the fretboard? Try Guitar Note Quest. Learn notes and chords, then practise on screen or with your guitar. 🎸',
    hashtags: '#guitar #learnguitar',
  },
  de: {
    share: 'App teilen',
    copy: 'Einladung kopieren',
    copied: 'Text und Link kopiert',
    shareError: 'Das Teilen-Menü konnte nicht geöffnet werden.',
    copyError: 'Der Text konnte nicht kopiert werden. Versuche es erneut.',
    message: 'Du möchtest Noten auf dem Griffbrett schneller finden? Probier Guitar Note Quest aus. Lerne Noten und Akkorde und übe am Bildschirm oder mit deiner Gitarre. 🎸',
    hashtags: '#Gitarre #GitarreLernen',
  },
  fr: {
    share: 'Partager l’application',
    copy: 'Copier l’invitation',
    copied: 'Texte et lien copiés',
    shareError: 'Impossible d’ouvrir le menu de partage.',
    copyError: 'Impossible de copier le texte. Réessaie.',
    message: 'Tu veux retrouver plus vite les notes sur le manche ? Essaie Guitar Note Quest. Apprends les notes et les accords, puis entraîne-toi à l’écran ou avec ta guitare. 🎸',
    hashtags: '#guitare #apprendrelaguitare',
  },
  es: {
    share: 'Compartir la aplicación',
    copy: 'Copiar invitación',
    copied: 'Texto y enlace copiados',
    shareError: 'No se pudo abrir el menú para compartir.',
    copyError: 'No se pudo copiar el texto. Inténtalo de nuevo.',
    message: '¿Quieres encontrar las notas del diapasón más rápido? Prueba Guitar Note Quest. Aprende notas y acordes y practica en pantalla o con tu guitarra. 🎸',
    hashtags: '#guitarra #aprenderguitarra',
  },
};

export function appShareMessage(
  language: Language,
  platform: 'ios' | 'android',
  { appStore, playStore }: { appStore: string; playStore: string },
) {
  const { message, hashtags } = appShareText[language];
  return [message, platform === 'ios' ? appStore : playStore, hashtags].join('\n\n');
}
