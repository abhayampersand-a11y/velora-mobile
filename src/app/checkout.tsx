import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getActivePaymentSession,
  isCod,
  isManual,
  isRazorpay,
  type RazorpaySessionData,
} from '@/lib/checkout-utils';
import { useRegion } from '@/lib/hooks';
import { formatPrice } from '@/lib/price';
import { useCart } from '@/lib/use-cart';
import {
  useApplyCodFee,
  useCompleteCartOrder,
  useInitiatePaymentSession,
  usePaymentProviders,
  useSetCartAddresses,
  useSetCartShippingMethod,
  useShippingOptions,
} from '@/lib/use-checkout';
import { useCustomer, useCustomerAddresses } from '@/lib/use-customer';

type Step = 'address' | 'shipping' | 'payment' | 'review';

const STEPS: Step[] = ['address', 'shipping', 'payment', 'review'];
const STEP_LABELS: Record<Step, string> = {
  address: 'Address',
  shipping: 'Delivery',
  payment: 'Payment',
  review: 'Review',
};

export default function CheckoutScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { country_code } = useRegion();
  const { data: cart, isLoading: cartLoading } = useCart();
  const { data: customer } = useCustomer();
  const { data: savedAddresses } = useCustomerAddresses({ enabled: !!customer });

  const [step, setStep] = useState<Step>('address');

  // ---- address form state ----
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    if (prefilled) return;
    const source = cart?.shipping_address ?? savedAddresses?.[0];
    if (customer || source) {
      setEmail((cart?.email || customer?.email) ?? '');
      setFirstName((source?.first_name || customer?.first_name) ?? '');
      setLastName((source?.last_name || customer?.last_name) ?? '');
      setAddress1(source?.address_1 ?? '');
      setAddress2(source?.address_2 ?? '');
      setCity(source?.city ?? '');
      setProvince(source?.province ?? '');
      setPostalCode(source?.postal_code ?? '');
      setPhone((source?.phone || customer?.phone) ?? '');
      setPrefilled(true);
    }
  }, [cart, customer, savedAddresses, prefilled]);

  const setAddresses = useSetCartAddresses();
  const { data: shippingOptions, isLoading: shippingLoading } = useShippingOptions({
    cart_id: step === 'shipping' || step === 'review' ? cart?.id : undefined,
  });
  const setShippingMethod = useSetCartShippingMethod();
  const { data: paymentProviders, isLoading: providersLoading } = usePaymentProviders({
    region_id: step === 'payment' || step === 'review' ? cart?.region?.id : undefined,
  });
  const initiateSession = useInitiatePaymentSession();
  const applyCodFee = useApplyCodFee();
  const completeOrder = useCompleteCartOrder();

  const [selectedShippingOption, setSelectedShippingOption] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const currency = cart?.currency_code ?? 'inr';

  // ---- handlers ----

  const handleAddressNext = () => {
    if (
      !email.trim() ||
      !firstName.trim() ||
      !address1.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      Alert.alert(
        'Missing details',
        'Email, name, address, city and PIN code are required.',
      );
      return;
    }
    setAddresses.mutate(
      {
        email: email.trim(),
        shipping_address: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          address_1: address1.trim(),
          address_2: address2.trim(),
          city: city.trim(),
          province: province.trim(),
          postal_code: postalCode.trim(),
          country_code,
          phone: phone.trim(),
        },
      },
      {
        onSuccess: () => setStep('shipping'),
        onError: (err) => Alert.alert('Could not save address', String(err)),
      },
    );
  };

  const handleShippingNext = () => {
    if (!selectedShippingOption) {
      Alert.alert('Choose delivery', 'Please select a delivery method.');
      return;
    }
    setShippingMethod.mutate(
      { shipping_option_id: selectedShippingOption },
      {
        onSuccess: () => setStep('payment'),
        onError: (err) => Alert.alert('Could not set delivery method', String(err)),
      },
    );
  };

  const handlePaymentNext = async () => {
    if (!selectedProvider) {
      Alert.alert('Choose payment', 'Please select a payment method.');
      return;
    }
    try {
      // COD carries a flat handling fee; make sure it's present/absent to match.
      await applyCodFee.mutateAsync({ enabled: isCod(selectedProvider) }).catch(() => {
        // Backend without the cod-fee route shouldn't block checkout.
      });
      await initiateSession.mutateAsync({ provider_id: selectedProvider });
      setStep('review');
    } catch (err) {
      Alert.alert('Could not prepare payment', String(err));
    }
  };

  const handlePlaceOrder = () => {
    if (!cart) return;

    const session = getActivePaymentSession(cart);
    const providerId = session?.provider_id ?? selectedProvider ?? undefined;

    if (isRazorpay(providerId)) {
      const data = session?.data as RazorpaySessionData | undefined;
      if (!data?.razorpay_order_id || !data?.key_id) {
        Alert.alert(
          'Payment not ready',
          'Please go back and re-select the payment method.',
        );
        return;
      }
      router.push({
        pathname: '/razorpay',
        params: {
          order_id: data.razorpay_order_id,
          key_id: data.key_id,
          amount: String(data.amount ?? Math.round((cart.total ?? 0) * 100)),
          currency: data.currency ?? currency.toUpperCase(),
          name: [firstName, lastName].filter(Boolean).join(' '),
          email,
          contact: phone,
        },
      });
      return;
    }

    // COD / manual: no online payment — complete directly.
    completeOrder.mutate(undefined, {
      onSuccess: (order) => {
        router.replace({ pathname: '/order-confirmed', params: { id: order.id } });
      },
      onError: (err) => Alert.alert('Could not place order', String(err)),
    });
  };

  // ---- render ----

  if (cartLoading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  if (!cart || (cart.items?.length ?? 0) === 0) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText themeColor="textSecondary">Your cart is empty</ThemedText>
        <Button title="Browse products" variant="secondary" onPress={() => router.replace('/(tabs)')} />
      </ThemedView>
    );
  }

  const currentIndex = STEPS.indexOf(step);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {/* step indicator */}
        <ThemedView style={styles.stepsRow}>
          {STEPS.map((s, i) => (
            <Pressable
              key={s}
              disabled={i >= currentIndex}
              onPress={() => setStep(s)}
              style={styles.stepChipWrap}>
              <ThemedView
                type={s === step ? 'backgroundSelected' : 'backgroundElement'}
                style={styles.stepChip}>
                <ThemedText
                  type="small"
                  themeColor={i <= currentIndex ? 'text' : 'textSecondary'}>
                  {i + 1}. {STEP_LABELS[s]}
                </ThemedText>
              </ThemedView>
            </Pressable>
          ))}
        </ThemedView>

        {step === 'address' && (
          <ThemedView style={styles.form}>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField label="First name" value={firstName} onChangeText={setFirstName} />
            <TextField label="Last name" value={lastName} onChangeText={setLastName} />
            <TextField label="Address" value={address1} onChangeText={setAddress1} />
            <TextField
              label="Apartment, floor, etc. (optional)"
              value={address2}
              onChangeText={setAddress2}
            />
            <TextField label="City" value={city} onChangeText={setCity} />
            <TextField label="State" value={province} onChangeText={setProvince} />
            <TextField
              label="PIN code"
              value={postalCode}
              onChangeText={setPostalCode}
              keyboardType="number-pad"
            />
            <TextField
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Button
              title="Continue to delivery"
              loading={setAddresses.isPending}
              onPress={handleAddressNext}
            />
          </ThemedView>
        )}

        {step === 'shipping' && (
          <ThemedView style={styles.form}>
            {shippingLoading && <ActivityIndicator />}
            {(shippingOptions ?? []).map((option) => {
              const selected = selectedShippingOption === option.id;
              return (
                <Pressable key={option.id} onPress={() => setSelectedShippingOption(option.id)}>
                  <ThemedView
                    type={selected ? 'backgroundSelected' : 'backgroundElement'}
                    style={[styles.optionRow, selected && { borderColor: theme.text }]}>
                    <ThemedText type="smallBold">{option.name}</ThemedText>
                    <ThemedText type="small">
                      {formatPrice({
                        amount: option.amount ?? 0,
                        currency_code: currency,
                      })}
                    </ThemedText>
                  </ThemedView>
                </Pressable>
              );
            })}
            {!shippingLoading && (shippingOptions ?? []).length === 0 && (
              <ThemedText themeColor="textSecondary">
                No delivery options available for this address.
              </ThemedText>
            )}
            <Button
              title="Continue to payment"
              loading={setShippingMethod.isPending}
              onPress={handleShippingNext}
            />
          </ThemedView>
        )}

        {step === 'payment' && (
          <ThemedView style={styles.form}>
            {providersLoading && <ActivityIndicator />}
            {(paymentProviders ?? []).map((provider) => {
              const selected = selectedProvider === provider.id;
              const label = isCod(provider.id)
                ? 'Cash on Delivery (₹50 fee)'
                : isRazorpay(provider.id)
                  ? 'Pay online (UPI / Card / Netbanking)'
                  : isManual(provider.id)
                    ? 'Manual payment'
                    : provider.id;
              return (
                <Pressable key={provider.id} onPress={() => setSelectedProvider(provider.id)}>
                  <ThemedView
                    type={selected ? 'backgroundSelected' : 'backgroundElement'}
                    style={[styles.optionRow, selected && { borderColor: theme.text }]}>
                    <ThemedText type="smallBold">{label}</ThemedText>
                  </ThemedView>
                </Pressable>
              );
            })}
            <Button
              title="Continue to review"
              loading={initiateSession.isPending || applyCodFee.isPending}
              onPress={handlePaymentNext}
            />
          </ThemedView>
        )}

        {step === 'review' && (
          <ThemedView style={styles.form}>
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">Deliver to</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[firstName, lastName].filter(Boolean).join(' ')} · {phone}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {[address1, address2, city, province, postalCode]
                  .filter(Boolean)
                  .join(', ')}
              </ThemedText>
            </ThemedView>

            <ThemedView type="backgroundElement" style={styles.card}>
              {(cart.items ?? []).map((item) => (
                <ThemedView key={item.id} type="backgroundElement" style={styles.reviewRow}>
                  <ThemedText type="small" numberOfLines={1} style={styles.reviewTitle}>
                    {item.quantity} × {item.product_title ?? item.title}
                  </ThemedText>
                  <ThemedText type="small">
                    {formatPrice({ amount: item.total ?? 0, currency_code: currency })}
                  </ThemedText>
                </ThemedView>
              ))}
              <ThemedView type="backgroundElement" style={styles.reviewRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Shipping
                </ThemedText>
                <ThemedText type="small">
                  {formatPrice({
                    amount: cart.shipping_total ?? 0,
                    currency_code: currency,
                  })}
                </ThemedText>
              </ThemedView>
              <ThemedView type="backgroundElement" style={styles.totalRow}>
                <ThemedText type="smallBold">Total</ThemedText>
                <ThemedText type="smallBold">
                  {formatPrice({ amount: cart.total ?? 0, currency_code: currency })}
                </ThemedText>
              </ThemedView>
            </ThemedView>

            <Button
              title={
                isRazorpay(
                  getActivePaymentSession(cart)?.provider_id ??
                    selectedProvider ??
                    undefined,
                )
                  ? 'Pay now'
                  : 'Place order'
              }
              loading={completeOrder.isPending}
              onPress={handlePlaceOrder}
            />
          </ThemedView>
        )}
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
    gap: Spacing.three,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  stepsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  stepChipWrap: {
    flexGrow: 1,
  },
  stepChip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one + 2,
    borderRadius: Spacing.two,
    alignItems: 'center',
  },
  form: {
    gap: Spacing.two,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  card: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  reviewTitle: {
    flex: 1,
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
