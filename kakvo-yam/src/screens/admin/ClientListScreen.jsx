
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { getClients } from '../../api/profile.api';

export default function ClientListScreen() {
  const router = useRouter();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      getClients()
        .then((data) => {
          if (!isActive) return;
          setError('');
          setClients(data || []);
        })
        .catch((err) => {
          if (isActive) {
            setError(err.message || 'Unable to load clients.');
          }
        })
        .finally(() => {
          if (isActive) {
            setLoading(false);
            setRefreshing(false);
          }
        });

      return () => {
        isActive = false;
      };
    }, [])
  );

  async function loadClients() {
    try {
      const data = await getClients();
      setError('');
      setClients(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load clients.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function retryLoading() {
    setLoading(true);
    setError('');
    void loadClients();
  }

  function refreshClients() {
    setRefreshing(true);
    void loadClients();
  }

  function openClient(clientId) {
    router.push({
      pathname: '/admin/clients/[clientId]',
      params: { clientId },
    });
  }

  return (
    <Screen
      eyebrow="KAKVOYAM / NUTRITIONIST"
      title="Clients."
      subtitle="Manage your clients and review their nutrition progress."
      refreshing={refreshing}
      onRefresh={refreshClients}
    >
      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>REGISTERED CLIENTS</Text>
          <Text style={styles.summaryNumber}>
            {loading ? '...' : clients.length}
          </Text>
        </View>

        <View style={styles.summaryIcon}>
          <Text style={styles.summaryIconText}>👥</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>ALL CLIENTS</Text>
        <Text style={styles.sectionHint}>PULL DOWN TO REFRESH</Text>
      </View>

      {loading && clients.length === 0 && (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Loading clients...</Text>
        </View>
      )}

      {!!error && (
        <View style={styles.stateCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            style={styles.retryButton}
            onPress={retryLoading}
          >
            <Text style={styles.retryText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && clients.length === 0 && (
        <View style={styles.stateCard}>
          <Text style={styles.emptyTitle}>No clients yet</Text>
          <Text style={styles.stateText}>
            Registered client accounts will appear here.
          </Text>
        </View>
      )}

      {clients.map((client) => {
        const initials = client.full_name
          ?.trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0])
          .join('')
          .toUpperCase() || 'CL';

        return (
          <Pressable
            key={client.id}
            style={({ pressed }) => [
              styles.clientCard,
              pressed && styles.clientCardPressed,
            ]}
            onPress={() => openClient(client.id)}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>

            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>
                {client.full_name || 'Unnamed client'}
              </Text>
              <Text style={styles.clientEmail}>{client.email}</Text>
            </View>

            <View style={styles.clientArrow}>
              <Text style={styles.arrowText}>›</Text>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.lg,
  },
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  summaryNumber: {
    color: Colors.text,
    fontSize: 32,
    fontWeight: '900',
    marginTop: Spacing.xs,
  },
  summaryIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.lg,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  summaryIconText: {
    fontSize: 24,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  sectionHint: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  clientCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  clientCardPressed: {
    opacity: 0.65,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '900',
  },
  clientInfo: {
    flex: 1,
    gap: 5,
  },
  clientName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  clientEmail: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  clientArrow: {
    paddingHorizontal: Spacing.xs,
  },
  arrowText: {
    color: Colors.textMuted,
    fontSize: 28,
  },
  stateContainer: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  stateText: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  errorText: {
    color: Colors.danger || '#FF5555',
    fontSize: 13,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  retryText: {
    color: Colors.black,
    fontSize: 11,
    fontWeight: '900',
  },
});