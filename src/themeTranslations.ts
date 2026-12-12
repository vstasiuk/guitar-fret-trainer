import type { Language } from './music';

const en = { title: 'Appearance', system: 'System', light: 'Light', dark: 'Dark' };
export const themeTranslations: Record<Language, typeof en> = {
  en,
  uk: { title: 'Оформлення', system: 'Як у системі', light: 'Світла', dark: 'Темна' },
  de: { title: 'Erscheinungsbild', system: 'System', light: 'Hell', dark: 'Dunkel' },
  fr: { title: 'Apparence', system: 'Système', light: 'Clair', dark: 'Sombre' },
  es: { title: 'Apariencia', system: 'Sistema', light: 'Clara', dark: 'Oscura' },
};
