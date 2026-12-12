import type { useSources } from "./api";

export function getSourceProgress(sources: ReturnType<typeof useSources>) {
  const total = sources.items.length;
  const ready = sources.items.filter((item) => item.status === "ready").length;
  const failed = sources.items.filter(
    (item) => item.status === "failed",
  ).length;

  let detail = "Add your first source";
  if (sources.isPending)
    detail = sources.isPaused ? "Offline" : "Checking sources…";
  else if (sources.isError) detail = "Couldn't load sources";
  else if (total) {
    detail =
      ready === total
        ? `${total} ${total === 1 ? "source" : "sources"} ready`
        : `${ready} of ${total} ready`;
    if (failed) detail += ` · ${failed} failed`;
  }
  return { total, ready, failed, detail };
}
