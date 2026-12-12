import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";

import { Button, TextField, TopBar, useUiStyles } from "@/components/ui";
import { useCreateStudySet } from "@/features/study/api";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";

const schema = z.object({
  title: z.string().trim().min(1, "Add a title").max(200),
});
type Input = z.infer<typeof schema>;

export default function NewStudySet() {
  const { palette } = useTheme();
  const ui = useUiStyles();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const insets = useSafeAreaInsets();
  const create = useCreateStudySet();
  const form = useForm<Input>({
    resolver: zodResolver(schema),
    defaultValues: { title: "" },
  });
  const submit = async ({ title }: Input) => {
    try {
      const result = await create.mutateAsync(title);
      router.replace({
        pathname: "/(app)/study-set/[id]",
        params: { id: result.id },
      });
    } catch {
      /* mutation error is rendered below */
    }
  };
  return (
    <KeyboardAvoidingView
      style={ui.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: Math.max(insets.top, 12) + 4,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          },
        ]}
      >
        <TopBar title="New study set" />
        <View style={styles.hero}>
          <View style={styles.book}>
            <SymbolView
              name={{ ios: "books.vertical", android: "library_books" }}
              tintColor={palette.primary}
              size={30}
            />
          </View>
          <Text style={styles.title}>What are you studying?</Text>
          <Text style={ui.muted}>
            Choose a subject, course or exam. You can add sources next.
          </Text>
        </View>
        <View style={styles.form}>
          <Controller
            control={form.control}
            name="title"
            render={({ field, fieldState }) => (
              <TextField
                label="Study set name"
                autoFocus
                placeholder="e.g. Cell biology"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                returnKeyType="done"
                onSubmitEditing={() => {
                  void form.handleSubmit(submit)();
                }}
                error={fieldState.error?.message}
                editable={!create.isPending}
              />
            )}
          />
          <Button
            title="Create study set"
            loading={create.isPending}
            onPress={() => {
              void form.handleSubmit(submit)();
            }}
          />
          {create.isError ? (
            <Text style={styles.error} selectable>
              {create.error.message}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    hero: { gap: 10, alignItems: "center", paddingVertical: 12 },
    book: {
      width: 64,
      height: 64,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.lg,
      backgroundColor: palette.primarySoft,
      marginBottom: 4,
    },
    form: { gap: 18 },
    title: { ...type.title, color: palette.ink, textAlign: "center" },
    error: { color: palette.danger, fontSize: 13 },
  });
