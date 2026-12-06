// Expo SDK 58 IosAuthorizationStatus: authorized=2, provisional=3, ephemeral=4.
// Presentation choices (sound, banners, etc.) are not authorization failures.
export function isIosReminderAllowed(status: number): boolean {
  return status === 2 || status === 3 || status === 4;
}
