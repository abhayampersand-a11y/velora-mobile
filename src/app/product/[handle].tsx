import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import type { HttpTypes } from '@medusajs/types';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useProduct, useRegion } from '@/lib/hooks';
import { getPricesForVariant } from '@/lib/price';
import { useAddToCart } from '@/lib/use-cart';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ProductScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const router = useRouter();
  const theme = useTheme();
  const { region, country_code } = useRegion();
  const { data: product, isLoading, error } = useProduct({
    handle,
    region_id: region?.id,
  });
  const addToCart = useAddToCart();

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);

  // The variant whose option values all match the current selection.
  const selectedVariant = useMemo(() => {
    if (!product?.variants) return undefined;
    const optionCount = product.options?.length ?? 0;
    if (Object.keys(selectedOptions).length < optionCount) return undefined;
    return product.variants.find((variant) =>
      variant.options?.every(
        (variantOption) =>
          selectedOptions[variantOption.option_id ?? ''] === variantOption.value,
      ),
    );
  }, [product, selectedOptions]);

  // Single-variant products need no selection.
  const effectiveVariant =
    product?.variants?.length === 1 ? product.variants[0] : selectedVariant;

  const price = getPricesForVariant(effectiveVariant ?? undefined);
  const fallbackPrice = getPricesForVariant(
    product?.variants?.find((v) => !!v.calculated_price),
  );
  const shownPrice = price ?? fallbackPrice;

  const images =
    product?.images && product.images.length > 0
      ? product.images
      : product?.thumbnail
        ? [{ id: 'thumb', url: product.thumbnail }]
        : [];

  const handleAdd = () => {
    if (!effectiveVariant) {
      Alert.alert('Choose options', 'Please select all options first.');
      return;
    }
    addToCart.mutate(
      {
        variant_id: effectiveVariant.id,
        quantity,
        country_code,
      },
      {
        onSuccess: () => {
          Alert.alert('Added to cart', `${product?.title} × ${quantity}`, [
            { text: 'Keep shopping', style: 'cancel' },
            { text: 'View cart', onPress: () => router.push('/(tabs)/cart') },
          ]);
        },
        onError: (err) => {
          Alert.alert('Could not add to cart', String(err));
        },
      },
    );
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (error || !product) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText type="smallBold">Product not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: product.title ?? '' }} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {images.length > 0 && (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}>
            {images.map((image) => (
              <Image
                key={image.id}
                source={{ uri: image.url }}
                style={styles.image}
                contentFit="cover"
                transition={200}
              />
            ))}
          </ScrollView>
        )}

        <ThemedView style={styles.body}>
          <ThemedText type="subtitle">{product.title}</ThemedText>

          {shownPrice && (
            <ThemedView style={styles.priceRow}>
              <ThemedText type="default">{shownPrice.calculated_price}</ThemedText>
              {shownPrice.price_type === 'sale' &&
                shownPrice.calculated_price_number <
                  shownPrice.original_price_number && (
                  <>
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      style={styles.strikethrough}>
                      {shownPrice.original_price}
                    </ThemedText>
                    <ThemedText type="smallBold" style={styles.saleTag}>
                      -{shownPrice.percentage_diff}%
                    </ThemedText>
                  </>
                )}
            </ThemedView>
          )}

          {(product.options ?? [])
            .filter((option) => (product.variants?.length ?? 0) > 1)
            .map((option) => (
              <ThemedView key={option.id} style={styles.optionBlock}>
                <ThemedText type="smallBold">{option.title}</ThemedText>
                <ThemedView style={styles.chipsRow}>
                  {option.values?.map((value) => {
                    const selected = selectedOptions[option.id] === value.value;
                    return (
                      <Pressable
                        key={value.id}
                        onPress={() =>
                          setSelectedOptions((prev) => ({
                            ...prev,
                            [option.id]: value.value,
                          }))
                        }>
                        <ThemedView
                          type={selected ? 'backgroundSelected' : 'backgroundElement'}
                          style={[
                            styles.chip,
                            selected && { borderColor: theme.text },
                          ]}>
                          <ThemedText type="small">{value.value}</ThemedText>
                        </ThemedView>
                      </Pressable>
                    );
                  })}
                </ThemedView>
              </ThemedView>
            ))}

          <ThemedView style={styles.qtyRow}>
            <ThemedText type="smallBold">Quantity</ThemedText>
            <ThemedView type="backgroundElement" style={styles.stepper}>
              <Pressable
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.stepperButton}>
                <Ionicons name="remove" size={18} color={theme.text} />
              </Pressable>
              <ThemedText type="smallBold">{quantity}</ThemedText>
              <Pressable
                onPress={() => setQuantity((q) => q + 1)}
                style={styles.stepperButton}>
                <Ionicons name="add" size={18} color={theme.text} />
              </Pressable>
            </ThemedView>
          </ThemedView>

          <Button
            title={addToCart.isPending ? 'Adding…' : 'Add to cart'}
            loading={addToCart.isPending}
            onPress={handleAdd}
          />

          {product.description ? (
            <ThemedView style={styles.descriptionBlock}>
              <ThemedText type="smallBold">Description</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {product.description}
              </ThemedText>
            </ThemedView>
          ) : null}
        </ThemedView>
      </ScrollView>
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
  image: {
    width: SCREEN_WIDTH,
    aspectRatio: 3 / 4,
  },
  body: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  saleTag: {
    color: '#16a34a',
  },
  optionBlock: {
    gap: Spacing.two,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  stepperButton: {
    padding: Spacing.two,
  },
  descriptionBlock: {
    gap: Spacing.one,
  },
});
