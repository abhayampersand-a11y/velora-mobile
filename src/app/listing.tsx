import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet } from 'react-native';

import { ProductCard } from '@/components/product-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useProducts, useRegion } from '@/lib/hooks';

export default function ListingScreen() {
  const { q, category_id, collection_id, title } = useLocalSearchParams<{
    q?: string;
    category_id?: string;
    collection_id?: string;
    title?: string;
  }>();
  const { region } = useRegion();
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProducts({ region_id: region?.id, q, category_id, collection_id });

  const products = data?.pages.flatMap((page) => page.products) ?? [];
  const count = data?.pages[0]?.count ?? 0;

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: title || 'Products' }} />

      {isLoading && (
        <ThemedView style={styles.center}>
          <ActivityIndicator size="large" />
        </ThemedView>
      )}

      {error && !isLoading && (
        <ThemedView style={styles.center}>
          <ThemedText type="smallBold">Something went wrong</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {String(error)}
          </ThemedText>
        </ThemedView>
      )}

      {!isLoading && !error && (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.column}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <ProductCard product={item} />}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <ThemedText type="small" themeColor="textSecondary">
              {count} product{count === 1 ? '' : 's'}
            </ThemedText>
          }
          ListEmptyComponent={
            <ThemedView style={styles.center}>
              <ThemedText themeColor="textSecondary">No products found</ThemedText>
            </ThemedView>
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator style={styles.footerSpinner} />
            ) : null
          }
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
  },
  column: {
    gap: Spacing.three,
  },
  listContent: {
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  footerSpinner: {
    paddingVertical: Spacing.three,
  },
});
