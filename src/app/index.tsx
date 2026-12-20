import { useTheme } from '@/context/ThemeContext';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function Index() {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>StayFit</Text>
      <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
        Your workout. Your progress.
      </Text>

      <Pressable
        style={[styles.loginButton, { backgroundColor: theme.primaryButton }]}
        onPress={() => router.push('/(auth)/login')}
      >
        <Text style={[styles.loginButtonText, { color: theme.buttonText }]}>
          Login
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.registerButton,
          { borderColor: theme.border, backgroundColor: theme.card },
        ]}
        onPress={() => router.push('/(auth)/register')}
      >
        <Text style={[styles.registerButtonText, { color: theme.text }]}>
          Register
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 40,
  },
  loginButton: {
    width: '100%',
    height: 52,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
