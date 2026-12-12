import type { Language } from './music';

const en = {
  title: 'Progress backup', export: 'Export backup', import: 'Import backup',
  hint: 'Save a copy outside the app before you reinstall. The backup includes your streak and practice history.',
  exported: (file: string) => `Backup saved as ${file}.`,
  imported: (count: number) => `Import complete. Practice sessions added: ${count}.`,
  invalid: 'This file is not a supported Guitar Note Quest backup.',
  failed: 'Could not complete the backup or restore. Try again.',
};

export const progressBackupTranslations: Record<Language, typeof en> = {
  en,
  uk: {
    title: 'Резервна копія прогресу', export: 'Експортувати копію', import: 'Імпортувати копію',
    hint: 'Перед перевстановленням збережи копію поза застосунком. Копія містить історію та серію занять.',
    exported: file => `Копію збережено у файлі ${file}.`,
    imported: count => `Імпорт завершено. Додано занять: ${count}.`,
    invalid: 'Цей файл не є підтримуваною копією Guitar Note Quest.',
    failed: 'Не вдалося зберегти або відновити копію. Спробуй ще раз.',
  },
  de: {
    title: 'Lernfortschritt sichern', export: 'Sicherung exportieren', import: 'Sicherung importieren',
    hint: 'Speichere vor einer Neuinstallation eine Kopie außerhalb der App. Sie enthält den Übungsverlauf und deine Serie.',
    exported: file => `Sicherung als ${file} gespeichert.`,
    imported: count => `Import abgeschlossen. Hinzugefügte Übungen: ${count}.`,
    invalid: 'Diese Datei ist keine unterstützte Sicherung von Guitar Note Quest.',
    failed: 'Die Sicherung oder Wiederherstellung ist fehlgeschlagen. Versuche es erneut.',
  },
  fr: {
    title: 'Sauvegarde de la progression', export: 'Exporter la sauvegarde', import: 'Importer la sauvegarde',
    hint: 'Enregistre une copie hors de l’application avant de la réinstaller. Elle contient ton historique et ta série.',
    exported: file => `Sauvegarde enregistrée sous ${file}.`,
    imported: count => `Import terminé. Séances ajoutées : ${count}.`,
    invalid: 'Ce fichier n’est pas une sauvegarde Guitar Note Quest prise en charge.',
    failed: 'La sauvegarde ou la restauration a échoué. Réessaie.',
  },
  es: {
    title: 'Copia del progreso', export: 'Exportar copia', import: 'Importar copia',
    hint: 'Guarda una copia fuera de la aplicación antes de reinstalarla. Incluye el historial de práctica y tu racha.',
    exported: file => `Copia guardada como ${file}.`,
    imported: count => `Importación completada. Sesiones añadidas: ${count}.`,
    invalid: 'Este archivo no es una copia compatible de Guitar Note Quest.',
    failed: 'No se pudo guardar ni restaurar la copia. Inténtalo de nuevo.',
  },
};
