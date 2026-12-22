import type { Language } from './music';

const en = {
  tracks: 'Tracks', newTrack: 'New track', edit: 'Edit', name: 'Track name', remove: 'Delete', cancel: 'Cancel', save: 'Save',
  loop: 'Loop track', block: 'Block', bars: 'Bars', addBlock: 'Add block', current: 'Current settings',
  source: 'Rhythm preset', replace: 'Change preset', up: 'Move up', down: 'Move down', ramp: 'Increase tempo automatically',
  every: 'Every N bars', step: 'Increase (BPM)', max: 'Maximum BPM', bpm: 'Starting BPM',
  invalid: 'Use whole numbers. Bars and interval must be positive. BPM must be 10–500 and the maximum must be at least the starting BPM.',
  retry: 'Retry', error: 'Could not load or save tracks.', presetError: 'Could not load saved presets.',
};

export const metronomeTrackTranslations: Record<Language, typeof en> = {
  en,
  uk: {
    tracks: 'Треки', newTrack: 'Новий трек', edit: 'Редагувати', name: 'Назва треку', remove: 'Видалити', cancel: 'Скасувати', save: 'Зберегти',
    loop: 'Зациклити трек', block: 'Блок', bars: 'Такти', addBlock: 'Додати блок', current: 'Поточні налаштування',
    source: 'Пресет ритму', replace: 'Змінити пресет', up: 'Вище', down: 'Нижче', ramp: 'Автоматично підвищувати темп',
    every: 'Кожні N тактів', step: 'Крок (BPM)', max: 'Максимум BPM', bpm: 'Початковий BPM',
    invalid: 'Введи цілі числа. Кількість тактів та інтервал мають бути додатними. Темп має бути від 10 до 500 BPM, а максимум — не нижчим за початковий темп.',
    retry: 'Повторити', error: 'Не вдалося завантажити або зберегти треки.', presetError: 'Не вдалося завантажити збережені пресети.',
  },
  de: {
    tracks: 'Tracks', newTrack: 'Neuer Track', edit: 'Bearbeiten', name: 'Trackname', remove: 'Löschen', cancel: 'Abbrechen', save: 'Speichern',
    loop: 'Track wiederholen', block: 'Abschnitt', bars: 'Takte', addBlock: 'Abschnitt hinzufügen', current: 'Aktuelle Einstellungen',
    source: 'Rhythmusvorlage', replace: 'Vorlage ändern', up: 'Nach oben', down: 'Nach unten', ramp: 'Tempo automatisch erhöhen',
    every: 'Alle N Takte', step: 'Schritt (BPM)', max: 'Maximale BPM', bpm: 'Start-BPM',
    invalid: 'Gib ganze Zahlen ein. Taktanzahl und Intervall müssen positiv sein. Das Tempo muss 10–500 BPM betragen und der Höchstwert darf nicht unter dem Starttempo liegen.',
    retry: 'Erneut versuchen', error: 'Tracks konnten nicht geladen oder gespeichert werden.', presetError: 'Gespeicherte Vorlagen konnten nicht geladen werden.',
  },
  fr: {
    tracks: 'Pistes', newTrack: 'Nouvelle piste', edit: 'Modifier', name: 'Nom de la piste', remove: 'Supprimer', cancel: 'Annuler', save: 'Enregistrer',
    loop: 'Lire la piste en boucle', block: 'Bloc', bars: 'Mesures', addBlock: 'Ajouter un bloc', current: 'Réglages actuels',
    source: 'Préréglage rythmique', replace: 'Changer le préréglage', up: 'Monter', down: 'Descendre', ramp: 'Accélérer automatiquement',
    every: 'Toutes les N mesures', step: 'Palier (BPM)', max: 'BPM maximal', bpm: 'BPM de départ',
    invalid: 'Saisis des nombres entiers. Le nombre de mesures et l’intervalle doivent être positifs. Le tempo doit être compris entre 10 et 500 BPM et le maximum doit être au moins égal au tempo de départ.',
    retry: 'Réessayer', error: 'Impossible de charger ou d’enregistrer les pistes.', presetError: 'Impossible de charger les préréglages enregistrés.',
  },
  es: {
    tracks: 'Pistas', newTrack: 'Nueva pista', edit: 'Editar', name: 'Nombre de la pista', remove: 'Eliminar', cancel: 'Cancelar', save: 'Guardar',
    loop: 'Repetir pista', block: 'Bloque', bars: 'Compases', addBlock: 'Añadir bloque', current: 'Ajustes actuales',
    source: 'Preajuste rítmico', replace: 'Cambiar preajuste', up: 'Subir', down: 'Bajar', ramp: 'Aumentar el tempo automáticamente',
    every: 'Cada N compases', step: 'Aumento (BPM)', max: 'BPM máximo', bpm: 'BPM inicial',
    invalid: 'Introduce números enteros. La cantidad de compases y el intervalo deben ser positivos. El tempo debe estar entre 10 y 500 BPM y el máximo no puede ser inferior al tempo inicial.',
    retry: 'Reintentar', error: 'No se pudieron cargar o guardar las pistas.', presetError: 'No se pudieron cargar los preajustes guardados.',
  },
};
