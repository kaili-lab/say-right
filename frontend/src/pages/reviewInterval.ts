const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/**
 * Both times come from the server, so the label does not depend on the visitor's clock
 * and does not shrink while a card stays on screen.
 */
export function formatReviewInterval(previewedAt: string, nextDueAt: string): string {
  const intervalMs = Date.parse(nextDueAt) - Date.parse(previewedAt);
  return intervalMs < DAY_MS
    ? `${Math.round(intervalMs / MINUTE_MS)} 分钟后`
    : `${Math.round(intervalMs / DAY_MS)} 天后`;
}
