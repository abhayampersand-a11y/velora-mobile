import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatPrice } from '@/lib/price';
import { useCustomer, useCustomerOrders } from '@/lib/use-customer';

export default function OrdersScreen() {
  const router = useRouter();
  const { data: customer } = useCustomer();
  const { data: orders, isLoading } = useCustomerOrders({ enabled: !!customer });

  if (isLoading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={orders ?? []}
        keyExtractor={(order) => order.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <ThemedView style={styles.center}>
            <ThemedText themeColor="textSecondary">No orders yet</ThemedText>
          </ThemedView>
        }
        renderItem={({ item: order }) => {
          const firstItem = order.items?.[0];
          return (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/orders/[id]', params: { id: order.id } })
              }
              style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView type="backgroundElement" style={styles.orderCard}>
                {firstItem?.thumbnail ? (
                  <Image
                    source={{ uri: firstItem.thumbnail }}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ) : (
                  <ThemedView style={[styles.thumb, styles.thumbFallback]} />
                )}
                <ThemedView type="backgroundElement" style={styles.orderBody}>
                  <ThemedText type="smallBold">
                    Order #{order.display_id}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {new Date(order.created_at as string).toLocaleDateString()} ·{' '}
                    {order.items?.length ?? 0} item
                    {(order.items?.length ?? 0) === 1 ? '' : 's'}
                  </ThemedText>
                  <ThemedText type="small">
                    {formatPrice({
                      amount: order.total ?? 0,
                      currency_code: order.currency_code,
                    })}
                  </ThemedText>
                </ThemedView>
              </ThemedView>
            </Pressable>
          );
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.six,
  },
  listContent: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  orderCard: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  thumb: {
    width: 72,
    aspectRatio: 3 / 4,
  },
  thumbFallback: {
    backgroundColor: '#88888822',
  },
  orderBody: {
    flex: 1,
    padding: Spacing.two,
    gap: Spacing.one,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
