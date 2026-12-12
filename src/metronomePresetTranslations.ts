import type { Language } from './music';

const en = {
  title: 'Saved rhythms', save: 'Save', name: 'Rhythm name', cancel: 'Cancel',
  rename: 'Rename', remove: 'Delete', edit: 'Manage rhythm', error: 'Could not access saved rhythms.',
  retry: 'Try again', start: 'Play saved rhythm',
};
export const metronomePresetTranslations: Record<Language, typeof en> = {
  en,
  uk: { title: 'Збережені ритми', save: 'Зберегти', name: 'Назва ритму', cancel: 'Скасувати', rename: 'Перейменувати', remove: 'Видалити', edit: 'Керувати ритмом', error: 'Не вдалося отримати доступ до збережених ритмів.', retry: 'Спробувати ще раз', start: 'Увімкнути збережений ритм' },
  de: { title: 'Gespeicherte Rhythmen', save: 'Speichern', name: 'Name des Rhythmus', cancel: 'Abbrechen', rename: 'Umbenennen', remove: 'Löschen', edit: 'Rhythmus verwalten', error: 'Kein Zugriff auf gespeicherte Rhythmen.', retry: 'Erneut versuchen', start: 'Gespeicherten Rhythmus starten' },
  fr: { title: 'Rythmes enregistrés', save: 'Enregistrer', name: 'Nom du rythme', cancel: 'Annuler', rename: 'Renommer', remove: 'Supprimer', edit: 'Gérer le rythme', error: 'Impossible d’accéder aux rythmes enregistrés.', retry: 'Réessayer', start: 'Jouer le rythme enregistré' },
  es: { title: 'Ritmos guardados', save: 'Guardar', name: 'Nombre del ritmo', cancel: 'Cancelar', rename: 'Cambiar nombre', remove: 'Eliminar', edit: 'Gestionar ritmo', error: 'No se pudo acceder a los ritmos guardados.', retry: 'Reintentar', start: 'Reproducir ritmo guardado' },
};
