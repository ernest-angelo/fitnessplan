import AppButton from '@/components/AppButton';
import { useAuth } from '@/context/AuthContext';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const THEME_OPTIONS: { label: string; value: ThemePreference; desc: string }[] = [
  { label: 'Light', value: 'light', desc: 'Clean white background with dark text.' },
  { label: 'Dark', value: 'dark', desc: 'Low-glare dark background with light text.' },
  { label: 'System', value: 'system', desc: 'Follow your device appearance setting.' },
];

export default function SettingsScreen() {
  const { theme, preference, setThemePreference } = useTheme();
  const { signOut, user } = useAuth();

  const handleLogout = async () => {
    const res = await signOut();
    if (!res.error) {
      router.replace('/(auth)/login');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.title, { color: theme.text }]}>Settings</Text>

      <Text style={[styles.sectionTitle, { color: theme.secondaryText }]}>
        APPEARANCE
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        {THEME_OPTIONS.map((opt, idx) => {
          const selected = preference === opt.value;
          const isLast = idx === THEME_OPTIONS.length - 1;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setThemePreference(opt.value)}
              style={[
                styles.optionRow,
                !isLast && { borderBottomWidth: 1, borderBottomColor: theme.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionLabel, { color: theme.text }]}>
                  {opt.label}
                </Text>
                <Text style={[styles.optionDesc, { color: theme.secondaryText }]}>
                  {opt.desc}
                </Text>
              </View>
              <View
                style={[
                  styles.radioOuter,
                  { borderColor: selected ? theme.text : theme.border },
                ]}
              >
                {selected && (
                  <View style={[styles.radioInner, { backgroundColor: theme.text }]} />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {user && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.secondaryText }]}>
            ACCOUNT
          </Text>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                padding: 16,
                marginBottom: 16,
              },
            ]}
          >
            <Text style={[styles.optionDesc, { color: theme.secondaryText }]}>
              Signed in as
            </Text>
            <Text style={[styles.optionLabel, { color: theme.text, marginTop: 4 }]}>
              {user.email}
            </Text>
          </View>

          <AppButton title="Logout" variant="outline" onPress={handleLogout} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: 12,
    marginTop: 8,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 24,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  optionDesc: {
    fontSize: 13,
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
