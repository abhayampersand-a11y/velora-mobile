import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { HttpTypes } from '@medusajs/types';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPrice } from '@/lib/price';
import {
  useApplyPromoCode,
  useCart,
  useDeleteLineItem,
  useUpdateLineItem,
} from '@/lib/use-cart';
import { useCustomer } from '@/lib/use-customer';

function CartLine({
  item,
  currencyCode,
}: {
  item: HttpTypes.StoreCartLineItem;
  currencyCode: string;
}) {
  const theme = useTheme();
  const updateLine = useUpdateLineItem();
  const deleteLine = useDeleteLineItem();

  return (
    <ThemedView type="backgroundElement" style={styles.line}>
      {item.thumbnail ? (
        <Image source={{ uri: item.thumbnail }} style={styles.lineImage} contentFit="cover" />
      ) : (
        <ThemedView style={[styles.lineImage, styles.lineImageFallback]} />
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
        <ThemedText type="small">
          {formatPrice({ amount: item.total ?? 0, currency_code: currencyCode })}
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.lineActions}>
          <ThemedView style={styles.stepper}>
            <Pressable
              disabled={updateLine.isPending}
              onPress={() => {
                if (item.quantity <= 1) {
                  deleteLine.mutate({ line_id: item.id });
                } else {
                  updateLine.mutate({ line_id: item.id, quantity: item.quantity - 1 });
                }
              }}
              style={styles.stepperButton}>
              <Ionicons name="remove" size={16} color={theme.text} />
            </Pressable>
            <ThemedText type="smallBold">{item.quantity}</ThemedText>
            <Pressable
              disabled={updateLine.isPending}
              onPress={() =>
                updateLine.mutate({ line_id: item.id, quantity: item.quantity + 1 })
              }
              style={styles.stepperButton}>
              <Ionicons name="add" size={16} color={theme.text} />
            </Pressable>
          </ThemedView>
          <Pressable
            disabled={deleteLine.isPending}
            onPress={() => deleteLine.mutate({ line_id: item.id })}
            style={styles.stepperButton}>
            <Ionicons name="trash-outline" size={18} color={theme.textSecondary} />
          </Pressable>
        </ThemedView>
      </ThemedView>
    </ThemedView>
  );
}

export default function CartScreen() {
  const router = useRouter();
  const { data: cart, isLoading } = useCart();
  const { data: customer } = useCustomer();
  const applyPromo = useApplyPromoCode();
  const [promoCode, setPromoCode] = useState('');

  const currencyCode = cart?.currency_code ?? 'inr';
  const items = cart?.items ?? [];

  const handleApplyPromo = () => {
    const code = promoCode.trim();
    if (!code) return;
    applyPromo.mutate(
      { code },
      {
        onSuccess: () => setPromoCode(''),
        onError: () => Alert.alert('Invalid code', 'That promo code did not apply.'),
      },
    );
  };

  const handleCheckout = () => {
    if (customer) {
      router.push('/checkout');
    } else {
      router.push({ pathname: '/auth', params: { next: '/checkout' } });
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText type="title" style={styles.heading}>
          Cart
        </ThemedText>

        {isLoading && (
          <ThemedView style={styles.center}>
            <ActivityIndicator size="large" />
          </ThemedView>
        )}

        {!isLoading && items.length === 0 && (
          <ThemedView style={styles.center}>
            <ThemedText themeColor="textSecondary">Your cart is empty</ThemedText>
            <Button
              title="Browse products"
              variant="secondary"
              onPress={() => router.push('/(tabs)')}
            />
          </ThemedView>
        )}

        {!isLoading && items.length > 0 && cart && (
          <>
            <ScrollView
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}>
              {items.map((item) => (
                <CartLine key={item.id} item={item} currencyCode={currencyCode} />
              ))}

              <ThemedView style={styles.promoRow}>
                <ThemedView style={styles.promoField}>
                  <TextField
                    placeholder="Promo code"
                    value={promoCode}
                    onChangeText={setPromoCode}
                    autoCapitalize="characters"
                  />
                </ThemedView>
                <Button
                  title="Apply"
                  variant="secondary"
                  loading={applyPromo.isPending}
                  onPress={handleApplyPromo}
                />
              </ThemedView>

              <ThemedView type="backgroundElement" style={styles.summary}>
                <SummaryRow
                  label="Subtotal"
                  value={formatPrice({
                    amount: cart.item_subtotal ?? 0,
                    currency_code: currencyCode,
                  })}
                />
                {(cart.discount_total ?? 0) > 0 && (
                  <SummaryRow
                    label="Discount"
                    value={`-${formatPrice({
                      amount: cart.discount_total ?? 0,
                      currency_code: currencyCode,
                    })}`}
                  />
                )}
                <SummaryRow
                  label="Shipping"
                  value={formatPrice({
                    amount: cart.shipping_total ?? 0,
                    currency_code: currencyCode,
                  })}
                />
                <SummaryRow
                  label="Taxes"
                  value={formatPrice({
                    amount: cart.tax_total ?? 0,
                    currency_code: currencyCode,
                  })}
                />
                <ThemedView type="backgroundElement" style={styles.totalRow}>
                  <ThemedText type="smallBold">Total</ThemedText>
                  <ThemedText type="smallBold">
                    {formatPrice({
                      amount: cart.total ?? 0,
                      currency_code: currencyCode,
                    })}
                  </ThemedText>
                </ThemedView>
              </ThemedView>
            </ScrollView>

            <ThemedView style={styles.footer}>
              <Button title="Checkout" onPress={handleCheckout} />
            </ThemedView>
          </>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.summaryRow}>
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
    gap: Spacing.three,
  },
  listContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  line: {
    flexDirection: 'row',
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  lineImage: {
    width: 96,
    aspectRatio: 3 / 4,
  },
  lineImageFallback: {
    backgroundColor: '#88888822',
  },
  lineBody: {
    flex: 1,
    padding: Spacing.two,
    gap: Spacing.one,
  },
  lineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepperButton: {
    padding: Spacing.two,
  },
  promoRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-end',
  },
  promoField: {
    flex: 1,
  },
  summary: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#88888855',
    paddingTop: Spacing.two,
  },
  footer: {
    paddingVertical: Spacing.two,
  },
});
