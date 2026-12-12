import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createStore } from "zustand";

import { ErrorState, LoadingState, TopBar } from "@/components/ui";
import {
  useMessages,
  useSendMessage,
  useSources,
  useStudySet,
} from "@/features/study/api";
import {
  chatHistory,
  type ChatRow,
  type LocalTurn,
} from "@/features/study/chat-history";
import {
  initialChatScroll,
  updateChatScroll,
  type ChatScrollChange,
} from "@/features/study/chat-scroll";
import { ChatMessage } from "@/features/study/components/chat-message";
import { hapticLight } from "@/lib/haptics";
import { useTheme } from "@/stores/theme-store";
import { radius, shadow, type, type Palette } from "@/theme";

const STARTERS = [
  "Summarize the key ideas in my sources",
  "Quiz me on the most important concepts",
  "What should I focus on for revision?",
];

function Composer({
  pending,
  onSend,
}: {
  pending: boolean;
  onSend: (message: string) => Promise<boolean>;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(Keyboard.isVisible());
  const insets = useSafeAreaInsets();
  const canSend = !!draft.trim() && !pending;
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const submit = async () => {
    if (!canSend) return;
    setDraft("");
    const sent = await onSend(draft.trim());
    if (!sent) setDraft((current) => current || draft);
  };

  return (
    <View
      style={[
        styles.composer,
        { paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 12) },
      ]}
    >
      <View style={[styles.inputBox, focused && styles.inputFocused]}>
        <TextInput
          multiline
          numberOfLines={Platform.OS === "web" ? 1 : undefined}
          accessibilityLabel="Message Stubady"
          placeholder="Ask about your sources…"
          placeholderTextColor={palette.muted}
          selectionColor={palette.primary}
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType="send"
          submitBehavior="submit"
          onSubmitEditing={submit}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={pending ? "Generating answer" : "Send message"}
          accessibilityState={{ disabled: !canSend, busy: pending }}
          disabled={!canSend}
          onPress={submit}
          style={({ pressed }) => [
            styles.sendButton,
            !canSend && styles.sendDisabled,
            pressed && canSend && styles.pressed,
          ]}
        >
          {pending ? (
            <ActivityIndicator size="small" color={palette.primary} />
          ) : (
            <SymbolView
              name={{ android: "arrow_upward", ios: "arrow.up" }}
              tintColor={canSend ? palette.primaryInk : palette.primary}
              size={22}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Conversation({ id, studySetId }: { id: string; studySetId: string }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const insets = useSafeAreaInsets();
  const messages = useMessages(id);
  const send = useSendMessage(id, studySetId);
  const set = useStudySet(studySetId);
  const sources = useSources(studySetId);
  const [turns, setTurns] = useState<LocalTurn[]>([]);
  const sending = useRef(false);
  const rows = useMemo(
    () => chatHistory(messages.items, turns),
    [messages.items, turns],
  );
  const list = useRef<FlatList<ChatRow>>(null);
  const scroll = useRef(initialChatScroll);
  const frame = useRef<number | null>(null);
  const [showJump, setShowJump] = useState(false);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    },
    [],
  );

  const updatePosition = (change: ChatScrollChange) => {
    const next = updateChatScroll(scroll.current, change);
    if (next.showJump !== scroll.current.showJump) setShowJump(next.showJump);
    scroll.current = next;
  };

  const resize = (
    size: { viewportHeight: number } | { contentHeight: number },
  ) => {
    updatePosition(size);
    if (!rows.length || !scroll.current.following || frame.current !== null)
      return;
    // Use the final measurements if the keyboard and list resize in the same frame.
    const animated = "contentHeight" in size && send.isPending;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const { following, viewportHeight, endOffset } = scroll.current;
      if (following && viewportHeight > 0)
        list.current?.scrollToOffset({ offset: endOffset, animated });
    });
  };

  const jumpToLatest = () => {
    scroll.current = {
      ...scroll.current,
      following: true,
      dragging: false,
      showJump: false,
    };
    setShowJump(false);
    list.current?.scrollToOffset({
      offset: scroll.current.endOffset,
      animated: true,
    });
  };

  const submit = async (message: string) => {
    if (sending.current || !message) return false;
    sending.current = true;
    hapticLight();
    jumpToLatest();
    const createdAt = new Date();
    const key = createdAt.getTime();
    const stream = createStore<string>(() => "");
    const turn: LocalTurn = {
      afterId: messages.items.at(-1)?.id,
      question: {
        id: `question-${key}`,
        role: "user",
        content: message,
        createdAt,
      },
      answer: {
        id: `answer-${key}`,
        role: "assistant",
        content: "",
        stream,
        createdAt,
      },
    };
    setTurns((current) => [...current, turn]);
    try {
      const result = await send.mutateAsync({
        message,
        onText: stream.setState,
      });
      setTurns((current) =>
        current.map((item) =>
          item === turn
            ? {
                ...turn,
                answer: {
                  ...turn.answer,
                  content: result.reply,
                  passages: result.sources,
                  stream: undefined,
                },
              }
            : item,
        ),
      );
      return true;
    } catch {
      setTurns((current) => current.filter((item) => item !== turn));
      return false;
    } finally {
      sending.current = false;
    }
  };

  if (messages.isPending) return <LoadingState label="Loading conversation…" />;
  if (messages.isError && !rows.length)
    return (
      <ErrorState
        message={messages.error.message}
        onRetry={() => void messages.refetch()}
      />
    );

  const ready = sources.items.filter((s) => s.status === "ready").length;
  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <TopBar
          title={set.data?.title ?? "Study chat"}
          subtitle={
            ready
              ? `${ready} ${ready === 1 ? "source" : "sources"} ready`
              : undefined
          }
          onBack={() =>
            studySetId
              ? router.replace({
                  pathname: "/(app)/study-set/[id]",
                  params: { id: studySetId },
                })
              : router.back()
          }
        />
      </View>
      <View
        style={styles.thread}
        onLayout={({ nativeEvent }) =>
          resize({ viewportHeight: nativeEvent.layout.height })
        }
      >
        <FlatList
          ref={list}
          data={rows}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatMessage item={item} />}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="never"
          initialNumToRender={20}
          windowSize={7}
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          onStartReached={() => {
            if (
              !scroll.current.following &&
              messages.hasNextPage &&
              !messages.isFetching
            )
              void messages.fetchNextPage();
          }}
          onStartReachedThreshold={0.4}
          onScrollBeginDrag={() => updatePosition({ dragging: true })}
          onScrollEndDrag={({ nativeEvent }) =>
            updatePosition({
              dragging: false,
              offset: nativeEvent.contentOffset.y,
            })
          }
          onScroll={({ nativeEvent }) =>
            updatePosition({ offset: nativeEvent.contentOffset.y })
          }
          scrollEventThrottle={32}
          onContentSizeChange={(_, contentHeight) => resize({ contentHeight })}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <SymbolView
                  name={{ android: "auto_awesome", ios: "sparkles" }}
                  tintColor={palette.primary}
                  size={30}
                />
              </View>
              <Text style={styles.emptyTitle}>Ask Stubady</Text>
              <Text style={styles.emptyText}>
                Ask a question about your study material or start with a
                suggestion.
              </Text>
              <View style={styles.starters}>
                {STARTERS.map((starter) => (
                  <Pressable
                    key={starter}
                    accessibilityRole="button"
                    disabled={send.isPending}
                    onPress={() => void submit(starter)}
                    style={({ pressed }) => [
                      styles.starter,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.starterText}>{starter}</Text>
                    <SymbolView
                      name={{ ios: "arrow.up.right", android: "north_east" }}
                      size={18}
                      tintColor={palette.primary}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          }
        />
        {showJump ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to latest message"
            onPress={jumpToLatest}
            style={({ pressed }) => [styles.jump, pressed && styles.pressed]}
          >
            <SymbolView
              name={{ ios: "arrow.down", android: "arrow_downward" }}
              tintColor={palette.ink}
              size={21}
            />
          </Pressable>
        ) : null}
      </View>
      {send.isError ? (
        <Text accessibilityRole="alert" selectable style={styles.error}>
          {send.error.message}
        </Text>
      ) : null}
      <Composer pending={send.isPending} onSend={submit} />
    </KeyboardAvoidingView>
  );
}

