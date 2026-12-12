import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  TabHeading,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  useUiStyles,
} from "@/components/ui";
import { useStudySets } from "@/features/study/api";
import { StudySetRow } from "@/features/study/components/study-set-row";
import { useTheme } from "@/stores/theme-store";

export default function Library() {
  const { palette } = useTheme();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const query = useStudySets();

  if (query.isPending) return <LoadingState label="Opening your library…" />;
  if (query.isError)
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );

  const sets = [...query.items].sort(
    (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
  );

  return (
    <Screen>
      <FlatList
        contentContainerStyle={[
          ui.content,
          {
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 12,
            flexGrow: sets.length === 0 ? 1 : undefined,
          },
        ]}
        data={sets}
        keyExtractor={(item) => item.id}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage)
            void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            tintColor={palette.primary}
            onRefresh={() => {
              void query.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 20, marginBottom: 8 }}>
            <TabHeading title="Library" />
            {sets.length > 0 ? (
              <Button
                title="New study set"
                icon={
                  <SymbolView
                    name={{ ios: "plus", android: "add" }}
                    size={20}
                    tintColor={palette.primaryInk}
                  />
                }
                onPress={() => router.push("/(app)/new-study-set")}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={
              <SymbolView
                name={{ ios: "books.vertical", android: "library_books" }}
                tintColor={palette.primary}
                size={30}
              />
            }
            title="No study sets yet"
            message="Keep notes, chats and flashcards for each subject together."
            action={
              <Button
                title="Create a study set"
                onPress={() => router.push("/(app)/new-study-set")}
              />
            }
          />
        }
        renderItem={({ item }) => <StudySetRow item={item} />}
      />
    </Screen>
  );
}
