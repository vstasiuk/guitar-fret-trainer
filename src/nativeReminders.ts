import { Linking, Platform } from "react-native";
import { isRunningInExpoGo, requireOptionalNativeModule } from "expo";
import { hasReminderNativeModules } from "./reminderNativeSupport";
import { isIosReminderAllowed } from "./iosReminderPermission";
import { REMINDER_TEST_ID, isOwnPracticeReminder, classifyTestReminderState } from "./reminderDiagnostics";
import { reminderText } from "./reminderTranslations";
import type { Settings } from "./music";
type Language = Settings["language"];
import {
  planNotificationRequests,
  STREAK_REMINDER_PREFIX,
  REMINDER_CHANNEL,
  REMINDER_PREFIX,
  type ReminderPreferences,
} from "./reminderPlan";


export const remindersSupported = () =>
  hasReminderNativeModules(Platform.OS, isRunningInExpoGo(), name => requireOptionalNativeModule(name));

// Check before evaluating expo-notifications: its top-level imports require
// native modules synchronously, including in older installed binaries.
async function native() {
  if (!remindersSupported()) throw new Error("Native notification modules are unavailable");
  return import("expo-notifications");
}
export { REMINDER_TEST_ID } from "./reminderDiagnostics";

export async function reminderPermission(language: Language, request = false) {
  if (!remindersSupported()) return false;
  const n = await native();
  if (Platform.OS === "android") {
    await n.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: reminderText[language].title,
      importance: n.AndroidImportance.HIGH,
      sound: "default",
    });
  }
  let permission = await n.getPermissionsAsync();
  const permitted = () =>
    Platform.OS === "ios" && permission.ios
      ? isIosReminderAllowed(permission.ios.status)
      : permission.granted;
  if (
    request &&
    !permitted() &&
    permission.canAskAgain &&
    (Platform.OS !== "ios" ||
      !permission.ios ||
      permission.ios.status === n.IosAuthorizationStatus.NOT_DETERMINED)
  ) {
    permission = await n.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  }
  return permitted();
}

let operations: Promise<unknown> = Promise.resolve();
export function reconcileReminders(
  preferences: ReminderPreferences,
  activityDates: readonly number[],
  language: Language,
) {
  const operation = operations.then(async () => {
    if (!remindersSupported()) return;
    const n = await native();
    configureReminderHandler(n);
    const allowed = (preferences.enabled || preferences.streakEnabled) && (await reminderPermission(language));
    const pending = await n.getAllScheduledNotificationsAsync();
    const existing = pending.filter((item) =>
      item.identifier.startsWith(REMINDER_PREFIX),
    );
    const reserved = pending.filter(
      (item) =>
        !item.identifier.startsWith(REMINDER_PREFIX) &&
        item.identifier !== REMINDER_TEST_ID,
    ).length;
    const now = new Date();
    const requests = allowed ? planNotificationRequests(preferences, now, activityDates, Math.max(0, 56 - reserved)) : [];
    const desired = new Map(requests.map(({ date, kind }) => {
      const t = reminderText[language];
      const title = kind === 'streak' ? t.streakTitle : t.notificationTitle;
      const body = kind === 'streak' ? t.streakBody : t.notificationBody;
      const identifier = (kind === 'streak' ? STREAK_REMINDER_PREFIX : REMINDER_PREFIX) + date.getTime();
      return [identifier, { date, title, body }] as const;
    }));
    for (const item of existing) {
      const target = desired.get(item.identifier);
      if (
        target &&
        item.content.title === target.title &&
        item.content.body === target.body
      ) {
        desired.delete(item.identifier);
      } else {
        await n.cancelScheduledNotificationAsync(item.identifier);
      }
    }
    for (const [identifier, item] of desired) {
      await n.scheduleNotificationAsync({
        identifier,
        content: {
          title: item.title,
          body: item.body,
          sound: "default",
          priority: n.AndroidNotificationPriority.HIGH,
          data: { practiceReminder: true },
        },
        trigger: {
          type: n.SchedulableTriggerInputTypes.DATE,
          date: item.date,
          channelId: REMINDER_CHANNEL,
        },
      });
    }
  });
  operations = operation.catch(() => undefined);
  return operation;
}

export type ReminderDiagnostics = {
  allowed: boolean;
  canAskAgain?: boolean;
  channel: "normal" | "quiet" | "blocked";
  scheduledCount: number;
  androidImportance?: string;
  ios?: {
    authorization: string;
    banners: boolean | null;
    sound: boolean | null;
    lockScreen: boolean | null;
    notificationCenter: boolean | null;
  };
  nextReminder?: Date;
  nextStreakReminder?: Date;
};

