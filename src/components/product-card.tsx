import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import type { HttpTypes } from '@medusajs/types';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getProductPrice } from '@/lib/price';

export function ProductCard({ product }: { product: HttpTypes.StoreProduct }) {
  const router = useRouter();
  const { cheapestPrice } = getProductPrice({ product });
  const onSale =
    cheapestPrice &&
    cheapestPrice.price_type === 'sale' &&
    cheapestPrice.calculated_price_number < cheapestPrice.original_price_number;

  return (
    <Pressable
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      onPress={() =>
        router.push({
          pathname: '/product/[handle]',
          params: { handle: product.handle ?? '' },
        })
      }>
      <ThemedView type="backgroundElement" style={styles.card}>
        {product.thumbnail ? (
          <Image
            source={{ uri: product.thumbnail }}
            style={styles.thumbnail}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <ThemedView style={[styles.thumbnail, styles.thumbnailFallback]}>
            <ThemedText type="small">No image</ThemedText>
          </ThemedView>
        )}
        <ThemedView type="backgroundElement" style={styles.cardBody}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {product.title}
          </ThemedText>
          {cheapestPrice ? (
            <ThemedView type="backgroundElement" style={styles.priceRow}>
              <ThemedText type="small">{cheapestPrice.calculated_price}</ThemedText>
              {onSale ? (
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  style={styles.strikethrough}>
                  {cheapestPrice.original_price}
                </ThemedText>
              ) : null}
            </ThemedView>
          ) : null}
        </ThemedView>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  card: {
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    aspectRatio: 3 / 4,
  },
  thumbnailFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    padding: Spacing.two,
    gap: Spacing.one,
  },
  priceRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
});
