import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useCompleteCartOrder } from '@/lib/use-checkout';

/**
 * Hosts Razorpay's web checkout inside a WebView (the native Razorpay SDK
 * isn't available in Expo Go). The page posts a message on success/dismiss;
 * on success the Medusa order is completed and we jump to the confirmation.
 */
export default function RazorpayScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    order_id: string;
    key_id: string;
    amount: string;
    currency: string;
    name?: string;
    email?: string;
    contact?: string;
  }>();
  const completeOrder = useCompleteCartOrder();
  const [finishing, setFinishing] = useState(false);
  const handled = useRef(false);

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body style="background:#ffffff">
  <script>
    var options = {
      key: ${JSON.stringify(params.key_id ?? '')},
      order_id: ${JSON.stringify(params.order_id ?? '')},
      amount: ${JSON.stringify(params.amount ?? '')},
      currency: ${JSON.stringify(params.currency ?? 'INR')},
      name: "Velora",
      prefill: {
        name: ${JSON.stringify(params.name ?? '')},
        email: ${JSON.stringify(params.email ?? '')},
        contact: ${JSON.stringify(params.contact ?? '')}
      },
      handler: function (response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'success', response: response }));
      },
      modal: {
        ondismiss: function () {
          window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'dismiss' }));
        }
      }
    };
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'failed', error: response.error }));
    });
    rzp.open();
  </script>
</body>
</html>`;

  const onMessage = (event: { nativeEvent: { data: string } }) => {
    if (handled.current) return;
    let message: { event?: string; error?: { description?: string } } = {};
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message.event === 'success') {
      handled.current = true;
      setFinishing(true);
      completeOrder.mutate(undefined, {
        onSuccess: (order) => {
          router.replace({ pathname: '/order-confirmed', params: { id: order.id } });
        },
        onError: (err) => {
          setFinishing(false);
          handled.current = false;
          Alert.alert(
            'Payment received, but order failed to finalize',
            `Please contact support. ${String(err)}`,
          );
        },
      });
    } else if (message.event === 'failed') {
      handled.current = true;
      Alert.alert(
        'Payment failed',
        message.error?.description ?? 'Your payment did not go through.',
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } else if (message.event === 'dismiss') {
      handled.current = true;
      router.back();
    }
  };

  if (finishing) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" />
        <ThemedText type="small">Confirming your order…</ThemedText>
      </ThemedView>
    );
  }

  return (
    <WebView
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://checkout.razorpay.com' }}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      startInLoadingState
      renderLoading={() => (
        <ThemedView style={styles.center}>
          <ActivityIndicator size="large" />
        </ThemedView>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
});
