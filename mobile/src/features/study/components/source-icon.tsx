import { SymbolView } from "expo-symbols";
import { StyleSheet, View } from "react-native";

import type { Source } from "@/features/study/types";
import { useTheme } from "@/stores/theme-store";
import { radius } from "@/theme";

export const sourceLabels = {
  pdf: "PDF document",
  note: "Note",
  web: "Web page",
};

const icons = {
  pdf: { ios: "doc.fill", android: "picture_as_pdf" },
  note: { ios: "note.text", android: "edit_note" },
  web: { ios: "link", android: "link" },
} as const;

export function SourceIcon({ kind }: { kind: Source["type"] }) {
  const { palette } = useTheme();
  const [backgroundColor, tintColor] = {
    pdf: [palette.accentSoft, palette.accent],
    note: [palette.primarySoft, palette.primary],
    web: [palette.successSoft, palette.success],
  }[kind];
  return (
    <View style={[styles.icon, { backgroundColor }]}>
      <SymbolView name={icons[kind]} size={22} tintColor={tintColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
