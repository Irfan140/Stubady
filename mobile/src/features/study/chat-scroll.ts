export const initialChatScroll = {
  viewportHeight: 0,
  contentHeight: 0,
  offset: 0,
  endOffset: 0,
  dragging: false,
  following: true,
  showJump: false,
};

export type ChatScrollChange = Partial<
  Pick<
    typeof initialChatScroll,
    "viewportHeight" | "contentHeight" | "offset" | "dragging"
  >
>;

export function updateChatScroll(
  current: typeof initialChatScroll,
  change: ChatScrollChange,
) {
  const { viewportHeight, contentHeight, dragging } = { ...current, ...change };
  const endOffset = Math.max(0, contentHeight - viewportHeight);
  const offset = Math.max(
    0,
    Math.min(change.offset ?? current.offset, endOffset),
  );
  const gap = endOffset - offset;

  // A taller viewport can reveal the latest reply without a scroll event.
  // Only an actual scroll towards older messages should interrupt following.
  const scrolledUp = change.offset !== undefined && offset < current.offset;
  const following =
    !dragging && (gap <= 36 || (current.following && !scrolledUp));
  return {
    viewportHeight,
    contentHeight,
    offset,
    endOffset,
    dragging,
    following,
    showJump: !following && gap > 80,
  };
}
