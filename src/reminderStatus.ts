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
