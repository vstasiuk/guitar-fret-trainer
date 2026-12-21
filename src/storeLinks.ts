import { Linking } from 'react-native';
import { expo as app } from '../app.json';

export const playStoreUrl = app.android.playStoreUrl;
export const appStoreUrl = app.ios.appStoreUrl;
export const appStoreId = appStoreUrl.split('/id')[1];
export const appBundleId = app.ios.bundleIdentifier;
export const playMarketUrl = 'market://details?id=' + app.android.package;

export function openStorePage(platform: 'ios' | 'android') {
  return platform === 'ios'
    ? Linking.openURL(appStoreUrl)
    : Linking.openURL(playMarketUrl).catch(() => Linking.openURL(playStoreUrl));
}
