import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { formatPrice } from '@/lib/price';
import { useOrder } from '@/lib/use-customer';

export default function OrderConfirmedScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order } = useOrder({ id });

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.center}>
        <Ionicons name="checkmark-circle" size={72} color="#16a34a" />
        <ThemedText type="subtitle" style={styles.centerText}>
          Thank you!
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          Your order has been placed successfully.
        </ThemedText>

        {order && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">Order #{order.display_id}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {order.items?.length ?? 0} item
              {(order.items?.length ?? 0) === 1 ? '' : 's'} ·{' '}
              {formatPrice({
                amount: order.total ?? 0,
                currency_code: order.currency_code,
              })}
            </ThemedText>
            {order.email ? (
              <ThemedText type="small" themeColor="textSecondary">
                Confirmation sent to {order.email}
              </ThemedText>
            ) : null}
          </ThemedView>
        )}

        <Button
          title="View my orders"
          variant="secondary"
          onPress={() => router.replace('/orders')}
        />
        <Button
          title="Continue shopping"
          onPress={() => router.replace('/(tabs)')}
        />
      </ThemedView>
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
    gap: Spacing.three,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  card: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
});
