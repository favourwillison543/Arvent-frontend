/** How long is left to answer a chargeback, in words. */
export function deadlineText(dueAt: string | null, now = new Date()): string {
  if (!dueAt) return "No deadline given: check now";
  const minutes = Math.round((new Date(dueAt).getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return "Deadline passed";
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h left` : `${Math.floor(hours / 24)} days left`;
}
