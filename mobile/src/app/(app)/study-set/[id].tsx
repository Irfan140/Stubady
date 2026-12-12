import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SummaryReaderModal } from "@/components/summary-reader-modal";
import {
  Button,
  ProgressLine,
  Screen,
  Segmented,
  Sheet,
  TextField,
  TopBar,
  ErrorState,
  EmptyState,
  LoadingState,
  useUiStyles,
} from "@/components/ui";
import {
  useConversation,
  useConversations,
  useCreateSource,
  useDecks,
  useDeleteConversation,
  useDeleteSource,
  useDeleteStudySet,
  useDeleteSummary,
  useGenerateFlashcards,
  useGenerateSummary,
  useRetrySource,
  useSources,
  useStudySet,
  useSummaries,
  useUpdateStudySet,
} from "@/features/study/api";
import { getSummaryPreview } from "@/features/study/activity";
import { IntakeSheet } from "@/features/study/components/intake-sheet";
import { SetCover, SourceStatus } from "@/features/study/components/set-cover";
import {
  SourceIcon,
  sourceLabels,
} from "@/features/study/components/source-icon";
import { getSourceProgress } from "@/features/study/source-progress";
import type {
  Conversation,
  Deck,
  Source,
  Summary,
} from "@/features/study/types";
import { hapticLight, hapticMedium } from "@/lib/haptics";
import { useTheme } from "@/stores/theme-store";
import { radius, type, type Palette } from "@/theme";

type Segment = "sources" | "chats" | "decks" | "summaries";

