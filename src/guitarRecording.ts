import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform } from 'react-native';
import { DEFAULT_A4, normalizeA4 } from './tuner';

type PitchEvent = { frequency: number; level?: number; failed?: boolean };
export const guitarRecorder = requireOptionalNativeModule<{
  start(): Promise<void>;
  startPractice?(): Promise<void>;
  setTarget(frequency: number): Promise<void>;
  stop(): Promise<void>;
  requestPermission(): Promise<boolean>;
  addListener(event: 'onPitch', callback: (event: PitchEvent) => void): { remove(): void };
}>('GuitarTuner');

export async function requestGuitarPermission() {
  if (Platform.OS === 'android') {
    return await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO) === PermissionsAndroid.RESULTS.GRANTED;
  }
  return !!await guitarRecorder?.requestPermission();
}

const calibrationKey = 'tuner-a4.v1';
let pendingCalibration: Promise<void> = Promise.resolve();

export async function loadCalibration() {
  await pendingCalibration;
  const raw = await AsyncStorage.getItem(calibrationKey);
  return normalizeA4(raw !== null && /^\d{3}$/.test(raw) ? Number(raw) : DEFAULT_A4);
}

export function saveCalibration(a4: number) {
  const operation = pendingCalibration.then(() => AsyncStorage.setItem(calibrationKey, String(a4)));
  pendingCalibration = operation.catch(() => {});
  return operation;
}