export default function Chat() {
  const { id, studySetId } = useLocalSearchParams<{
    id: string;
    studySetId: string;
  }>();
  return <Conversation key={id} id={id} studySetId={studySetId} />;
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: palette.surface, alignItems: "center" },
    header: {
      width: "100%",
      maxWidth: 720,
      paddingHorizontal: 16,
      paddingBottom: 10,
      borderBottomColor: palette.line,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    thread: { flex: 1, width: "100%", maxWidth: 720 },
    listContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 22,
      paddingBottom: 16,
      gap: 24,
    },
    jump: {
      alignSelf: "center",
      position: "absolute",
      bottom: 10,
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 22,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.line,
      ...shadow.raised,
    },
    empty: { alignItems: "center", paddingVertical: 30, gap: 10 },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.primarySoft,
      marginBottom: 6,
    },
    emptyTitle: { ...type.title, color: palette.ink },
    emptyText: {
      ...type.body,
      color: palette.muted,
      textAlign: "center",
      maxWidth: 280,
    },
    starters: { gap: 10, marginTop: 12, width: "100%", maxWidth: 440 },
    starter: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
      borderRadius: radius.md,
      backgroundColor: palette.bg,
      borderWidth: 1,
      borderColor: palette.line,
    },
    pressed: { opacity: 0.72 },
    starterText: {
      flex: 1,
      ...type.body,
      color: palette.ink,
      fontWeight: "500",
    },
    composer: {
      width: "100%",
      maxWidth: 720,
      paddingHorizontal: 14,
      paddingTop: 8,
    },
    inputBox: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      borderWidth: 1,
      borderColor: palette.line,
      borderRadius: 26,
      backgroundColor: palette.bg,
      paddingLeft: 18,
      paddingRight: 5,
      paddingVertical: 5,
    },
    inputFocused: {
      borderColor: palette.primary,
      backgroundColor: palette.inputBg,
    },
    input: {
      flex: 1,
      maxHeight: 128,
      minHeight: 44,
      paddingVertical: 11,
      color: palette.ink,
      fontSize: 16,
      lineHeight: 22,
      textAlignVertical: "center",
    },
    sendButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.primary,
    },
    sendDisabled: { backgroundColor: palette.primarySoft },
    error: {
      ...type.caption,
      color: palette.danger,
      textAlign: "center",
      paddingHorizontal: 16,
    },
  });
