import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import { version } from '../package.json';
import { checkAppStoreUpdate } from './appStoreUpdates';
import * as StoreReview from 'expo-store-review';
import { appBundleId, appStoreId, appStoreUrl, playMarketUrl, playStoreUrl } from './storeLinks';
import { canRequestReview } from './reviewPolicy';
import type { ReviewHistory } from './reviewPolicy';

const historyKey = 'store-review.v1';
let pending = Promise.resolve();

function withHistory(action: (history: ReviewHistory) => Promise<void>) {
  pending = pending.then(async () => {
    const raw = await AsyncStorage.getItem(historyKey);
    const history: ReviewHistory = raw === null ? { attempts: 0, completed: 0, lastVisit: 0 } : JSON.parse(raw);
    if ([history.attempts, history.completed, history.lastVisit].every(n => Number.isSafeInteger(n) && n >= 0)) {
      await action(history);
    }
  }).catch(() => undefined);
  return pending;
}

function save(history: ReviewHistory) {
  return AsyncStorage.setItem(historyKey, JSON.stringify(history));
}

export async function openReviewPage() {
  if (Platform.OS === 'ios') {
    const status = await checkAppStoreUpdate(version, appStoreId, appBundleId, getLocales()[0]?.regionCode ?? null);
    if (status === 'unpublished') return 'unpublished';
    await Linking.openURL(appStoreUrl + '?action=write-review');
  } else {
    await Linking.openURL(playMarketUrl).catch(() => Linking.openURL(playStoreUrl));
  }
  await withHistory(history => save({ ...history, completed: 0, lastVisit: Date.now() }));
  return 'opened';
}

export function recordFinishedExercise(canPrompt: () => boolean) {
  return withHistory(async history => {
    history.completed++;
    await save(history);
    if (!canRequestReview(history, Date.now()) || !canPrompt() || !await StoreReview.isAvailableAsync() || !canPrompt()) return;
    await save({ attempts: history.attempts + 1, completed: 0, lastVisit: Date.now() });
    if (canPrompt()) await StoreReview.requestReview();
    else await save(history);
  });
}
