import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useRegion } from '@/lib/hooks';
import {
  useAddAddress,
  useCustomer,
  useCustomerAddresses,
  useDeleteAddress,
} from '@/lib/use-customer';

export default function AddressesScreen() {
  const theme = useTheme();
  const { country_code } = useRegion();
  const { data: customer } = useCustomer();
  const { data: addresses } = useCustomerAddresses({ enabled: !!customer });
  const addAddress = useAddAddress();
  const deleteAddress = useDeleteAddress();

  const [showForm, setShowForm] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');

  const handleAdd = () => {
    if (!firstName.trim() || !address1.trim() || !city.trim() || !postalCode.trim()) {
      Alert.alert('Missing details', 'Name, address, city and PIN code are required.');
      return;
    }
    addAddress.mutate(
      {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        address_1: address1.trim(),
        address_2: address2.trim() || undefined,
        city: city.trim(),
        province: province.trim() || undefined,
        postal_code: postalCode.trim(),
        country_code,
        phone: phone.trim() || undefined,
      },
      {
        onSuccess: () => {
          setShowForm(false);
          setFirstName('');
          setLastName('');
          setAddress1('');
          setAddress2('');
          setCity('');
          setProvince('');
          setPostalCode('');
          setPhone('');
        },
        onError: (err) => Alert.alert('Could not save address', String(err)),
      },
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {(addresses ?? []).map((address) => (
          <ThemedView key={address.id} type="backgroundElement" style={styles.card}>
            <ThemedView type="backgroundElement" style={styles.cardHeader}>
              <ThemedText type="smallBold">
                {[address.first_name, address.last_name].filter(Boolean).join(' ')}
              </ThemedText>
              <Pressable
                onPress={() =>
                  Alert.alert('Delete address', 'Remove this address?', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => deleteAddress.mutate({ id: address.id }),
                    },
                  ])
                }>
                <Ionicons name="trash-outline" size={18} color={theme.textSecondary} />
              </Pressable>
            </ThemedView>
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
        ))}

        {(addresses ?? []).length === 0 && !showForm && (
          <ThemedText themeColor="textSecondary" style={styles.empty}>
            No saved addresses yet.
          </ThemedText>
        )}

        {showForm ? (
          <ThemedView style={styles.form}>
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
              label="Phone (optional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Button
              title="Save address"
              loading={addAddress.isPending}
              onPress={handleAdd}
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setShowForm(false)}
            />
          </ThemedView>
        ) : (
          <Button title="Add new address" onPress={() => setShowForm(true)} />
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  card: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.four,
  },
  form: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
