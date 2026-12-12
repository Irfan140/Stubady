import type { ActivityItem } from "./api";

export type ActivityFilter = "all" | ActivityItem["kind"];

export function groupActivity(
  items: ActivityItem[],
  filter: ActivityFilter,
  today: Date,
) {
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const groups = new Map<string, ActivityItem[]>();

  // The API feed is already newest first. Use local calendar days, including
  // when the clocks change and a day isn't exactly 24 hours long.
  for (const item of items) {
    if (filter !== "all" && filter !== item.kind) continue;
    const day = item.date?.toDateString() ?? "Earlier";
    const entries = groups.get(day);
    if (entries) entries.push(item);
    else groups.set(day, [item]);
  }

  return Array.from(groups, ([key, data]) => {
    const date = data[0]?.date;
    const title =
      key === today.toDateString()
        ? "Today"
        : key === yesterday.toDateString()
          ? "Yesterday"
          : (date?.toLocaleDateString(undefined, {
              day: "numeric",
              month: "long",
              year:
                date.getFullYear() === today.getFullYear()
                  ? undefined
                  : "numeric",
            }) ?? "Earlier");
    return { key, title, data };
  });
}

export function getSummaryPreview(content: string) {
  return content
    .trim()
    .replace(/^#{1,6}[ \t]+([^\n]+)\n+/, "$1 —\n")
    .replace(/^[ \t]*(?:#{1,6}|>|[-*+])[ \t]+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
