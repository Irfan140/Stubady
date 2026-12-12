import type { MarkedToken, Token, Tokens } from "marked";
import { useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";
import { markdownTokens, webLink } from "./markdown";

type Styles = ReturnType<typeof makeStyles>;

function inline(tokens: Token[], styles: Styles): ReactNode {
  return tokens.map((token, index) => {
    const part = token as MarkedToken;
    switch (part.type) {
      case "strong":
      case "em":
      case "del":
        return (
          <Text key={index} style={styles[part.type]}>
            {inline(part.tokens, styles)}
          </Text>
        );
      case "codespan":
        return (
          <Text key={index} style={styles.code}>
            {part.text}
          </Text>
        );
      case "br":
        return "\n";
      case "link": {
        const href = webLink(part.href);
        const label = inline(part.tokens, styles);
        if (!href) return label;
        return (
          <Text
            key={index}
            accessibilityRole="link"
            style={styles.link}
            onPress={() =>
              void Linking.openURL(href).catch(() =>
                Alert.alert("Couldn’t open link"),
              )
            }
          >
            {label}
          </Text>
        );
      }
      case "image":
        return part.text;
      case "escape":
        return part.text;
      case "html":
        return /^<br\s*\/?>$/i.test(part.text) ? "\n" : part.text;
      case "checkbox":
        return null;
      case "text":
        return part.tokens ? inline(part.tokens, styles) : part.text;
      default:
        return part.raw;
    }
  });
}

function Table({ table, styles }: { table: Tokens.Table; styles: Styles }) {
  const [width, setWidth] = useState(0);
  const columnWidth = Math.max(90, (width - 2) / table.header.length);
  return (
    <ScrollView
      horizontal
      style={styles.table}
      nestedScrollEnabled
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      <View>
        {[table.header, ...table.rows].map((cells, index) => (
          <View
            key={index}
            style={[styles.tableRow, index === 0 && styles.tableHeader]}
          >
            {cells.map((cell, column) => (
              <Text
                key={column}
                selectable
                style={[
                  styles.cell,
                  { width: columnWidth, textAlign: cell.align ?? "left" },
                  cell.header && styles.strong,
                ]}
              >
                {inline(cell.tokens, styles)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function blocks(tokens: Token[], styles: Styles): ReactNode {
  return tokens.map((token, index) => {
    const block = token as MarkedToken;
    switch (block.type) {
      case "def":
      case "space":
      case "checkbox":
        return null;
      case "heading":
        return (
          <Text
            key={index}
            accessibilityRole="header"
            selectable
            style={[styles.heading, block.depth > 1 && styles.subheading]}
          >
            {inline(block.tokens, styles)}
          </Text>
        );
      case "list":
        return (
          <View key={index} style={styles.list}>
            {block.items.map((item, i) => (
              <View key={i} style={styles.row}>
                <Text style={styles.marker}>
                  {item.task
                    ? item.checked
                      ? "☑"
                      : "☐"
                    : block.ordered
                      ? `${Number(block.start) + i}.`
                      : "•"}
                </Text>
                <View style={styles.listItem}>
                  {blocks(item.tokens, styles)}
                </View>
              </View>
            ))}
          </View>
        );
      case "blockquote":
        return (
          <View key={index} style={styles.quote}>
            {blocks(block.tokens, styles)}
          </View>
        );
      case "code":
        return (
          <View key={index} style={styles.codeBlock}>
            {block.lang ? (
              <Text style={styles.language}>{block.lang}</Text>
            ) : null}
            <ScrollView horizontal nestedScrollEnabled>
              <Text selectable style={styles.codeText}>
                {block.text}
              </Text>
            </ScrollView>
          </View>
        );
      case "hr":
        return <View key={index} style={styles.rule} />;
      case "table":
        return <Table key={index} table={block} styles={styles} />;
      case "text":
      case "paragraph":
        return (
          <Text key={index} selectable style={styles.paragraph}>
            {block.tokens ? inline(block.tokens, styles) : block.text}
          </Text>
        );
      default:
        return (
          <Text key={index} selectable style={styles.paragraph}>
            {block.raw}
          </Text>
        );
    }
  });
}

export function MarkdownText({
  children,
  streaming = false,
}: {
  children: string;
  streaming?: boolean;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const tokens = useMemo(
    () => markdownTokens(children, streaming),
    [children, streaming],
  );
  return <View style={styles.container}>{blocks(tokens, styles)}</View>;
}

const mono = Platform.OS === "ios" ? "Menlo" : "monospace";
const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    container: { gap: 13 },
    paragraph: { color: palette.ink, fontSize: 16, lineHeight: 25 },
    heading: { ...type.h2, fontSize: 22, lineHeight: 29, color: palette.ink },
    subheading: { fontSize: 18, lineHeight: 25 },
    strong: { fontWeight: "700", color: palette.ink },
    em: { fontStyle: "italic" },
    del: { textDecorationLine: "line-through" },
    link: { color: palette.primaryDeep, textDecorationLine: "underline" },
    code: {
      color: palette.primaryDeep,
      backgroundColor: palette.primarySoft,
      fontFamily: mono,
      fontSize: 14,
    },
    codeBlock: {
      backgroundColor: palette.pool,
      borderRadius: radius.md,
      padding: 14,
      gap: 8,
    },
    language: { color: palette.muted, fontSize: 12, fontWeight: "600" },
    codeText: {
      color: palette.ink,
      fontFamily: mono,
      fontSize: 14,
      lineHeight: 21,
    },
    list: { gap: 9 },
    row: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    listItem: { flex: 1, gap: 8 },
    marker: {
      color: palette.primary,
      fontSize: 16,
      lineHeight: 25,
      fontWeight: "700",
      minWidth: 16,
      textAlign: "center",
    },
    quote: {
      borderLeftWidth: 3,
      borderLeftColor: palette.primary,
      paddingLeft: 14,
      gap: 8,
    },
    rule: { backgroundColor: palette.line, height: 1 },
    table: {
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: palette.line,
    },
    tableHeader: { backgroundColor: palette.primarySoft },
    tableRow: {
      flexDirection: "row",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    cell: {
      fontSize: 14,
      lineHeight: 21,
      color: palette.body,
      padding: 8,
    },
  });