function formatDateTime(date?: Date | null) {
  if (!date) return "";
  try {
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function StudySetHub() {
  const { id, addSource, openSummary, section } = useLocalSearchParams<{
    id: string;
    addSource?: string;
    openSummary?: string;
    section?: string;
  }>();
  const { palette } = useTheme();
  const ui = useUiStyles();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const wrapTools = width / fontScale < 310;

  const [segment, setSegment] = useState<Segment>(
    section === "decks" ? "decks" : "sources",
  );
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [reader, setReader] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [cardCount, setCardCount] = useState(12);

  const set = useStudySet(id);
  const sources = useSources(id);
  const summaries = useSummaries(id);
  const createSource = useCreateSource(id);
  const askAi = useConversation(id);
  const generateSummary = useGenerateSummary(id);
  const updateSet = useUpdateStudySet(id);
  const deleteSet = useDeleteStudySet();

  useEffect(() => {
    if (addSource === "1") {
      setIntakeOpen(true);
      router.setParams({ addSource: "0" });
    }
    // One-shot open; the param is flipped so returning here won't reopen.
  }, [addSource]);

  const summaryOpened = useRef<string | null>(null);
  useEffect(() => {
    if (typeof openSummary === "string" && openSummary.length > 0) {
      if (summaryOpened.current === openSummary) return;
      const target = summaries.items.find((s) => s.id === openSummary);
      if (target) {
        summaryOpened.current = openSummary;
        setSegment("summaries");
        setReader({
          title: `Summary · ${formatDateTime(target.createdAt)}`,
          content: target.content,
        });
        router.setParams({ openSummary: "0" });
      }
    }
  }, [openSummary, summaries.items]);

  if (set.isPending) return <LoadingState label="Opening study set…" />;
  if (set.isError)
    return (
      <ErrorState
        message={set.error.message}
        onRetry={() => {
          void set.refetch();
        }}
      />
    );

  const progress = getSourceProgress(sources);
  const { total, ready, detail } = progress;
  const canStudy = ready > 0;

  const startChat = () => {
    askAi.mutate(undefined, {
      onSuccess: (conversation) =>
        router.push({
          pathname: "/(app)/chat/[id]",
          params: { id: conversation.id, studySetId: id },
        }),
      onError: (error) => Alert.alert("Unable to start chat", error.message),
    });
  };

  const startSummary = () => {
    setSegment("summaries");
    generateSummary.mutate(undefined, {
      onSuccess: (result) =>
        setReader({
          title: `Summary · ${formatDateTime(new Date())}`,
          content: result.content,
        }),
      onError: (error) =>
        Alert.alert("Unable to generate summary", error.message),
    });
  };

  const tools = [
    {
      label: "Ask AI",
      accessibilityLabel: "Ask AI about this set",
      icon: { android: "auto_awesome", ios: "sparkles" },
      backgroundColor: palette.primary,
      color: palette.primaryInk,
      disabled: !canStudy,
      busy: askAi.isPending,
      onPress: startChat,
    },
    {
      label: "Summarize",
      accessibilityLabel: "Generate a summary",
      icon: { ios: "doc.text", android: "description" },
      backgroundColor: palette.accentSoft,
      color: palette.accent,
      disabled: !canStudy,
      busy: generateSummary.isPending,
      onPress: startSummary,
    },
    {
      label: "Practice",
      accessibilityLabel: "Practice with flashcards",
      icon: { ios: "square.stack.3d.up", android: "style" },
      backgroundColor: palette.successSoft,
      color: palette.success,
      disabled: false,
      busy: false,
      onPress: () => setSegment("decks"),
    },
  ] as const;

  const confirmDelete = () =>
    Alert.alert(
      "Delete study set?",
      "This removes the study set, its sources, and everything generated from them.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteSet.mutate(id, {
              onSuccess: () => router.replace("/(app)/(tabs)"),
              onError: (error) =>
                Alert.alert("Unable to delete study set", error.message),
            }),
        },
      ],
    );

  return (
    <Screen>
      <ScrollView
        style={{ marginTop: insets.top }}
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: 10,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 0,
          },
        ]}
        stickyHeaderIndices={[1]}
      >
        <View style={styles.heading}>
          <TopBar
            title="Study set"
            action={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Study set options"
                hitSlop={8}
                onPress={() => setMenuOpen(true)}
                style={({ pressed }) => [
                  styles.menuButton,
                  pressed && styles.pressed,
                ]}
              >
                <SymbolView
                  name={{ ios: "ellipsis", android: "more_horiz" }}
                  tintColor={palette.ink}
                  size={22}
                />
              </Pressable>
            }
          />
          <View style={styles.identity}>
            <SetCover id={id} />
            <View style={styles.identityCopy}>
              <Text
                accessibilityRole="header"
                style={styles.setTitle}
                numberOfLines={3}
              >
                {set.data.title}
              </Text>
              {total > ready && !progress.failed ? (
                <ProgressLine ready={ready} total={total} caption={detail} />
              ) : (
                <SourceStatus progress={progress} />
              )}
            </View>
          </View>

          <View style={styles.actionBar}>
            {tools.map((tool, index) => (
              <Pressable
                key={tool.label}
                accessibilityRole="button"
                accessibilityLabel={tool.accessibilityLabel}
                accessibilityState={{
                  disabled: tool.disabled || tool.busy,
                  busy: tool.busy,
                }}
                disabled={tool.disabled || tool.busy}
                onPress={tool.onPress}
                style={({ pressed }) => [
                  styles.action,
                  { backgroundColor: tool.backgroundColor },
                  wrapTools && index === 0 && styles.wideAction,
                  tool.disabled && styles.actionDisabled,
                  pressed && styles.pressed,
                ]}
              >
                {tool.busy ? (
                  <ActivityIndicator color={tool.color} size="small" />
                ) : (
                  <SymbolView
                    name={tool.icon}
                    tintColor={tool.color}
                    size={25}
                  />
                )}
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.actionText,
                    { color: index === 0 ? palette.primaryInk : palette.ink },
                  ]}
                >
                  {tool.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Native sticky headers move the direct child's styles onto a wrapper. */}
        <View>
          <View style={styles.tabs}>
            <Segmented<Segment>
              ariaLabel="Study set sections"
              value={segment}
              onChange={setSegment}
              options={[
                { value: "sources", label: "Sources" },
                { value: "chats", label: "Chats" },
                { value: "decks", label: "Decks" },
                { value: "summaries", label: "Summaries" },
              ]}
            />
          </View>
        </View>

        <View>
          {segment === "sources" ? (
            <SourcesSegment studySetId={id} onAdd={() => setIntakeOpen(true)} />
          ) : segment === "chats" ? (
            <ChatsSegment
              canStudy={canStudy}
              studySetId={id}
              onNew={startChat}
              creating={askAi.isPending}
            />
          ) : segment === "decks" ? (
            <DecksSegment
              canStudy={canStudy}
              studySetId={id}
              count={cardCount}
              onCountChange={setCardCount}
            />
          ) : (
            <SummariesSegment
              canStudy={canStudy}
              studySetId={id}
              generating={generateSummary.isPending}
              onGenerate={startSummary}
              onOpen={(title, content) => setReader({ title, content })}
            />
          )}
        </View>
      </ScrollView>

      <IntakeSheet
        visible={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        studySetId={id}
        studySetTitle={set.data.title}
        mutation={createSource}
      />

      <Sheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Study set options"
      >
        <Button
          title="Rename set"
          variant="secondary"
          onPress={() => {
            setMenuOpen(false);
            setRenameOpen(true);
          }}
        />
        <Button
          title="Delete set"
          variant="danger"
          loading={deleteSet.isPending}
          onPress={() => {
            setMenuOpen(false);
            confirmDelete();
          }}
        />
      </Sheet>

      <RenameSheet
        visible={renameOpen}
        initialTitle={set.data.title}
        saving={updateSet.isPending}
        error={updateSet.isError ? updateSet.error.message : null}
        onClose={() => setRenameOpen(false)}
        onSave={async (title) => {
          try {
            await updateSet.mutateAsync(title);
            setRenameOpen(false);
          } catch {
            /* error renders in the sheet */
          }
        }}
      />

      {reader ? (
        <SummaryReaderModal
          visible
          title={reader.title}
          content={reader.content}
          onClose={() => setReader(null)}
        />
      ) : null}
    </Screen>
  );
}

function RenameSheet({
  visible,
  initialTitle,
  saving,
  error,
  onClose,
  onSave,
}: {
  visible: boolean;
  initialTitle: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (title: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(initialTitle);
  useEffect(() => {
    if (visible) setTitle(initialTitle);
  }, [visible, initialTitle]);
  const styles = useUiStyles();
  const trimmed = title.trim();
  return (
    <Sheet visible={visible} onClose={onClose} title="Rename set">
      <TextField
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Biology — Cell structure"
        maxLength={200}
        editable={!saving}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        title="Save changes"
        loading={saving}
        disabled={trimmed.length === 0}
        onPress={() => {
          void onSave(trimmed);
        }}
      />
    </Sheet>
  );
}

function AddAction({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        hapticLight();
        onPress();
      }}
      style={({ pressed }) => [
        styles.addAction,
        disabled && styles.actionDisabled,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={palette.primary} />
      ) : (
        <SymbolView
          name={{ ios: "plus", android: "add" }}
          size={20}
          tintColor={palette.primary}
        />
      )}
      <Text style={styles.addLabel}>{label}</Text>
    </Pressable>
  );
}

function SourcesSegment({
  studySetId,
  onAdd,
}: {
  studySetId: string;
  onAdd: () => void;
}) {
  const sources = useSources(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  if (sources.isPending) return <LoadingState label="Loading sources…" />;
  if (sources.isError)
    return (
      <ErrorState
        message={sources.error.message}
        onRetry={() => {
          void sources.refetch();
        }}
      />
    );
  return (
    <View style={styles.segment}>
      <AddAction label="Add source" onPress={onAdd} />
      {sources.items.length === 0 ? (
        <EmptyState
          icon={
            <SymbolView
              name={{ ios: "doc.on.doc", android: "file_copy" }}
              size={28}
              tintColor={palette.primary}
            />
          }
          title="No sources yet"
          message="Choose a PDF, paste a note or add a web link."
        />
      ) : (
        sources.items.map((item) => (
          <SourceRow key={item.id} item={item} studySetId={studySetId} />
        ))
      )}
    </View>
  );
}

function SourceRow({ item, studySetId }: { item: Source; studySetId: string }) {
  const retry = useRetrySource(studySetId);
  const remove = useDeleteSource(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const sourceName = sourceLabels[item.type];
  const preview = item.type === "web" ? item.url : item.content;
  const statusColor =
    item.status === "ready"
      ? palette.success
      : item.status === "failed"
        ? palette.danger
        : palette.warning;
  const statusLabel =
    item.status === "pending"
      ? item.type === "pdf"
        ? "Pending"
        : "Queued"
      : item.status === "processing"
        ? "Processing"
        : item.status === "ready"
          ? "Ready"
          : "Failed";
  return (
    <View style={[styles.row, styles.sourceCard]}>
      <View style={styles.rowTop}>
        <SourceIcon kind={item.type} />
        <View style={styles.rowMain}>
          <Text numberOfLines={2} selectable style={styles.rowBody}>
            {preview || sourceName}
          </Text>
          <View style={styles.statusWrap}>
            <View style={styles.statusLabel}>
              <View
                style={[styles.statusDot, { backgroundColor: statusColor }]}
              />
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusLabel}
              </Text>
            </View>
            <Text style={styles.rowMeta} numberOfLines={1}>
              {item.type === "pdf"
                ? formatDateTime(item.updated_at)
                : sourceName}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete source"
          hitSlop={8}
          disabled={remove.isPending}
          onPress={() =>
            Alert.alert(
              "Delete source?",
              "This removes the source and its processed study material.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: () =>
                    remove.mutate(item.id, {
                      onError: (error) =>
                        Alert.alert("Unable to delete source", error.message),
                    }),
                },
              ],
            )
          }
          style={({ pressed }) => [
            styles.deleteHit,
            pressed && styles.pressed,
            remove.isPending && styles.actionDisabled,
          ]}
        >
          <SymbolView
            name={{ ios: "trash", android: "delete" }}
            tintColor={palette.muted}
            size={20}
          />
        </Pressable>
      </View>
      {item.error_message ? (
        <Text style={styles.rowError} selectable>
          {item.error_message}
        </Text>
      ) : null}
      {item.status === "failed" ||
      (item.status === "pending" && item.type === "pdf") ? (
        <Button
          title={retry.isPending ? "Retrying…" : "Retry"}
          variant="secondary"
          disabled={retry.isPending}
          onPress={() =>
            retry.mutate(item.id, {
              onError: (error) =>
                Alert.alert("Unable to retry source", error.message),
            })
          }
        />
      ) : null}
    </View>
  );
}

