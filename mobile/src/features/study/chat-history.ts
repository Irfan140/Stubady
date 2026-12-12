import type { StoreApi } from "zustand";

import type { ChatSource, Message } from "./types";

export type ChatRow = Message & {
  stream?: StoreApi<string>;
  passages?: ChatSource[];
};

export type LocalTurn = {
  afterId?: string;
  question: ChatRow;
  answer: ChatRow;
};

// Keep the same row keys from the first token through the server echo. Matching
// only after the previous message lets people ask the same question twice.
export function chatHistory(history: Message[], turns: LocalTurn[]): ChatRow[] {
  if (!turns.length) return history;
  const rows: ChatRow[] = [...history];
  const positions = new Map(history.map((item, index) => [item.id, index]));
  let next = 0;
  for (const { afterId, question, answer } of turns) {
    const anchor = afterId ? positions.get(afterId) : -1;
    if (anchor === undefined) continue;
    const index = Math.max(anchor + 1, next);
    const prompt = history[index];
    const reply = history[index + 1];
    if (!prompt) {
      rows.push(question, answer);
      continue;
    }
    if (prompt.role !== "user" || prompt.content !== question.content) continue;
    if (
      reply &&
      (reply.role !== "assistant" ||
        (!answer.stream && reply.content !== answer.content))
    )
      continue;
    rows[index] = question;
    if (!reply) rows.push(answer);
    else rows[index + 1] = answer;
    next = index + 2;
  }
  return rows;
}
