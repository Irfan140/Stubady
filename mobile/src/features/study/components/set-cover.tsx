import { StyleSheet, Text, View } from "react-native";

import type { getSourceProgress } from "@/features/study/source-progress";
import { useTheme } from "@/stores/theme-store";
import { radius, type } from "@/theme";

type Progress = ReturnType<typeof getSourceProgress>;

/** Keep the notebook colour stable when the library is reordered. */
export function SetCover({ id }: { id: string }) {
  const { palette } = useTheme();
  const colours = [
    [palette.primarySoft, palette.primary],
    [palette.successSoft, palette.success],
    [palette.accentSoft, palette.accent],
    [palette.dangerSoft, palette.danger],
  ];
  const [paper, cover] =
    colours[id.charCodeAt(0) % colours.length] ?? colours[0];

  return (
    <View style={[styles.tile, { backgroundColor: paper }]} accessible={false}>
      <View style={[styles.book, { backgroundColor: cover }]}>
        <View style={[styles.spine, { backgroundColor: paper }]} />
        <View style={[styles.label, { backgroundColor: paper }]} />
        <View style={[styles.subline, { backgroundColor: paper }]} />
        <View style={[styles.pages, { backgroundColor: paper }]} />
        <View style={[styles.ribbon, { backgroundColor: palette.ink }]} />
      </View>
    </View>
  );
}

export function SourceStatus({ progress }: { progress: Progress }) {
  const { palette } = useTheme();
  const { total, ready, failed, detail } = progress;
  const color = failed
    ? palette.danger
    : !total
      ? palette.muted
      : ready === total
        ? palette.success
        : palette.warning;
  return (
    <View style={styles.status}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text
        style={[
          styles.detail,
          { color: failed ? palette.danger : palette.body },
        ]}
      >
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 60,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
  },
  book: {
    width: 32,
    height: 40,
    borderRadius: 4,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    transform: [{ rotate: "-9deg" }],
  },
  spine: {
    position: "absolute",
    top: 0,
    bottom: 5,
    left: 5,
    width: 1.5,
    opacity: 0.38,
  },
  label: {
    marginLeft: 10,
    marginTop: 10,
    width: 16,
    height: 3,
    borderRadius: 1,
  },
  subline: {
    marginLeft: 10,
    marginTop: 3,
    width: 10,
    height: 2,
    borderRadius: 1,
    opacity: 0.8,
  },
  pages: {
    position: "absolute",
    bottom: 2,
    left: 3,
    right: 1,
    height: 4,
    borderRadius: 2,
  },
  ribbon: {
    position: "absolute",
    bottom: -3,
    right: 6,
    width: 5,
    height: 8,
    borderBottomRightRadius: 2,
  },
  status: { flexDirection: "row", gap: 7, alignItems: "center" },
  dot: { width: 7, height: 7, borderRadius: 4 },
  detail: { ...type.caption, flexShrink: 1 },
});
