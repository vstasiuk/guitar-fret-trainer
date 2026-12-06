// The installed expo-notifications entry point imports all of these native
// modules. Checking only the scheduler would miss partially linked builds.
const commonModules = [
  "ExpoBadgeModule",
  "ExpoBackgroundNotificationTasksModule",
  "ExpoNotificationCategoriesModule",
  "ExpoNotificationPermissionsModule",
  "ExpoNotificationPresenter",
  "ExpoNotificationsEmitter",
  "ExpoNotificationsHandlerModule",
  "ExpoNotificationScheduler",
  "ExpoPushTokenManager",
  "NotificationsServerRegistrationModule",
];

export function hasReminderNativeModules(
  platform: string,
  expoGo: boolean,
  lookup: (name: string) => unknown,
): boolean {
  if (expoGo || (platform !== "ios" && platform !== "android")) return false;
  const modules = platform === "android"
    ? [...commonModules, "ExpoNotificationChannelManager", "ExpoNotificationChannelGroupManager"]
    : commonModules;
  try {
    return modules.every(name => Boolean(lookup(name)));
  } catch {
    return false;
  }
}
