import { requireOptionalNativeModule } from 'expo';

const orientation = requireOptionalNativeModule<{
  setLandscape(landscape: boolean): Promise<void>;
}>('FretboardOrientation');

export const hasFretboardOrientation = Boolean(orientation);
export async function setFretboardLandscape(landscape: boolean) {
  await orientation?.setLandscape(landscape);
}
