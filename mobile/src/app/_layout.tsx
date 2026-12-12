import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { useFonts } from "expo-font";
import { onlineManager } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import NetInfo from "@react-native-community/netinfo";

import "expo-insights";
import * as Updates from "expo-updates";

import { hapticLight, hapticSuccess } from "@/lib/haptics";
import { useIsSignedIn } from "@/lib/auth-client";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

// Keep the splash visible while restoring the session on launch.
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { isDark } = useTheme();
  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? "light" : "dark"} />
      <RootNavigator />
      <UpdateBanner />
    </SafeAreaProvider>
  );
}

function UpdateBanner() {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const { isUpdateAvailable, isUpdatePending, isDownloading, isChecking } =
    Updates.useUpdates();
  const insets = useSafeAreaInsets();
  const [isProcessing, setIsProcessing] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed when a new update appears
  useEffect(() => {
    if (isUpdateAvailable || isUpdatePending) setDismissed(false);
  }, [isUpdateAvailable, isUpdatePending]);

  if (!Updates.isEnabled) return null;
  if (dismissed) return null;
  if (!isUpdateAvailable && !isUpdatePending) return null;

  const busy = isProcessing || isDownloading || isChecking;

  const onPressUpdate = async () => {
    try {
      hapticLight();
      setIsProcessing(true);
      if (isUpdatePending) {
        await Updates.reloadAsync();
      } else if (isUpdateAvailable) {
        const result = await Updates.fetchUpdateAsync();
        if (result.isNew) {
          hapticSuccess();
          await Updates.reloadAsync();
        } else {
          Alert.alert(
            "No new update",
            "You are already on the latest version.",
          );
        }
      }
    } catch (error) {
      Alert.alert(
        "Update failed",
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const title = isUpdatePending ? "Update ready" : "Update available";
  const message = isUpdatePending
    ? "Restart to apply the latest version."
    : "A new version is ready to download.";
  const buttonLabel = isUpdatePending
    ? "Restart"
    : isDownloading
      ? "Downloading…"
      : "Update";

  return (
    <View
      pointerEvents="box-none"
      style={[styles.updateOverlay, { bottom: Math.max(insets.bottom, 12) }]}
    >
      <View style={styles.updateCard}>
        <View style={styles.updateTextWrap}>
          <Text style={styles.updateTitle}>{title}</Text>
          <Text style={styles.updateMessage}>{message}</Text>
        </View>
        <View style={styles.updateActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
            onPress={() => setDismissed(true)}
            style={styles.dismissButton}
            disabled={busy}
          >
            <Text style={styles.dismissText}>Later</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
            onPress={onPressUpdate}
            disabled={busy}
            style={[styles.updateButton, busy && styles.updateButtonDisabled]}
          >
            {busy ? (
              <ActivityIndicator color={palette.onPrimary} size="small" />
            ) : (
              <Text style={styles.updateButtonText}>{buttonLabel}</Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function RootNavigator() {
  const { isSignedIn, isPending } = useIsSignedIn();
  const [fontsLoaded, fontError] = useFonts({ DMSans_700Bold });
  const loading = isPending || (!fontsLoaded && !fontError);
  const { palette } = useTheme();
  useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loading]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.bg,
        }}
      >
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(isSignedIn)}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    updateOverlay: {
      position: "absolute",
      left: 16,
      right: 16,
      alignItems: "center",
    },
    updateCard: {
      width: "100%",
      maxWidth: 480,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: palette.surface,
      borderRadius: radius.lg,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: palette.line,
      boxShadow: "0 8px 24px rgba(11, 18, 32, 0.35)",
    },
    updateTextWrap: { flex: 1, gap: 2 },
    updateTitle: {
      color: palette.ink,
      fontSize: type.h3.fontSize,
      fontWeight: "800",
    },
    updateMessage: { color: palette.muted, fontSize: 12, lineHeight: 16 },
    updateActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    dismissButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.pill,
    },
    dismissText: { color: palette.faint, fontSize: 13, fontWeight: "600" },
    updateButton: {
      minWidth: 92,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: radius.pill,
      backgroundColor: palette.primary,
    },
    updateButtonDisabled: { opacity: 0.6 },
    updateButtonText: {
      color: palette.onPrimary,
      fontSize: 13,
      fontWeight: "800",
    },
  });
