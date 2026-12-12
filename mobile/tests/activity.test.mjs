import assert from "node:assert/strict";
import test from "node:test";

import {
  getSummaryPreview,
  groupActivity,
} from "../src/features/study/activity.ts";
import { conversationSchema } from "../src/features/study/types.ts";

const today = new Date(2026, 0, 1, 12);
const chat = { kind: "chat", date: new Date(2026, 0, 1, 0, 1) };
const summary = { kind: "summary", date: new Date(2025, 11, 31, 23, 59) };
const deck = { kind: "deck", date: new Date(2025, 11, 31, 18) };

test("activity keeps feed order across local midnight and New Year", () => {
  const undated = { kind: "chat", date: null };
  const sections = groupActivity([chat, summary, deck, undated], "all", today);
  assert.deepEqual(
    sections.map(({ title, data }) => [title, data]),
    [
      ["Today", [chat]],
      ["Yesterday", [summary, deck]],
      ["Earlier", [undated]],
    ],
  );
});

test("filters hide days without matching activity", () => {
  const feed = [chat, summary, deck];
  for (const item of feed) {
    const sections = groupActivity(feed, item.kind, today);
    assert.equal(sections.length, 1);
    assert.deepEqual(sections[0].data, [item]);
  }
  assert.deepEqual(groupActivity([chat], "deck", today), []);
  assert.deepEqual(groupActivity([], "all", today), []);
});

test("summary previews keep headings separate and preserve hyphenated terms", () => {
  assert.equal(
    getSummaryPreview(
      "## Revision\n\n- **K-means** uses [clusters](https://example.com).",
    ),
    "Revision — K-means uses clusters.",
  );
});

test("chats accept saved previews, empty conversations and older API responses", () => {
  const conversation = { id: "c", study_set_id: "set" };
  for (const response of [
    conversation,
    { ...conversation, preview: null },
    { ...conversation, preview: "How does a neural network learn?" },
  ]) {
    assert.deepEqual(conversationSchema.parse(response), response);
  }
});