function ChatsSegment({
  canStudy,
  studySetId,
  onNew,
  creating,
}: {
  canStudy: boolean;
  studySetId: string;
  onNew: () => void;
  creating: boolean;
}) {
  const query = useConversations(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  if (query.isPending) return <LoadingState label="Loading chats…" />;
  if (query.isError)
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  return (
    <View style={styles.segment}>
      <AddAction
        label={creating ? "Opening…" : "New chat"}
        disabled={!canStudy}
        busy={creating}
        onPress={onNew}
      />
      {query.items.length === 0 ? (
        <EmptyState
          title="No chats yet"
          message="Ask about your sources and see where each answer comes from."
        />
      ) : (
        query.items.map((item, index) => (
          <ChatRow
            key={item.id}
            item={item}
            index={index}
            studySetId={studySetId}
          />
        ))
      )}
    </View>
  );
}

function ChatRow({
  item,
  index,
  studySetId,
}: {
  item: Conversation;
  index: number;
  studySetId: string;
}) {
  const remove = useDeleteConversation(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Resume ${item.preview || "conversation " + (index + 1)}`}
      onPress={() =>
        router.push({
          pathname: "/(app)/chat/[id]",
          params: { id: item.id, studySetId },
        })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.rowIcon, { backgroundColor: palette.primarySoft }]}>
        <SymbolView
          name={{ ios: "bubble.left", android: "chat_bubble" }}
          tintColor={palette.primary}
          size={21}
        />
      </View>
      <View style={styles.rowMain}>
        <Text style={styles.rowBody} numberOfLines={2}>
          {item.preview || "Study chat"}
        </Text>
        <Text style={styles.rowMeta}>
          {formatDateTime(item.updatedAt ?? item.createdAt) ||
            `Chat ${index + 1}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete conversation ${index + 1}`}
        hitSlop={10}
        disabled={remove.isPending}
        onPress={() =>
          Alert.alert(
            "Delete conversation?",
            "This removes its messages. This cannot be undone.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () =>
                  remove.mutate(item.id, {
                    onError: (error) =>
                      Alert.alert(
                        "Unable to delete conversation",
                        error.message,
                      ),
                  }),
              },
            ],
          )
        }
        style={styles.deleteHit}
      >
        <SymbolView
          name={{ ios: "trash", android: "delete" }}
          tintColor={palette.muted}
          size={18}
        />
      </Pressable>
    </Pressable>
  );
}

function DecksSegment({
  canStudy,
  studySetId,
  count,
  onCountChange,
}: {
  canStudy: boolean;
  studySetId: string;
  count: number;
  onCountChange: (count: number) => void;
}) {
  const query = useDecks(studySetId);
  const generate = useGenerateFlashcards(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const build = async () => {
    try {
      const result = await generate.mutateAsync(count);
      router.push({
        pathname: "/(app)/deck/[id]",
        params: { id: result.deckId, studySetId },
      });
    } catch (error) {
      Alert.alert(
        "Unable to build deck",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };
  return (
    <View style={styles.segment}>
      <View style={styles.practice}>
        <Text style={styles.practiceTitle}>Build a review deck</Text>
        <Text style={styles.practiceBody}>
          {canStudy
            ? "Choose how many flashcards to generate."
            : "You’ll need a ready source to make flashcards."}
        </Text>
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fewer cards"
            disabled={generate.isPending || count <= 1}
            onPress={() => onCountChange(Math.max(1, count - 1))}
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.stepText}>−</Text>
          </Pressable>
          <Text style={styles.stepCount}>
            {count} {count === 1 ? "card" : "cards"}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More cards"
            disabled={generate.isPending || count >= 20}
            onPress={() => onCountChange(Math.min(20, count + 1))}
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.stepText}>+</Text>
          </Pressable>
        </View>
        <Button
          title={generate.isPending ? "Building deck…" : "Build & review"}
          disabled={!canStudy}
          loading={generate.isPending}
          onPress={() => {
            hapticMedium();
            void build();
          }}
        />
      </View>
      {query.isPending ? <LoadingState label="Loading decks…" /> : null}
      {query.isError ? (
        <ErrorState
          message={query.error.message}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : (
        query.items.map((item) => (
          <DeckRow key={item.id} item={item} studySetId={studySetId} />
        ))
      )}
    </View>
  );
}

function DeckRow({ item, studySetId }: { item: Deck; studySetId: string }) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Review ${item.title}`}
      onPress={() =>
        router.push({
          pathname: "/(app)/deck/[id]",
          params: { id: item.id, studySetId },
        })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.rowIcon, { backgroundColor: palette.successSoft }]}>
        <SymbolView
          name={{ ios: "square.stack.3d.up", android: "style" }}
          tintColor={palette.success}
          size={21}
        />
      </View>
      <View style={styles.rowMain}>
        <Text style={styles.rowBody} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.rowMeta}>
          {item.cardCount} {item.cardCount === 1 ? "card" : "cards"}
          {item.createdAt ? ` · ${formatDateTime(item.createdAt)}` : ""}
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

