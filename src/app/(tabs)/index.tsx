import { ActivityIndicator, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProductCard } from '@/components/product-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useProducts, useRegion } from '@/lib/hooks';

export default function HomeScreen() {
  const { region, isLoading: regionLoading, error: regionError } = useRegion();
  const {
    data,
    isLoading: productsLoading,
    error: productsError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
  } = useProducts({ region_id: region?.id });

  const products = data?.pages.flatMap((page) => page.products) ?? [];
  const error = regionError ?? productsError;
  const isLoading = regionLoading || productsLoading;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText type="title" style={styles.heading}>
          Velora
        </ThemedText>

        {isLoading && (
          <ThemedView style={styles.center}>
            <ActivityIndicator size="large" />
            <ThemedText type="small">Loading products…</ThemedText>
          </ThemedView>
        )}

        {error && !isLoading && (
          <ThemedView style={styles.center}>
            <ThemedText type="smallBold">Could not reach the store</ThemedText>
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
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            onEndReachedThreshold={0.4}
            refreshing={isRefetching}
            onRefresh={refetch}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator style={styles.footerSpinner} />
              ) : null
            }
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
  heading: {
    paddingVertical: Spacing.three,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  column: {
    gap: Spacing.three,
  },
  listContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
  footerSpinner: {
    paddingVertical: Spacing.three,
  },
});
