import { marked, type Token } from "marked";
import remend, { isWithinCodeBlock } from "remend";

function streamingPreview(text: string) {
  const preview = remend(text, { linkMode: "text-only" });
  // An isolated opening delimiter may arrive a token before its first word.
  if (
    /(?:^|\s)(?:\*{1,3}|_{1,3}|~~)$/.test(preview) &&
    !isWithinCodeBlock(preview, preview.length - 1)
  ) {
    return preview.replace(/[*_~]+$/, "");
  }
  return preview;
}

// Repair only the temporary preview. Persisted text and code stay untouched.
export function markdownTokens(text: string, streaming = false): Token[] {
  try {
    const preview = streaming ? streamingPreview(text) : text;
    return marked.lexer(preview, { gfm: true });
  } catch {
    return [{ type: "text", raw: text, text }];
  }
}

export function webLink(href: string) {
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}
