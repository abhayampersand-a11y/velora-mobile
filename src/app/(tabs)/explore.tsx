import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useCategories, useCollections } from '@/lib/hooks';

export default function ExploreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const { data: categories } = useCategories();
  const { data: collections } = useCollections();

  const submitSearch = () => {
    const q = search.trim();
    if (!q) return;
    router.push({ pathname: '/listing', params: { q, title: `“${q}”` } });
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <ThemedText type="title" style={styles.heading}>
            Explore
          </ThemedText>

          <TextField
            placeholder="Search products…"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            autoCapitalize="none"
          />

          {categories && categories.length > 0 && (
            <>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Categories
              </ThemedText>
              {categories.map((category) => (
                <Pressable
                  key={category.id}
                  onPress={() =>
                    router.push({
                      pathname: '/listing',
                      params: { category_id: category.id, title: category.name },
                    })
                  }
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.row}>
                    <ThemedText>{category.name}</ThemedText>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={theme.textSecondary}
                    />
                  </ThemedView>
                </Pressable>
              ))}
            </>
          )}

          {collections && collections.length > 0 && (
            <>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Collections
              </ThemedText>
              {collections.map((collection) => (
                <Pressable
                  key={collection.id}
                  onPress={() =>
                    router.push({
                      pathname: '/listing',
                      params: {
                        collection_id: collection.id,
                        title: collection.title,
                      },
                    })
                  }
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedView type="backgroundElement" style={styles.row}>
                    <ThemedText>{collection.title}</ThemedText>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={theme.textSecondary}
                    />
                  </ThemedView>
                </Pressable>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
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
  content: {
    gap: Spacing.two,
    paddingBottom: Spacing.four,
  },
  heading: {
    paddingVertical: Spacing.three,
  },
  sectionTitle: {
    fontSize: 22,
    lineHeight: 30,
    marginTop: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
});
