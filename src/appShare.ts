import type { Language } from './music.ts';

type AppShareText = {
  share: string;
  shareError: string;
  message: string;
  hashtags: string;
};

export const appShareText: Record<Language, AppShareText> = {
  uk: {
    share: 'Поділитися застосунком',
    shareError: 'Не вдалося відкрити меню поширення.',
    message: 'Хочеш швидше знаходити ноти на грифі? Спробуй Guitar Note Quest. Вчи ноти й акорди та тренуйся на екрані або зі своєю гітарою. 🎸',
    hashtags: '#гітара #вчусяграти',
  },
  en: {
    share: 'Share the app',
    shareError: 'Could not open the share menu.',
    message: 'Want to find notes faster on the fretboard? Try Guitar Note Quest. Learn notes and chords, then practise on screen or with your guitar. 🎸',
    hashtags: '#guitar #learnguitar',
  },
  de: {
    share: 'App teilen',
    shareError: 'Das Teilen-Menü konnte nicht geöffnet werden.',
    message: 'Du möchtest Noten auf dem Griffbrett schneller finden? Probier Guitar Note Quest aus. Lerne Noten und Akkorde und übe am Bildschirm oder mit deiner Gitarre. 🎸',
    hashtags: '#Gitarre #GitarreLernen',
  },
  fr: {
    share: 'Partager l’application',
    shareError: 'Impossible d’ouvrir le menu de partage.',
    message: 'Tu veux retrouver plus vite les notes sur le manche ? Essaie Guitar Note Quest. Apprends les notes et les accords, puis entraîne-toi à l’écran ou avec ta guitare. 🎸',
    hashtags: '#guitare #apprendrelaguitare',
  },
  es: {
    share: 'Compartir la aplicación',
    shareError: 'No se pudo abrir el menú para compartir.',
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
