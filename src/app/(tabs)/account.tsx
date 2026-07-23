import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCustomer, useLogout } from '@/lib/use-customer';

export default function AccountScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { data: customer, isLoading } = useCustomer();
  const logout = useLogout();

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => logout.mutate(),
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText type="title" style={styles.heading}>
          Account
        </ThemedText>

        {isLoading && (
          <ThemedView style={styles.center}>
            <ActivityIndicator size="large" />
          </ThemedView>
        )}

        {!isLoading && !customer && (
          <ThemedView style={styles.center}>
            <ThemedText themeColor="textSecondary" style={styles.centerText}>
              Sign in with your mobile number to see your orders, addresses and
              profile.
            </ThemedText>
            <Button title="Sign in" onPress={() => router.push('/auth')} />
          </ThemedView>
        )}

        {!isLoading && customer && (
          <ThemedView style={styles.menu}>
            <ThemedView type="backgroundElement" style={styles.profileCard}>
              <ThemedText type="smallBold">
                {[customer.first_name, customer.last_name].filter(Boolean).join(' ') ||
                  'Welcome'}
              </ThemedText>
              {customer.email ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {customer.email}
                </ThemedText>
              ) : null}
              {customer.phone ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {customer.phone}
                </ThemedText>
              ) : null}
            </ThemedView>

            <MenuRow
              icon="cube-outline"
              label="My orders"
              onPress={() => router.push('/orders')}
              color={theme.textSecondary}
            />
            <MenuRow
              icon="location-outline"
              label="Addresses"
              onPress={() => router.push('/addresses')}
              color={theme.textSecondary}
            />
            <MenuRow
              icon="person-circle-outline"
              label="Edit profile"
              onPress={() => router.push('/profile')}
              color={theme.textSecondary}
            />

            <Button
              title="Sign out"
              variant="secondary"
              loading={logout.isPending}
              onPress={handleLogout}
              style={styles.logout}
            />
          </ThemedView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color: string;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView type="backgroundElement" style={styles.menuRow}>
        <Ionicons name={icon} size={20} color={color} />
        <ThemedText style={styles.menuLabel}>{label}</ThemedText>
        <Ionicons name="chevron-forward" size={16} color={color} />
      </ThemedView>
    </Pressable>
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
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  menu: {
    gap: Spacing.two,
  },
  profileCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
  },
  menuLabel: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  logout: {
    marginTop: Spacing.three,
  },
});
