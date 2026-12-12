import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useStore, type StoreApi } from "zustand";

import { MarkdownText } from "@/components/markdown-text";
import { Sheet } from "@/components/ui";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";
import type { ChatRow } from "../chat-history";
import type { ChatSource } from "../types";

function LiveAnswer({ stream }: { stream: StoreApi<string> }) {
  // Only this row subscribes to token updates.
  const content = useStore(stream);
  const { palette } = useTheme();
  if (content) return <MarkdownText streaming>{content}</MarkdownText>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <ActivityIndicator size="small" color={palette.primary} />
      <Text
        accessibilityLiveRegion="polite"
        style={{ ...type.body, color: palette.muted }}
      >
        Reading your sources…
      </Text>
    </View>
  );
}

function Passages({ items }: { items: ChatSource[] }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const [open, setOpen] = useState(false);
  const { height } = useWindowDimensions();
  const label = items.length === 1 ? "1 passage" : `${items.length} passages`;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Read ${label} used in this answer`}
        hitSlop={5}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.reference, pressed && styles.pressed]}
      >
        <SymbolView
          name={{ ios: "book", android: "menu_book" }}
          size={17}
          tintColor={palette.primaryDeep}
        />
        <Text style={styles.referenceText}>{label}</Text>
        <SymbolView
          name={{ ios: "chevron.right", android: "chevron_right" }}
          size={16}
          tintColor={palette.primaryDeep}
        />
      </Pressable>
      {open ? (
        <Sheet
          visible
          onClose={() => setOpen(false)}
          title="Supporting passages"
        >
          <ScrollView
            style={{ maxHeight: height * 0.6 }}
            contentContainerStyle={styles.passages}
          >
            {items.map((item, i) => (
              <View key={item.id} style={styles.passage}>
                <Text style={styles.referenceText}>Passage {i + 1}</Text>
                <Text selectable style={styles.excerpt}>
                  {item.content.trim()}
                </Text>
              </View>
            ))}
          </ScrollView>
        </Sheet>
      ) : null}
    </>
  );
}

export function ChatMessage({ item }: { item: ChatRow }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const time = item.createdAt?.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  if (item.role === "user") {
    return (
      <View style={styles.question}>
        <Text
          selectable
          accessibilityLabel={`You${time ? " at " + time : ""}. ${item.content}`}
          style={styles.prompt}
        >
          {item.content}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.answer}>
      <View style={styles.byline}>
        <View style={styles.avatar}>
          <SymbolView
            name={{ android: "auto_awesome", ios: "sparkles" }}
            tintColor={palette.primaryInk}
            size={16}
          />
        </View>
        <Text style={styles.author}>Stubady</Text>
        {time ? <Text style={styles.time}>{time}</Text> : null}
      </View>
      {item.stream ? (
        <LiveAnswer stream={item.stream} />
      ) : (
        <MarkdownText>{item.content}</MarkdownText>
      )}
      {item.passages?.length ? <Passages items={item.passages} /> : null}
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    question: {
      alignSelf: "flex-end",
      maxWidth: "88%",
      borderRadius: radius.lg,
      borderBottomRightRadius: 6,
      backgroundColor: palette.primarySoft,
      paddingHorizontal: 16,
      paddingVertical: 11,
    },
    prompt: { fontSize: 16, lineHeight: 23, color: palette.ink },
    answer: { gap: 12 },
    byline: { flexDirection: "row", gap: 9, alignItems: "center" },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.primary,
    },
    author: { ...type.h3, color: palette.ink },
    time: { ...type.caption, fontSize: 12, color: palette.muted },
    reference: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      borderRadius: radius.pill,
      backgroundColor: palette.bg,
      borderWidth: 1,
      borderColor: palette.line,
      minHeight: 36,
      paddingLeft: 12,
      paddingRight: 9,
    },
    referenceText: { ...type.h3, fontSize: 13, color: palette.primaryDeep },
    pressed: { opacity: 0.7 },
    passages: { gap: 12 },
    passage: {
      padding: 16,
      borderRadius: radius.md,
      backgroundColor: palette.bg,
      gap: 6,
    },
    excerpt: { ...type.body, color: palette.ink },
  });
