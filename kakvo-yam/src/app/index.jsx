import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import useAuth from '../contexts/auth-context/useAuth';
import { Colors, Spacing } from '../constants/theme';

export default function IndexRoute() {
  const {
    loading,
    isAuthenticated,
    role,
    error,
    refreshProfile,
  } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/auth/login" />;
  }

  if (role === 'client') {
    return <Redirect href="/client" />;
  }

  if (role === 'admin') {
    return <Redirect href="/admin" />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.errorTitle}>
        Unable to load your account
      </Text>

      <Text style={styles.errorText}>
        {error || 'Your account profile could not be found. Please try again.'}
      </Text>

      <Text
        style={styles.retryButton}
        onPress={refreshProfile}
      >
        TRY AGAIN
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  loadingText: {
    color: Colors.textMuted,
    marginTop: Spacing.md,
    fontSize: 14,
  },
  errorTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },
  errorText: {
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryButton: {
    color: Colors.primary,
    fontWeight: '800',
    marginTop: Spacing.xl,
  },
});