// The identifier records the date of the one-shot request. Only count actual
// pending requests returned by the native OS, never the hypothetical plan.
export async function getReminderDiagnostics(language: Language): Promise<ReminderDiagnostics> {
  const n = await native();
  const allowed = await reminderPermission(language);
  const channel =
    Platform.OS === "android"
      ? await n.getNotificationChannelAsync(REMINDER_CHANNEL)
      : null;
  const permission = await n.getPermissionsAsync();
  const ios = Platform.OS === "ios" ? permission.ios : undefined;
  const pending = await n.getAllScheduledNotificationsAsync();
  const now = Date.now();
  const dates = pending
    .filter((item) => item.identifier.startsWith(REMINDER_PREFIX))
    .map((item) => Number(item.identifier.slice(REMINDER_PREFIX.length)))
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > now)
    .sort((a, b) => a - b);
  const streakDates = pending
    .filter(item => item.identifier.startsWith(STREAK_REMINDER_PREFIX))
    .map(item => Number(item.identifier.slice(STREAK_REMINDER_PREFIX.length)))
    .filter(timestamp => Number.isFinite(timestamp) && timestamp > now)
    .sort((a, b) => a - b);
  return {
    allowed,
    canAskAgain: !allowed && permission.canAskAgain && (!ios || ios.status === n.IosAuthorizationStatus.NOT_DETERMINED),
    channel:
      channel?.importance === n.AndroidImportance.NONE
        ? "blocked"
        : channel &&
            (channel.importance < n.AndroidImportance.HIGH ||
              channel.sound === null)
          ? "quiet"
          : "normal",
    ios: ios
      ? {
          authorization: n.IosAuthorizationStatus[ios.status] ?? String(ios.status),
          banners: ios.allowsAlert,
          sound: ios.allowsSound,
          lockScreen: ios.allowsDisplayOnLockScreen,
          notificationCenter: ios.allowsDisplayInNotificationCenter,
        }
      : undefined,
    scheduledCount: dates.length,
    androidImportance: channel
      ? n.AndroidImportance[channel.importance]
      : undefined,
    nextReminder: dates.length ? new Date(dates[0]) : undefined,
    nextStreakReminder: streakDates.length ? new Date(streakDates[0]) : undefined,
  };
}

export async function sendTestReminder(language: Language): Promise<boolean> {
  if (!remindersSupported() || !(await reminderPermission(language, true))) return false;
  const n = await native();
  if (
    Platform.OS === "android" &&
    (await n.getNotificationChannelAsync(REMINDER_CHANNEL))?.importance ===
      n.AndroidImportance.NONE
  )
    return false;
  configureReminderHandler(n);
  // Keep the test outside the recurring schedule and avoid duplicate tests.
  await n.cancelScheduledNotificationAsync(REMINDER_TEST_ID);
  await n.dismissNotificationAsync(REMINDER_TEST_ID);
  await n.scheduleNotificationAsync({
    identifier: REMINDER_TEST_ID,
    content: {
      title: reminderText[language].testTitle,
      body: reminderText[language].testBody,
      sound: "default",
      priority: n.AndroidNotificationPriority.HIGH,
      data: { practiceReminder: true },
    },
    trigger: {
      type: n.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1,
      channelId: REMINDER_CHANNEL,
    },
  });
  return true;
}

export async function openReminderSystemSettings(language: Language) {
  if (Platform.OS === "ios") {
    const n = await native();
    const permission = await n.getPermissionsAsync();
    if (
      permission.ios?.status === n.IosAuthorizationStatus.NOT_DETERMINED &&
      permission.canAskAgain
    ) {
      await reminderPermission(language, true);
      return;
    }
    // Use Apple's public UIKit notification-settings URL, not a private Settings scheme.
    try {
      const settings = requireOptionalNativeModule<{ open(): Promise<boolean> }>(
        "ReminderSystemSettings",
      );
      if (await settings?.open()) return;
    } catch {
      // Fall back to the app's general settings if the deep link is unavailable.
    }
  }
  if (Platform.OS === "android") {
    if (!(await reminderPermission(language))) {
      await Linking.openSettings();
      return;
    }
    try {
      await Linking.sendIntent(
        "android.settings.CHANNEL_NOTIFICATION_SETTINGS",
        [
          {
            key: "android.provider.extra.APP_PACKAGE",
            value: "app.frettrainer.guitar",
          },
          { key: "android.provider.extra.CHANNEL_ID", value: REMINDER_CHANNEL },
        ],
      );
      return;
    } catch {
      /* Older devices may only support app-level settings. */
    }
  }
  await Linking.openSettings();
}

type NotificationsModule = typeof import("expo-notifications");

let foregroundHandlerConfigured = false;
function configureReminderHandler(n: NotificationsModule) {
  if (foregroundHandlerConfigured) return;
  n.setNotificationHandler({
    handleNotification: async (notification) => {
      const reminder = isOwnPracticeReminder(notification.request);
      return {
        shouldShowBanner: reminder,
        shouldShowList: reminder,
        shouldPlaySound: reminder,
        shouldSetBadge: false,
        priority: reminder ? n.AndroidNotificationPriority.HIGH : undefined,
      };
    },
  });
  foregroundHandlerConfigured = true;
}

export async function getTestReminderState(): Promise<"pending" | "presented" | "notFound"> {
  const n = await native();
  const [pending, presented] = await Promise.all([
    n.getAllScheduledNotificationsAsync(),
    n.getPresentedNotificationsAsync(),
  ]);
  return classifyTestReminderState(pending.map(item => item.identifier), presented.map(item => item.request.identifier));
}

export async function listenForReminderResponses(onOpen: () => void) {
  if (!remindersSupported()) return () => {};
  const n = await native();
  configureReminderHandler(n);
  const handle = (
    response: import("expo-notifications").NotificationResponse | null,
  ) => {
    if (!response || !isOwnPracticeReminder(response.notification.request))
      return;
    n.clearLastNotificationResponse();
    onOpen();
  };
  const subscription = n.addNotificationResponseReceivedListener(handle);
  handle(n.getLastNotificationResponse());
  return () => subscription.remove();
}
