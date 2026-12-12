import { describe, expect, test } from "bun:test";

import { CHUNK_OVERLAP, CHUNK_SIZE } from "../src/constants/sources.constants";
import { createSourceSchema } from "../src/schemas/sources.schemas";
import { chunkText } from "../src/utils/source-text.utils";

describe("source text", () => {
  test("treats PDF null bytes as separators without losing Unicode text", () => {
    expect(chunkText("\0café\0\0細胞\n\0 🧬\0")).toEqual(["café 細胞 🧬"]);
    expect(chunkText(" \0\t\0\n")).toEqual([]);
  });

  test("normalises text before calculating chunk boundaries and overlap", () => {
    const prefix = "a".repeat(CHUNK_SIZE - 1);
    expect(chunkText(prefix + "\0\0\nbeta")).toEqual([
      prefix + " ",
      "a".repeat(CHUNK_OVERLAP - 1) + " beta",
    ]);
  });

  test("keeps note formatting and rejects notes with no usable text", () => {
    const note = { type: "note", studySetId: crypto.randomUUID() };
    expect(
      createSourceSchema.parse({ ...note, content: "a\0b\n\nc" }),
    ).toMatchObject({
      content: "a b\n\nc",
    });
    expect(
      createSourceSchema.safeParse({ ...note, content: "\0 \0" }).success,
    ).toBe(false);
  });
});
