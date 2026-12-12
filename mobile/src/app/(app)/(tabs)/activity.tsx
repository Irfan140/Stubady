import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Button,
  TabHeading,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  Segmented,
  useUiStyles,
} from "@/components/ui";
import {
  getSummaryPreview,
  groupActivity,
  type ActivityFilter,
} from "@/features/study/activity";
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
const FILTERS = [
  { value: "all", label: "All" },
  { value: "chat", label: "Chats" },
  { value: "deck", label: "Decks" },
  { value: "summary", label: "Summaries" },
] satisfies { value: ActivityFilter; label: string }[];

export default function Activity() {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [refreshing, setRefreshing] = useState(false);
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
        onRetry={() => void setsQuery.refetch()}
      />
    );
  if (feed.isError)
    return (
      <ErrorState
        message={feed.error?.message ?? "Couldn't load activity."}
        onRetry={() => void feed.refetch()}
      />
    );

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([setsQuery.refetch(), feed.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };
  const activeFilter = feed.items.length ? filter : "all";
  const sections = groupActivity(feed.items, activeFilter, new Date());
  const filterLabel = FILTERS.find(
    (option) => option.value === activeFilter,
  )?.label.toLowerCase();

  return (
    <Screen>
      <SectionList
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 0,
            flexGrow: 1,
          },
        ]}
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(item) => item.key}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={palette.primary}
            onRefresh={() => void refresh()}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <TabHeading title="Activity" />
            {feed.items.length ? (
              <Segmented<ActivityFilter>
                ariaLabel="Filter activity"
                options={FILTERS}
                value={activeFilter}
                onChange={setFilter}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          activeFilter !== "all" ? (
            <EmptyState
              title={`No ${filterLabel} yet`}
              message="Choose another filter to see more activity."
              action={
                <Button
                  title="Show all activity"
                  variant="secondary"
                  onPress={() => setFilter("all")}
                />
              }
            />
          ) : (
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
              action={
                <Button
                  title="Open library"
                  onPress={() => router.navigate("/(app)/(tabs)/library")}
                />
              }
            />
          )
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {section.title}
          </Text>
        )}
        renderItem={({ item, index, section }) => (
          <ActivityRow
            item={item}
            first={index === 0}
            last={index === section.data.length - 1}
          />
        )}
      />
    </Screen>
  );
}

function ActivityRow({
  item,
  first,
  last,
}: {
  item: ActivityItem;
  first: boolean;
  last: boolean;
}) {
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
  const time = item.date?.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  const preview =
    item.kind === "deck"
      ? `${item.title} · ${item.detail}`
      : item.kind === "summary"
        ? getSummaryPreview(item.detail)
        : item.detail;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${KIND_LABEL[item.kind]} in ${item.setTitle}. ${preview}. ${time ?? ""}`}
      onPress={open}
      style={({ pressed }) => [
        styles.row,
        first && styles.first,
        last && styles.last,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor }]}>
        <SymbolView
          name={KIND_ICON[item.kind]}
          tintColor={tintColor}
          size={21}
        />
      </View>
      <View style={[styles.copy, !last && styles.divider]}>
        <View style={styles.meta}>
          <Text style={styles.context} numberOfLines={1}>
            <Text style={{ color: tintColor }}>{KIND_LABEL[item.kind]}</Text>
            {preview ? `  ·  ${item.setTitle}` : ""}
          </Text>
          {time ? <Text style={styles.time}>{time}</Text> : null}
        </View>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {preview || item.setTitle}
        </Text>
      </View>
    </Pressable>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    header: { gap: 20 },
    sectionTitle: {
      ...type.h2,
      color: palette.ink,
      marginTop: 24,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: palette.surface,
      paddingHorizontal: 14,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: palette.line,
    },
    first: {
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      borderTopWidth: 1,
    },
    last: {
      borderBottomLeftRadius: radius.lg,
      borderBottomRightRadius: radius.lg,
      borderBottomWidth: 1,
    },
    divider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.line,
    },
    pressed: { backgroundColor: palette.pool },
    iconWrap: {
      width: 42,
      height: 42,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
    },
    copy: { flex: 1, gap: 5, paddingVertical: 16 },
    meta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      columnGap: 8,
      rowGap: 2,
    },
    context: {
      ...type.caption,
      fontWeight: "600",
      color: palette.muted,
      flex: 1,
      minWidth: 100,
    },
    time: { ...type.caption, fontSize: 12, color: palette.muted },
    rowTitle: {
      ...type.body,
      color: palette.ink,
      fontWeight: "600",
      lineHeight: 21,
    },
  });