function SummariesSegment({
  canStudy,
  studySetId,
  generating,
  onGenerate,
  onOpen,
}: {
  canStudy: boolean;
  studySetId: string;
  generating: boolean;
  onGenerate: () => void;
  onOpen: (title: string, content: string) => void;
}) {
  const query = useSummaries(studySetId);
  const remove = useDeleteSummary(studySetId);
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  if (query.isPending) return <LoadingState label="Loading summaries…" />;
  if (query.isError)
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  return (
    <View style={styles.segment}>
      <AddAction
        label={generating ? "Writing summary…" : "New summary"}
        disabled={!canStudy}
        busy={generating}
        onPress={onGenerate}
      />
      {query.items.length === 0 && !generating ? (
        <EmptyState
          title="No summaries yet"
          message="Summaries of your sources will appear here."
        />
      ) : (
        query.items.map((item, index) => (
          <SummaryRow
            key={item.id}
            item={item}
            index={query.items.length - index}
            deleting={remove.isPending}
            onDelete={() =>
              Alert.alert(
                "Delete summary?",
                "This removes the generated summary. This cannot be undone.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: () =>
                      remove.mutate(item.id, {
                        onError: (error) =>
                          Alert.alert(
                            "Unable to delete summary",
                            error.message,
                          ),
                      }),
                  },
                ],
              )
            }
            onOpen={() =>
              onOpen(
                `Summary · ${formatDateTime(item.createdAt)}`,
                item.content,
              )
            }
          />
        ))
      )}
    </View>
  );
}

