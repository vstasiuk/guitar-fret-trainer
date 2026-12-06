import type { ReminderDiagnostics } from "./nativeReminders.ts";

export type ReminderStatus =
  "disabled" | "checking" | "active" | "permission" | "quiet" | "scheduleError";

export function getReminderStatus(
  enabled: boolean,
  diagnostics: ReminderDiagnostics | undefined,
  scheduleError: boolean,
): ReminderStatus {
  if (!enabled) return "disabled";
  if (
    diagnostics &&
    (!diagnostics.allowed || diagnostics.channel === "blocked")
  )
    return "permission";
  if (diagnostics?.channel === "quiet") return "quiet";
  if (scheduleError) return "scheduleError";
  if (!diagnostics) return "checking";
  return diagnostics.scheduledCount > 0 ? "active" : "scheduleError";
}

// One recovery action at a time. A blocked channel cannot be fixed by
// requesting app-wide permission again.
export function reminderRecoveryAction(
  status: ReminderStatus,
  diagnostics: ReminderDiagnostics | undefined,
): "allow" | "settings" | "retry" | undefined {
  if (status === "permission")
    return diagnostics?.allowed === false && diagnostics.canAskAgain ? "allow" : "settings";
  if (status === "quiet") return "settings";
  if (status === "scheduleError") return "retry";
  return undefined;
}
