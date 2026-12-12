import assert from "node:assert/strict";
import test from "node:test";

import { markdownTokens, webLink } from "../src/components/markdown.ts";
import { chatHistory } from "../src/features/study/chat-history.ts";

test("numbered projects keep their bold labels in live and saved answers", () => {
  const text = "1. **ResAge**: Research\n\n2. **Stubady**: Study";
  for (const streaming of [true, false]) {
    const [list] = markdownTokens(text, streaming);
    assert.equal(list.ordered, true);
    assert.deepEqual(
      list.items.map((item) => {
        const label = item.tokens[0].tokens[0];
        assert.equal(label.type, "strong");
        return label.text;
      }),
      ["ResAge", "Stubady"],
    );
  }
});

test("incomplete Markdown is repaired only for the stream", () => {
  assert.equal(markdownTokens("**", true).length, 0);
  for (const partial of ["**Stubady", "**Stubady*", "**Stubady**"]) {
    const [label] = markdownTokens(partial, true)[0].tokens;
    assert.equal(label.type, "strong");
    assert.equal(label.text, "Stubady");
  }
  assert.equal(markdownTokens("**literal")[0].text, "**literal");
  assert.equal(
    markdownTokens("Read [this](https://example", true)[0].text,
    "Read this",
  );
});

test("fenced code preserves Markdown punctuation while streaming", () => {
  const [code] = markdownTokens("```python\nx = 2 **", true);
  assert.equal(code.type, "code");
  assert.equal(code.text, "x = 2 **");
});

test("nested lists, headings, block quotes and tables produce distinct blocks", () => {
  const tokens = markdownTokens(
    "## Review\n\n- Main\n  - Detail\n\n> Tip\n\n| A | B |\n|---|---|\n| x | y |",
  );
  assert.deepEqual(
    tokens.filter((t) => t.type !== "space").map((t) => t.type),
    ["heading", "list", "blockquote", "table"],
  );
  const list = tokens.find((t) => t.type === "list");
  assert.equal(list.items[0].tokens.at(-1).type, "list");
});

test("only absolute HTTP and HTTPS links are actionable", () => {
  assert.equal(webLink("https://example.org/read"), "https://example.org/read");
  for (const href of [
    "file:///notes",
    "javascript:alert(1)",
    "mobile://account",
    "not a URL",
  ]) {
    assert.equal(webLink(href), null);
  }
});

const question = { id: "q", role: "user", content: "Explain this" };
const answer = { id: "a", role: "assistant", content: "Answer" };
const turn = { question, answer };
const saved = [
  { ...question, id: "1" },
  { ...answer, id: "2" },
];

test("a repeated question never replaces a different saved answer", () => {
  const other = [saved[0], { ...saved[1], content: "A different answer" }];
  assert.deepEqual(chatHistory(other, [turn]), other);
});

test("a partial or complete history refresh never duplicates the live answer", () => {
  const live = { ...answer, content: "", stream: {} };
  for (const server of [[], saved.slice(0, 1), saved]) {
    const rows = chatHistory(server, [{ question, answer: live }]);
    assert.deepEqual(rows, [question, live]);
    assert.equal(rows[1], live);
  }
});

test("the same question twice keeps both replies and their own passages", () => {
  const second = {
    afterId: "2",
    question: { ...question, id: "q2" },
    answer: { ...answer, id: "a2", passages: [{ id: "new" }] },
  };
  const echo = [
    { ...question, id: "3" },
    { ...answer, id: "4" },
  ];
  for (const server of [saved, [...saved, ...echo]]) {
    const rows = chatHistory(server, [turn, second]);
    assert.deepEqual(rows, [question, answer, second.question, second.answer]);
  }
});