function SummaryRow({
  item,
  index,
  deleting,
  onDelete,
  onOpen,
}: {
  item: Summary;
  index: number;
  deleting: boolean;
  onDelete: () => void;
  onOpen: () => void;
}) {
  const { palette } = useTheme();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Read summary ${index}`}
      onPress={onOpen}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.rowIcon, { backgroundColor: palette.accentSoft }]}>
        <SymbolView
          name={{ ios: "doc.text", android: "description" }}
          tintColor={palette.accent}
          size={21}
        />
      </View>
      <View style={styles.rowMain}>
        <Text style={styles.rowBody} numberOfLines={3}>
          {getSummaryPreview(item.content)}
        </Text>
        <Text style={styles.rowMeta}>
          {formatDateTime(item.createdAt) || `Summary ${index}`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete summary ${index}`}
        hitSlop={10}
        disabled={deleting}
        onPress={onDelete}
        style={styles.deleteHit}
      >
        <SymbolView
          name={{ ios: "trash", android: "delete" }}
          tintColor={palette.muted}
          size={18}
        />
      </Pressable>
    </Pressable>
  );
}

const makeStyles = (palette: Palette) =>
  StyleSheet.create({
    heading: { gap: 20, paddingBottom: 8 },
    identity: { flexDirection: "row", alignItems: "center", gap: 16 },
    identityCopy: { flex: 1, gap: 6 },
    setTitle: { ...type.title, color: palette.ink },
    actionBar: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    action: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 84,
      paddingHorizontal: 3,
      paddingVertical: 12,
      borderRadius: radius.lg,
    },
    wideAction: { flexBasis: "100%", flexDirection: "row", minHeight: 54 },
    actionText: { ...type.h3, fontSize: 14, textAlign: "center" },
    actionDisabled: { opacity: 0.5 },
    pressed: { opacity: 0.72 },
    tabs: { paddingVertical: 14, backgroundColor: palette.bg },
    segment: { gap: 12 },
    addAction: {
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: palette.primarySoft,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 12,
    },
    addLabel: {
      ...type.h3,
      color: palette.primaryDeep,
      fontSize: 15,
      flexShrink: 1,
    },
    menuButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.line,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: palette.surface,
      borderRadius: radius.lg,
      padding: 14,
      borderWidth: 1,
      borderColor: palette.line,
    },
    rowMain: { flex: 1, gap: 4 },
    rowTop: { flexDirection: "row", alignItems: "center", gap: 10 },
    sourceCard: {
      flexDirection: "column",
      alignItems: "stretch",
      paddingRight: 8,
    },
    statusWrap: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      columnGap: 6,
      rowGap: 2,
    },
    statusLabel: { flexDirection: "row", alignItems: "center", gap: 5 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { fontSize: 12, fontWeight: "700" },
    rowBody: {
      color: palette.ink,
      ...type.h3,
      lineHeight: 22,
    },
    rowMeta: {
      color: palette.muted,
      fontSize: 13,
      lineHeight: 18,
      flexShrink: 1,
    },
    rowError: { color: palette.danger, fontSize: 13, lineHeight: 18 },
    rowIcon: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
    },
    deleteHit: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    practice: {
      gap: 10,
      backgroundColor: palette.surface,
      borderRadius: radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: palette.line,
    },
    practiceTitle: { color: palette.ink, ...type.h2 },
    practiceBody: { color: palette.muted, fontSize: 14, lineHeight: 20 },
    stepper: { flexDirection: "row", alignItems: "center", gap: 14 },
    stepButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.pool,
    },
    stepText: { color: palette.ink, fontSize: 24, fontWeight: "700" },
    stepCount: {
      flex: 1,
      textAlign: "center",
      color: palette.ink,
      fontSize: 16,
      fontWeight: "800",
    },
  });
