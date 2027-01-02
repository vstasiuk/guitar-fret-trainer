import type { LearningStep } from './learningPath.ts';
import type { Settings } from './music.ts';
import type { TheoryTopic } from './theory.ts';

export const starterSteps: ReadonlySet<LearningStep> = new Set(['notes', 'strings', 'rhythm', 'frets', 'staff']);
export const advancedTheory: ReadonlySet<TheoryTopic> = new Set([
  'octaves', 'bString', 'twelfth', 'octaveMarks', 'intervals', 'major', 'minor', 'pentatonic', 'sevenths', 'fifths', 'progression',
]);
export const starterLastFret = 5;

export function practiceSettingsForAccess(settings: Settings, fullAccess: boolean): Settings {
  if (fullAccess) return settings;
  return {
    ...settings,
    mode: 'basic',
    first: settings.first > starterLastFret ? 0 : settings.first,
    last: Math.min(settings.last, starterLastFret),
  };
}
