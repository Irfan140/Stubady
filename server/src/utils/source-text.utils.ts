import { CHUNK_OVERLAP, CHUNK_SIZE } from "../constants/sources.constants";

// PostgreSQL text cannot contain NUL. Keep adjacent words separate.
export const replaceNullBytes = (text: string): string =>
  text.replaceAll("\0", " ");

export const chunkText = (text: string): string[] => {
  const normalized = replaceNullBytes(text).replace(/\s+/g, " ").trim();
  if (!normalized) return [];

  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    const end = Math.min(start + CHUNK_SIZE, normalized.length);
    chunks.push(normalized.slice(start, end));
    if (end === normalized.length) break;
    start = end - CHUNK_OVERLAP;
  }
  return chunks;
};
