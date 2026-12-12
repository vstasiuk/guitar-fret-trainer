import type { Language } from './music';

const en = {
  input: 'Answer method', touch: 'On screen', guitar: 'With guitar',
  setup: 'Before you play', setupHint: 'Tune your guitar so the app can recognize the notes you play.',
  tune: 'Tune guitar', begin: 'Start exercise', resume: 'Continue exercise', prompt: 'Play this note',
  listening: 'Pluck one string at a time. Mute it before playing the next note.',
  starting: 'Starting microphone…', denied: 'Allow microphone access in your device settings to play with your guitar.',
  error: 'Microphone stopped. Try again.', unavailable: 'Update to a native app build to play with your guitar.',
  retry: 'Try again', wrong: 'Different note. Try again.',
};
export const guitarPracticeTranslations: Record<Language, typeof en> = {
  en,
  uk: {
    input: 'Спосіб відповіді', touch: 'На екрані', guitar: 'З гітарою',
    setup: 'Перед грою', setupHint: 'Налаштуй гітару, щоб застосунок міг розпізнати зіграні ноти.',
    tune: 'Налаштувати гітару', begin: 'Почати вправу', resume: 'Продовжити вправу', prompt: 'Зіграй цю ноту',
    listening: 'Грай по одній струні. Приглуши її перед наступною нотою.',
    starting: 'Вмикаємо мікрофон…', denied: 'Дозволь доступ до мікрофона в налаштуваннях пристрою, щоб грати на гітарі.',
    error: 'Мікрофон перестав працювати. Спробуй ще раз.', unavailable: 'Для гри з гітарою потрібна оновлена нативна збірка застосунку.',
    retry: 'Спробувати ще раз', wrong: 'Звучить інша нота. Спробуй ще раз.',
  },
  de: {
    input: 'Antwortmethode', touch: 'Auf dem Bildschirm', guitar: 'Mit Gitarre',
    setup: 'Vor dem Spielen', setupHint: 'Stimme deine Gitarre, damit die App gespielte Noten erkennt.',
    tune: 'Gitarre stimmen', begin: 'Übung starten', resume: 'Übung fortsetzen', prompt: 'Spiele diese Note',
    listening: 'Schlage jeweils eine Saite an. Dämpfe sie vor der nächsten Note.',
    starting: 'Mikrofon wird gestartet…', denied: 'Erlaube den Mikrofonzugriff in den Geräteeinstellungen, um mit der Gitarre zu spielen.',
    error: 'Das Mikrofon wurde gestoppt. Versuche es erneut.', unavailable: 'Aktualisiere die native App-Version, um mit der Gitarre zu spielen.',
    retry: 'Erneut versuchen', wrong: 'Andere Note. Versuche es erneut.',
  },
  fr: {
    input: 'Mode de réponse', touch: 'À l’écran', guitar: 'Avec la guitare',
    setup: 'Avant de jouer', setupHint: 'Accorde ta guitare pour que l’application reconnaisse les notes jouées.',
    tune: 'Accorder la guitare', begin: 'Commencer l’exercice', resume: 'Continuer l’exercice', prompt: 'Joue cette note',
    listening: 'Joue une corde à la fois. Étouffe-la avant la note suivante.',
    starting: 'Activation du microphone…', denied: 'Autorise l’accès au microphone dans les réglages de l’appareil pour jouer avec ta guitare.',
    error: 'Le microphone s’est arrêté. Réessaie.', unavailable: 'Mets à jour la version native de l’application pour jouer avec ta guitare.',
    retry: 'Réessayer', wrong: 'Autre note. Réessaie.',
  },
  es: {
    input: 'Forma de responder', touch: 'En pantalla', guitar: 'Con guitarra',
    setup: 'Antes de tocar', setupHint: 'Afina tu guitarra para que la aplicación reconozca las notas que tocas.',
    tune: 'Afinar guitarra', begin: 'Empezar ejercicio', resume: 'Continuar ejercicio', prompt: 'Toca esta nota',
    listening: 'Pulsa una cuerda a la vez. Silénciala antes de tocar la siguiente nota.',
    starting: 'Activando el micrófono…', denied: 'Permite el acceso al micrófono en los ajustes del dispositivo para tocar con tu guitarra.',
    error: 'El micrófono se detuvo. Inténtalo de nuevo.', unavailable: 'Actualiza la versión nativa de la aplicación para tocar con tu guitarra.',
    retry: 'Reintentar', wrong: 'Suena otra nota. Inténtalo de nuevo.',
  },
};
