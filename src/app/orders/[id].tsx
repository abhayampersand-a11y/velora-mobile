import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatPrice } from '@/lib/price';
import { useOrder } from '@/lib/use-customer';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order, isLoading } = useOrder({ id });

  if (isLoading || !order) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  const currency = order.currency_code;
  const address = order.shipping_address;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle">Order #{order.display_id}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Placed {new Date(order.created_at as string).toLocaleString()}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Status: {order.status}
        </ThemedText>

        <ThemedView style={styles.section}>
          {order.items?.map((item) => (
            <ThemedView key={item.id} type="backgroundElement" style={styles.line}>
              {item.thumbnail ? (
                <Image
                  source={{ uri: item.thumbnail }}
                  style={styles.thumb}
                  contentFit="cover"
                />
              ) : (
                <ThemedView style={[styles.thumb, styles.thumbFallback]} />
              )}
              <ThemedView type="backgroundElement" style={styles.lineBody}>
                <ThemedText type="smallBold" numberOfLines={2}>
                  {item.product_title ?? item.title}
                </ThemedText>
                {item.variant_title && item.variant_title !== 'Default variant' ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.variant_title}
                  </ThemedText>
                ) : null}
                <ThemedText type="small" themeColor="textSecondary">
                  Qty {item.quantity}
                </ThemedText>
                <ThemedText type="small">
                  {formatPrice({
                    amount: item.total ?? 0,
                    currency_code: currency,
                  })}
                </ThemedText>
              </ThemedView>
            </ThemedView>
          ))}
        </ThemedView>

        {address && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">Delivery address</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {[address.first_name, address.last_name].filter(Boolean).join(' ')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {[address.address_1, address.address_2].filter(Boolean).join(', ')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {[address.city, address.province, address.postal_code]
                .filter(Boolean)
                .join(', ')}
            </ThemedText>
            {address.phone ? (
              <ThemedText type="small" themeColor="textSecondary">
                {address.phone}
              </ThemedText>
            ) : null}
          </ThemedView>
        )}

        <ThemedView type="backgroundElement" style={styles.card}>
          <Row
            label="Subtotal"
            value={formatPrice({
              amount: order.item_subtotal ?? 0,
              currency_code: currency,
            })}
          />
          <Row
            label="Shipping"
            value={formatPrice({
              amount: order.shipping_total ?? 0,
              currency_code: currency,
            })}
          />
          <Row
            label="Taxes"
            value={formatPrice({
              amount: order.tax_total ?? 0,
              currency_code: currency,
            })}
          />
          {(order.discount_total ?? 0) > 0 && (
            <Row
              label="Discount"
              value={`-${formatPrice({
                amount: order.discount_total ?? 0,
                currency_code: currency,
              })}`}
            />
          )}
          <ThemedView type="backgroundElement" style={styles.totalRow}>
            <ThemedText type="smallBold">Total</ThemedText>
            <ThemedText type="smallBold">
              {formatPrice({ amount: order.total ?? 0, currency_code: currency })}
            </ThemedText>
          </ThemedView>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.row}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="small">{value}</ThemedText>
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
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  section: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  line: {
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
  lineBody: {
    flex: 1,
    padding: Spacing.two,
    gap: 2,
  },
  card: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#88888855',
    paddingTop: Spacing.two,
    marginTop: Spacing.one,
  },
});
