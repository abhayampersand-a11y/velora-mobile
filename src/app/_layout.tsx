import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router/react-navigation";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { hydrateStorage } from '@/lib/storage';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
    },
  },
});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // The cart id lives in AsyncStorage; the data layer reads it synchronously,
    // so it must be in memory before the first screen renders.
    hydrateStorage().finally(() => {
      setReady(true);
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product/[handle]" options={{ title: '' }} />
          <Stack.Screen name="listing" options={{ title: '' }} />
          <Stack.Screen name="auth" options={{ title: 'Sign in', presentation: 'modal' }} />
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="razorpay" options={{ title: 'Payment' }} />
          <Stack.Screen
            name="order-confirmed"
            options={{ title: 'Order confirmed', headerBackVisible: false }}
          />
          <Stack.Screen name="orders/index" options={{ title: 'My orders' }} />
          <Stack.Screen name="orders/[id]" options={{ title: 'Order details' }} />
          <Stack.Screen name="addresses" options={{ title: 'Addresses' }} />
          <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
