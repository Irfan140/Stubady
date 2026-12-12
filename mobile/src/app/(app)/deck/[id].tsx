import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  Button,
  ErrorState,
  LoadingState,
  TopBar,
  useUiStyles,
} from "@/components/ui";
import { useDeck } from "@/features/study/api";
import { useTheme } from "@/stores/theme-store";
import { type, radius, shadow, type Palette } from "@/theme";

export default function Deck() {
  const { palette } = useTheme();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const { id, studySetId } = useLocalSearchParams<{
    id: string;
    studySetId: string;
  }>();
  const query = useDeck(studySetId, id);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  // Keep both faces the same height to avoid shifting the card during a flip.
  const [faceHeights, setFaceHeights] = useState({ front: 0, back: 0 });
  const onFaceLayout =
    (face: "front" | "back") =>
    ({ nativeEvent }: LayoutChangeEvent) => {
      const { height } = nativeEvent.layout;
      setFaceHeights((prev) =>
        prev[face] === height ? prev : { ...prev, [face]: height },
      );
    };
  const contentHeight = Math.max(300, faceHeights.front, faceHeights.back);
  const rotation = useSharedValue(0);
  // Box height lives on the UI thread so it morphs smoothly when moving
  // between cards of different lengths instead of jumping.
  const boxHeight = useSharedValue(300);
  useEffect(() => {
    boxHeight.value = withTiming(contentHeight, {
      duration: 300,
      easing: Easing.out(Easing.cubic),
    });
  }, [contentHeight, boxHeight]);
  const boxAnimatedStyle = useAnimatedStyle(() => ({
    height: boxHeight.value,
  }));
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPendingSwap = () => {
    if (swapTimer.current) {
      clearTimeout(swapTimer.current);
      swapTimer.current = null;
    }
  };
  useEffect(
    () => () => {
      if (swapTimer.current) clearTimeout(swapTimer.current);
    },
    [],
  );

  const flip = () => {
    clearPendingSwap();
    const next = !revealed;
    setRevealed(next);
    cancelAnimation(rotation);
    rotation.value = withTiming(next ? 180 : 0, {
      duration: 550,
      easing: Easing.inOut(Easing.cubic),
    });
  };

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${rotation.value}deg` }],
    opacity: interpolate(rotation.value, [0, 90, 180], [1, 0, 0]),
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${rotation.value + 180}deg` },
    ],
    opacity: interpolate(rotation.value, [0, 90, 180], [0, 0, 1]),
  }));

  if (query.isPending) return <LoadingState label="Loading flashcards…" />;
  if (query.isError) return <ErrorState message={query.error.message} />;
  if (!query.data.cards.length)
    return <ErrorState message="This deck has no cards yet." />;

  const cards = query.data.cards;
  const cardIndex = Math.min(index, cards.length - 1);
  const card = cards[cardIndex];
  // Swap edge-on so the next answer stays hidden until the user taps.
  const changeCard = (nextIndex: number) => {
    clearPendingSwap();
    cancelAnimation(rotation);
    const distance = Math.abs(rotation.value - 90);
    const phaseOneMs = Math.max(80, Math.round(distance * 2));
    rotation.value = withTiming(90, {
      duration: phaseOneMs,
      easing: Easing.in(Easing.quad),
    });
    swapTimer.current = setTimeout(() => {
      swapTimer.current = null;
      setIndex(nextIndex);
      setRevealed(false);
      rotation.value = withTiming(0, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
    }, phaseOneMs);
  };
  const nextCard = () =>
    changeCard(cardIndex === cards.length - 1 ? 0 : cardIndex + 1);
  const previousCard = () => changeCard(Math.max(0, cardIndex - 1));

  return (
    <View
      style={[
        ui.screen,
        ui.content,
        {
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <TopBar
        title={query.data.title}
        onBack={() =>
          studySetId
            ? router.replace({
                pathname: "/(app)/study-set/[id]",
                params: { id: studySetId },
              })
            : router.back()
        }
      />
      <View style={styles.progressRow}>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${(100 * (cardIndex + 1)) / cards.length}%` },
            ]}
          />
        </View>
        <Text style={styles.progress}>
          {cardIndex + 1} of {cards.length}
        </Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.cardCenter}
        key={card.id}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? "Show question" : "Show answer"}
          onPress={flip}
        >
          <Animated.View style={[styles.cardBox, boxAnimatedStyle]}>
            <Animated.View
              accessibilityElementsHidden={revealed}
              importantForAccessibility={
                revealed ? "no-hide-descendants" : "auto"
              }
              style={[styles.cardFace, styles.frontFace, frontStyle]}
            >
              <View onLayout={onFaceLayout("front")} style={styles.faceContent}>
                <Text style={[styles.label, styles.questionLabel]}>
                  QUESTION
                </Text>
                <Text selectable style={styles.cardText}>
                  {card.front}
                </Text>
                <Text style={ui.muted}>Tap to reveal answer</Text>
              </View>
            </Animated.View>
            <Animated.View
              accessibilityElementsHidden={!revealed}
              importantForAccessibility={
                !revealed ? "no-hide-descendants" : "auto"
              }
              style={[styles.cardFace, styles.backFace, backStyle]}
            >
              <View onLayout={onFaceLayout("back")} style={styles.faceContent}>
                <Text style={[styles.label, styles.answerLabel]}>ANSWER</Text>
                <Text selectable style={styles.cardText}>
                  {card.back}
                </Text>
                <Text style={ui.muted}>Tap to show question</Text>
              </View>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </ScrollView>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            title="Previous"
            variant="secondary"
            disabled={cardIndex === 0}
            onPress={previousCard}
          />
        </View>
        <View style={styles.action}>
          <Button
            title={cardIndex === cards.length - 1 ? "Restart" : "Next"}
            onPress={nextCard}
          />
        </View>
      </View>
    </View>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    progressRow: { flexDirection: "row", alignItems: "center", gap: 16 },
    track: {
      height: 7,
      borderRadius: 4,
      backgroundColor: palette.line,
      flex: 1,
      overflow: "hidden",
    },
    fill: { height: "100%", borderRadius: 4, backgroundColor: palette.primary },
    progress: { ...type.h3, fontSize: 14, color: palette.primary },
    scroll: { flex: 1 },
    cardCenter: {
      flexGrow: 1,
      justifyContent: "center",
      paddingVertical: 14,
      paddingHorizontal: 4,
    },
    cardBox: { position: "relative", width: "100%" },
    faceContent: {
      gap: 26,
      width: "100%",
      paddingVertical: 32,
      paddingHorizontal: 22,
      flexShrink: 0,
    },
    cardFace: {
      position: "absolute",
      inset: 0,
      borderRadius: radius.xl,
      ...shadow.raised,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.line,
      backfaceVisibility: "hidden",
      justifyContent: "center",
    },
    backFace: {
      backgroundColor: palette.primarySoft,
      borderColor: palette.line,
    },
    frontFace: { backgroundColor: palette.surface },
    label: {
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 1.5,
      textAlign: "center",
    },
    questionLabel: { color: palette.primary },
    answerLabel: { color: palette.primaryDeep },
    cardText: {
      color: palette.ink,
      ...type.title,
      fontSize: 24,
      lineHeight: 32,
      textAlign: "center",
    },
    action: { flex: 1 },
    actions: { flexDirection: "row", gap: 10 },
  });
