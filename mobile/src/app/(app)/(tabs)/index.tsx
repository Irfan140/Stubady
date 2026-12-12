import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { type ComponentProps, useMemo } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  Button,
  ErrorState,
  LoadingState,
  Screen,
  TabHeading,
  useUiStyles,
} from "@/components/ui";
import {
  useConversations,
  useDecks,
  useSources,
  useStudySets,
  useSummaries,
} from "@/features/study/api";
import { StudySetRow } from "@/features/study/components/study-set-row";
import { getSourceProgress } from "@/features/study/source-progress";
import type { StudySet } from "@/features/study/types";
import { useSessionUser } from "@/lib/auth-client";
import { hapticLight } from "@/lib/haptics";
import { useTheme } from "@/stores/theme-store";
import { type, radius, type Palette } from "@/theme";

const mascot = require("@/assets/images/study-buddy.png");

export default function StudyHome() {
  const { palette } = useTheme();
  const ui = useUiStyles();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const insets = useSafeAreaInsets();
  const { user } = useSessionUser();
  const setsQuery = useStudySets();

  if (setsQuery.isPending && setsQuery.isPaused)
    return (
      <ErrorState
        message="You're offline. Reconnect to load your study sets."
        onRetry={() => void setsQuery.refetch()}
      />
    );
  if (setsQuery.isPending) return <LoadingState label="Loading study sets…" />;
  if (setsQuery.isError)
    return (
      <ErrorState
        message={setsQuery.error.message}
        onRetry={() => void setsQuery.refetch()}
      />
    );

  const sets = [...setsQuery.items].sort(
    (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
  );
  const current = sets[0];
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const createSet = () => router.push("/(app)/new-study-set");

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          ui.content,
          styles.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={setsQuery.isRefetching}
            tintColor={palette.primary}
            onRefresh={() => void setsQuery.refetch()}
          />
        }
      >
        <TabHeading
          title={user?.firstName ? `Hi, ${user.firstName}!` : "Welcome!"}
          subtitle={today}
        />
        {current ? (
          <>
            <ContinuePanel item={current} />
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quick actions</Text>
              <View style={styles.actions}>
                <Shortcut
                  label="New set"
                  icon={{ ios: "plus", android: "add" }}
                  color={palette.primary}
                  background={palette.primarySoft}
                  onPress={createSet}
                />
                <Shortcut
                  label="Add source"
                  icon={{ ios: "doc.badge.plus", android: "note_add" }}
                  color={palette.accent}
                  background={palette.accentSoft}
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/study-set/[id]",
                      params: { id: current.id, addSource: "1" },
                    })
                  }
                />
                <Shortcut
                  label="Flashcards"
                  icon={{ ios: "square.stack.3d.up", android: "style" }}
                  color={palette.success}
                  background={palette.successSoft}
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/study-set/[id]",
                      params: { id: current.id, section: "decks" },
                    })
                  }
                />
              </View>
            </View>
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Your study sets</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="View all study sets"
                  hitSlop={10}
                  onPress={() => router.navigate("/(app)/(tabs)/library")}
                  style={({ pressed }) => [
                    styles.link,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.linkText}>View all</Text>
                  <SymbolView
                    name={{ ios: "chevron.right", android: "chevron_right" }}
                    size={16}
                    tintColor={palette.primary}
                  />
                </Pressable>
              </View>
              {sets.slice(0, 3).map((item) => (
                <StudySetRow key={item.id} item={item} />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.welcome}>
            <View style={styles.halo}>
              <Image
                source={mascot}
                style={styles.welcomeImage}
                contentFit="contain"
                accessible={false}
              />
            </View>
            <Text style={styles.welcomeTitle}>What are you studying?</Text>
            <Text style={styles.welcomeText}>
              Add notes, PDFs or links to a study set to ask questions, make
              flashcards and write summaries.
            </Text>
            <View style={styles.firstAction}>
              <Button
                title="Create your first set"
                icon={
                  <SymbolView
                    name={{ android: "add", ios: "plus" }}
                    size={21}
                    tintColor={palette.primaryInk}
                  />
                }
                onPress={createSet}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function Shortcut({
  label,
  icon,
  color,
  background,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof SymbolView>["name"];
  color: string;
  background: string;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        hapticLight();
        onPress();
      }}
      style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
    >
      <View style={[styles.shortcutIcon, { backgroundColor: background }]}>
        <SymbolView name={icon} tintColor={color} size={22} />
      </View>
      <Text style={styles.shortcutText} adjustsFontSizeToFit numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function ContinuePanel({ item }: { item: StudySet }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const sources = useSources(item.id);
  const chat = useConversations(item.id).items[0];
  const deck = useDecks(item.id).items[0];
  const summary = useSummaries(item.id).items[0];
  const { detail } = getSourceProgress(sources);
  const resume = chat ?? deck;
  const openSet = () =>
    router.push({ pathname: "/(app)/study-set/[id]", params: { id: item.id } });

  return (
    <View style={styles.feature}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.title}. ${detail}`}
        onPress={openSet}
        style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
      >
        <View style={styles.heroCopy}>
          <Text style={styles.eyebrow}>LATEST SET</Text>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.heroDetail}>{detail}</Text>
          <View style={styles.open}>
            <Text style={styles.openText}>Open set</Text>
            <SymbolView
              name={{ ios: "arrow.right", android: "arrow_forward" }}
              tintColor={palette.primaryInk}
              size={18}
            />
          </View>
        </View>
        <Image
          source={mascot}
          style={styles.mascot}
          contentFit="contain"
          accessible={false}
        />
      </Pressable>
      {resume || summary ? (
        <View style={styles.resumeRow}>
          {resume ? (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: chat ? "/(app)/chat/[id]" : "/(app)/deck/[id]",
                  params: { id: resume.id, studySetId: item.id },
                })
              }
              style={({ pressed }) => [
                styles.resumeChip,
                pressed && styles.pressed,
              ]}
            >
              <SymbolView
                name={
                  chat
                    ? { ios: "bubble.left", android: "chat_bubble" }
                    : { ios: "square.stack.3d.up", android: "style" }
                }
                tintColor={palette.primary}
                size={17}
              />
              <Text style={styles.linkText}>
                {chat ? "Resume chat" : "Review deck"}
              </Text>
            </Pressable>
          ) : null}
          {summary ? (
            <View style={styles.status}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Summary ready</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    content: { gap: 24, flexGrow: 1 },
    section: { gap: 12 },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    sectionTitle: { ...type.h2, color: palette.ink, flexShrink: 1 },
    link: { flexDirection: "row", alignItems: "center", gap: 2 },
    linkText: { ...type.h3, fontSize: 14, color: palette.primary },
    pressed: { opacity: 0.72 },
    actions: { flexDirection: "row", gap: 10 },
    shortcut: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      paddingHorizontal: 3,
      borderWidth: 1,
      borderColor: palette.line,
      borderRadius: radius.lg,
      backgroundColor: palette.surface,
      gap: 9,
    },
    shortcutIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    shortcutText: {
      ...type.h3,
      color: palette.ink,
      fontSize: 14,
      textAlign: "center",
    },
    feature: { backgroundColor: palette.feature, borderRadius: radius.xl },
    hero: {
      flexDirection: "row",
      paddingLeft: 20,
      paddingVertical: 21,
      paddingRight: 10,
      alignItems: "center",
      gap: 4,
    },
    heroCopy: { flex: 1, alignItems: "flex-start" },
    eyebrow: {
      fontFamily: type.h3.fontFamily,
      fontSize: 11,
      color: palette.primaryDeep,
      letterSpacing: 1.4,
      marginBottom: 6,
    },
    heroTitle: { ...type.title, color: palette.ink, lineHeight: 31 },
    heroDetail: { ...type.caption, color: palette.body, marginTop: 5 },
    open: {
      marginTop: 17,
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
      minHeight: 44,
      paddingHorizontal: 18,
      backgroundColor: palette.primary,
      borderRadius: radius.pill,
    },
    openText: {
      ...type.h3,
      fontSize: 15,
      color: palette.primaryInk,
      flexShrink: 1,
    },
    mascot: { width: "43%", maxWidth: 180, aspectRatio: 1 },
    resumeRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      paddingHorizontal: 16,
      paddingBottom: 14,
    },
    resumeChip: {
      backgroundColor: palette.surface,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: radius.pill,
    },
    status: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 44,
      gap: 6,
      paddingHorizontal: 4,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: palette.success,
    },
    statusText: { ...type.caption, color: palette.body },
    welcome: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      paddingBottom: 40,
    },
    halo: {
      backgroundColor: palette.feature,
      width: 208,
      height: 208,
      borderRadius: 104,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 18,
    },
    welcomeImage: { width: 186, height: 186 },
    welcomeTitle: { ...type.title, color: palette.ink, textAlign: "center" },
    welcomeText: {
      ...type.body,
      color: palette.muted,
      textAlign: "center",
      maxWidth: 310,
    },
    firstAction: { marginTop: 12, width: "100%", maxWidth: 320 },
  });
