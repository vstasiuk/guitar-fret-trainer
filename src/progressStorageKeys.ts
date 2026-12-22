export const progressKeys = {
  practice: 'practice-history.v1:',
  learned: 'practice-learned.v1:',
  chords: 'chords.history.v1',
  rhythms: 'metronome-presets.v1',
  tracks: 'metronome-tracks.v1',
  chordPractice: 'chord-practice.v1',
  learningPath: 'learning-path.v1',
} as const;

export function isProgressKey(key: string) {
  return key.startsWith(progressKeys.practice) || key.startsWith(progressKeys.learned)
    || key === progressKeys.chords || key === progressKeys.rhythms || key === progressKeys.tracks || key === progressKeys.chordPractice
    || key === progressKeys.learningPath;
}
