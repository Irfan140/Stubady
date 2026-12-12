import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Sheet } from "@/components/ui";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";
import { PdfSourceForm } from "./pdf-source-form";
import { SourceForm } from "./source-form";
import { SourceIcon, sourceLabels } from "./source-icon";

type Mode = "pick" | keyof typeof sourceLabels;

type Mutation = {
  mutateAsync: (
    input:
      | { type: "note"; studySetId: string; content: string }
      | { type: "web"; studySetId: string; url: string },
  ) => Promise<unknown>;
  isPending: boolean;
  error: Error | null;
};

export function IntakeSheet({
  visible,
  onClose,
  studySetId,
  studySetTitle,
  mutation,
}: {
  visible: boolean;
  onClose: () => void;
  studySetId: string;
  studySetTitle: string;
  mutation: Mutation;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const [mode, setMode] = useState<Mode>("pick");
  const close = () => {
    setMode("pick");
    onClose();
  };
  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={
        mode === "pick"
          ? "Add source"
          : mode === "pdf"
            ? "Upload PDF"
            : mode === "note"
              ? "Add a note"
              : "Add a web page"
      }
    >
      {mode === "pick" ? (
        <View style={styles.options}>
          <Text style={styles.destination} numberOfLines={2}>
            Adding to {studySetTitle}
          </Text>
          <IntakeOption
            kind="pdf"
            body="Readings and slides, up to 25 MB"
            onPress={() => setMode("pdf")}
          />
          <IntakeOption
            kind="note"
            body="Paste or type directly"
            onPress={() => setMode("note")}
          />
          <IntakeOption
            kind="web"
            body="Paste a link to an article"
            onPress={() => setMode("web")}
          />
        </View>
      ) : mode === "pdf" ? (
        <PdfSourceForm
          studySetId={studySetId}
          autoOpen
          onDone={close}
          onClose={() => setMode("pick")}
        />
      ) : (
        <SourceForm
          studySetId={studySetId}
          initialType={mode}
          mutation={mutation}
          onDone={close}
        />
      )}
    </Sheet>
  );
}

function IntakeOption({
  kind,
  body,
  onPress,
}: {
  kind: keyof typeof sourceLabels;
  body: string;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const title = sourceLabels[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <SourceIcon kind={kind} />
      <View style={styles.optionCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionBody}>{body}</Text>
      </View>
      <SymbolView
        name={{ ios: "chevron.right", android: "chevron_right" }}
        tintColor={palette.faint}
        size={20}
      />
    </Pressable>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    options: { gap: 8 },
    destination: { ...type.body, color: palette.muted, marginBottom: 6 },
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 64,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: radius.md,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.line,
    },
    pressed: { opacity: 0.7 },
    optionCopy: { flex: 1, gap: 2 },
    optionTitle: { color: palette.ink, ...type.h3 },
    optionBody: { color: palette.muted, fontSize: 13, lineHeight: 18 },
  });
