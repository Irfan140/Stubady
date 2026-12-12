import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  TabHeading,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  useUiStyles,
} from "@/components/ui";
import {
  useSetsActivity,
  useStudySets,
  type ActivityItem,
} from "@/features/study/api";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";

const KIND_ICON = {
  chat: { ios: "bubble.left", android: "chat_bubble" },
  deck: { ios: "square.stack.3d.up", android: "style" },
  summary: { ios: "doc.text", android: "description" },
} as const;

const KIND_LABEL = { chat: "Chat", deck: "Deck", summary: "Summary" } as const;

function formatDate(date: Date | null) {
  if (!date) return "";
  try {
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/** One global feed across sets — every row resumes directly. */
export default function Activity() {
  const { palette } = useTheme();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const setsQuery = useStudySets();
  const feed = useSetsActivity(
    useMemo(
      () =>
        (setsQuery.data?.pages.flatMap((p) => p.data) ?? []).map((s) => ({
          id: s.id,
          title: s.title,
        })),
      [setsQuery.data],
    ),
  );

  if (setsQuery.isPending || (setsQuery.data && feed.isPending))
    return <LoadingState label="Gathering recent activity…" />;
  if (setsQuery.isError)
    return (
      <ErrorState
        message={setsQuery.error.message}
        onRetry={() => {
          void setsQuery.refetch();
        }}
      />
    );
  if (feed.isError)
    return (
      <ErrorState
        message={feed.error?.message ?? "Couldn't load activity."}
        onRetry={() => feed.refetch()}
      />
    );

  return (
    <Screen>
      <FlatList
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 12,
            flexGrow: feed.items.length === 0 ? 1 : undefined,
          },
        ]}
        data={feed.items}
        keyExtractor={(item) => item.key}
        refreshControl={
          <RefreshControl
            refreshing={false}
            tintColor={palette.primary}
            onRefresh={() => {
              void setsQuery.refetch();
              feed.refetch();
            }}
          />
        }
        ListHeaderComponent={<TabHeading title="Activity" />}
        ListEmptyComponent={
          <EmptyState
            icon={
              <SymbolView
                name={{ ios: "clock", android: "history" }}
                tintColor={palette.primary}
                size={30}
              />
            }
            title="No activity yet"
            message="Your chats, flashcards and summaries will appear here."
          />
        }
        renderItem={({ item }) => <ActivityRow item={item} />}
      />
    </Screen>
  );
}

function ActivityRow({ item }: { item: ActivityItem }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const [backgroundColor, tintColor] = {
    chat: [palette.primarySoft, palette.primary],
    deck: [palette.successSoft, palette.success],
    summary: [palette.accentSoft, palette.accent],
  }[item.kind];
  const open = () => {
    if (item.kind === "chat")
      router.push({
        pathname: "/(app)/chat/[id]",
        params: { id: item.targetId, studySetId: item.setId },
      });
    else if (item.kind === "deck")
      router.push({
        pathname: "/(app)/deck/[id]",
        params: { id: item.targetId, studySetId: item.setId },
      });
    else
      router.push({
        pathname: "/(app)/study-set/[id]",
        params: { id: item.setId, openSummary: item.targetId },
      });
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title} in ${item.setTitle}`}
      onPress={open}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor }]}>
          <SymbolView
            name={KIND_ICON[item.kind]}
            tintColor={tintColor}
            size={20}
          />
        </View>
        <View style={styles.copy}>
          <Text style={styles.meta} numberOfLines={1}>
            {KIND_LABEL[item.kind]}
            {item.date ? ` · ${formatDate(item.date)}` : ""}
          </Text>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.setTitle}
          </Text>
          {item.kind !== "chat" && item.detail ? (
            <Text style={styles.detail} numberOfLines={2}>
              {item.detail}
            </Text>
          ) : null}
        </View>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          tintColor={palette.faint}
          size={20}
        />
      </View>
    </Pressable>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    pressed: { opacity: 0.7 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: palette.surface,
      borderRadius: radius.lg,
      padding: 14,
      borderWidth: 1,
      borderColor: palette.line,
    },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: radius.md,

      alignItems: "center",
      justifyContent: "center",
    },
    copy: { flex: 1, gap: 3 },
    meta: { fontSize: 12, fontWeight: "500", color: palette.muted },
    detail: { ...type.caption, color: palette.body },
    rowTitle: { ...type.h3, color: palette.ink },
  });
