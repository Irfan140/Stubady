import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  TabHeading,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  useUiStyles,
} from "@/components/ui";
import { useSources, useStudySets } from "@/features/study/api";
import { SetCover, SourceStatus } from "@/features/study/components/set-cover";
import { getSourceProgress } from "@/features/study/source-progress";
import type { StudySet } from "@/features/study/types";
import { hapticLight } from "@/lib/haptics";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";

const mascot = require("@/assets/images/study-buddy.png");

export default function Library() {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const query = useStudySets();
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  if (query.isPending) return <LoadingState label="Opening your library…" />;
  if (query.isError && !query.data)
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );

  const count = query.items.length;
  const term = search.trim().toLocaleLowerCase();
  const sets = query.items
    .filter((set) => set.title.toLocaleLowerCase().includes(term))
    .sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
    );
  const createSet = () => router.push("/(app)/new-study-set");
  const loadNext = () => {
    if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
  };

  return (
    <Screen>
      <FlatList
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 14,
            flexGrow: 1,
          },
        ]}
        data={sets}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={query.isFetchNextPageError ? undefined : loadNext}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            tintColor={palette.primary}
            onRefresh={() => void query.refetch()}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <TabHeading title="Library" />
            {count > 0 ? (
              <View style={styles.banner}>
                <View style={styles.bannerCopy}>
                  <Text style={styles.count}>
                    {count}
                    {query.hasNextPage ? "+" : ""}{" "}
                    {count === 1 && !query.hasNextPage
                      ? "study set"
                      : "study sets"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="New study set"
                    onPress={() => {
                      hapticLight();
                      createSet();
                    }}
                    style={({ pressed }) => [
                      styles.newSet,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SymbolView
                      name={{ ios: "plus", android: "add" }}
                      size={20}
                      tintColor={palette.primaryInk}
                    />
                    <Text style={styles.newLabel}>New set</Text>
                  </Pressable>
                </View>
                <Image
                  source={mascot}
                  style={styles.mascot}
                  contentFit="contain"
                  accessible={false}
                />
              </View>
            ) : null}
            {count > 1 || (count > 0 && search.length > 0) ? (
              <View
                style={[styles.search, searchFocused && styles.searchFocused]}
              >
                <SymbolView
                  name={{ ios: "magnifyingglass", android: "search" }}
                  size={22}
                  tintColor={palette.muted}
                />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  underlineColorAndroid="transparent"
                  style={styles.input}
                  placeholder="Search study sets"
                  accessibilityLabel="Search study sets"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  placeholderTextColor={palette.muted}
                  selectionColor={palette.primary}
                />
                {search ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setSearch("")}
                    style={styles.clear}
                  >
                    <SymbolView
                      name={{ ios: "xmark.circle.fill", android: "cancel" }}
                      size={20}
                      tintColor={palette.muted}
                    />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !count ? (
            <EmptyState
              icon={
                <Image
                  source={mascot}
                  style={styles.emptyArt}
                  contentFit="contain"
                  accessible={false}
                />
              }
              title="No study sets yet"
              message="Keep notes, chats and flashcards for each subject together."
              action={<Button title="Create a study set" onPress={createSet} />}
            />
          ) : !query.hasNextPage ? (
            <EmptyState
              title="No matching sets"
              message="Try another title or clear your search."
              action={
                <Button
                  title="Clear search"
                  variant="secondary"
                  onPress={() => setSearch("")}
                />
              }
            />
          ) : null
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator color={palette.primary} />
          ) : query.isError ? (
            <Button
              title="Try again"
              variant="secondary"
              onPress={
                query.isFetchNextPageError
                  ? loadNext
                  : () => void query.refetch()
              }
            />
          ) : term && query.hasNextPage ? (
            <Button
              title="Search more sets"
              variant="secondary"
              onPress={loadNext}
            />
          ) : null
        }
        renderItem={({ item }) => <LibraryCard item={item} />}
      />
    </Screen>
  );
}

function LibraryCard({ item }: { item: StudySet }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const sources = useSources(item.id);
  const progress = getSourceProgress(sources);
  const open = (addSource = false) =>
    router.push({
      pathname: "/(app)/study-set/[id]",
      params: { id: item.id, ...(addSource ? { addSource: "1" } : {}) },
    });

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.title}. ${progress.detail}`}
        onPress={() => open()}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <SetCover id={item.id} />
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <SourceStatus progress={progress} />
        </View>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          size={21}
          tintColor={palette.faint}
        />
      </Pressable>
      <View style={styles.footer}>
        <Text style={styles.date}>
          {item.createdAt
            ? `Created ${item.createdAt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
            : ""}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add source to ${item.title}`}
          onPress={() => {
            hapticLight();
            open(true);
          }}
          style={({ pressed }) => [styles.add, pressed && styles.pressed]}
        >
          <SymbolView
            name={{ ios: "plus", android: "add" }}
            size={17}
            tintColor={palette.primary}
          />
          <Text style={styles.link}>Add source</Text>
        </Pressable>
      </View>
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    header: { gap: 18, marginBottom: 4 },
    banner: {
      backgroundColor: palette.feature,
      borderRadius: radius.xl,
      flexDirection: "row",
      alignItems: "center",
      paddingLeft: 20,
      paddingRight: 10,
      gap: 6,
    },
    bannerCopy: { flex: 1, gap: 14, paddingVertical: 20 },
    count: { ...type.title, color: palette.ink },
    mascot: { width: "38%", height: 132, maxWidth: 148 },
    emptyArt: { width: 72, height: 72 },
    newSet: {
      flexDirection: "row",
      alignSelf: "flex-start",
      alignItems: "center",
      justifyContent: "center",
      minHeight: 44,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: palette.primary,
      gap: 6,
    },
    newLabel: {
      ...type.h3,
      color: palette.primaryInk,
      fontSize: 15,
      flexShrink: 1,
    },
    search: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: palette.surface,
      borderColor: palette.line,
      borderWidth: 1,
      borderRadius: radius.md,
      paddingLeft: 14,
      gap: 8,
      minHeight: 50,
    },
    searchFocused: { borderColor: palette.primary },
    input: {
      flex: 1,
      paddingVertical: 12,
      fontSize: 15,
      color: palette.ink,
      outlineWidth: 0,
    },
    clear: {
      width: 44,
      minHeight: 44,
      justifyContent: "center",
      alignItems: "center",
    },
    card: {
      backgroundColor: palette.surface,
      borderRadius: radius.lg,
      borderColor: palette.line,
      borderWidth: 1,
      paddingHorizontal: 16,
    },
    main: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      paddingVertical: 16,
    },
    copy: { flex: 1, gap: 5 },
    title: { ...type.h2, color: palette.ink },
    footer: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      columnGap: 8,
      borderTopColor: palette.line,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingVertical: 3,
    },
    date: { ...type.caption, color: palette.muted, flexShrink: 1 },
    add: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      minHeight: 44,
      marginLeft: "auto",
    },
    link: { ...type.h3, fontSize: 14, color: palette.primary },
    pressed: { opacity: 0.69 },
  });
