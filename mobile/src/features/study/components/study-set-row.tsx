import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useSources } from "@/features/study/api";
import { getSourceProgress } from "@/features/study/source-progress";
import type { StudySet } from "@/features/study/types";
import { useTheme } from "@/stores/theme-store";
import { radius, type } from "@/theme";

export function StudySetRow({ item }: { item: StudySet }) {
  const { palette } = useTheme();
  const sources = useSources(item.id);
  const { failed, detail } = getSourceProgress(sources);
  const covers = [
    [palette.primarySoft, palette.primary],
    [palette.successSoft, palette.success],
    [palette.accentSoft, palette.accent],
    [palette.dangerSoft, palette.danger],
  ];
  const [backgroundColor, tintColor] =
    covers[item.id.charCodeAt(0) % covers.length];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}. ${detail}`}
      onPress={() =>
        router.push({
          pathname: "/(app)/study-set/[id]",
          params: { id: item.id },
        })
      }
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: palette.surface, borderColor: palette.line },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.icon, { backgroundColor }]}>
        <SymbolView
          name={{ ios: "book.closed.fill", android: "book" }}
          size={24}
          tintColor={tintColor}
        />
      </View>
      <View style={styles.copy}>
        <Text style={[type.h3, { color: palette.ink }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text
          style={[
            type.caption,
            { color: failed ? palette.danger : palette.muted },
          ]}
        >
          {detail}
        </Text>
      </View>
      <SymbolView
        name={{ ios: "chevron.right", android: "chevron_right" }}
        tintColor={palette.faint}
        size={20}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, gap: 3 },
});
