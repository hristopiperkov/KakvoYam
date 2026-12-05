import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { getAdminDashboardStats } from '../../api/admin.api';

const statItems = [
  {
    key: 'totalClients',
    label: 'TOTAL CLIENTS',
    icon: 'people-outline',
  },
  {
    key: 'totalDiaries',
    label: 'TOTAL DIARIES',
    icon: 'book-outline',
  },
  {
    key: 'pendingReviews',
    label: 'PENDING REVIEWS',
    icon: 'time-outline',
  },
  {
    key: 'reviewedDiaries',
    label: 'REVIEWED DIARIES',
    icon: 'checkmark-circle-outline',
  },
];

export default function AdminDashboardScreen() {
  const router = useRouter();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const data = await getAdminDashboardStats();
      setStats(data);
    } catch (err) {
      setError(
        err.message || 'Unable to load dashboard statistics.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    getAdminDashboardStats()
      .then((data) => {
        if (isActive) {
          setStats(data);
        }
      })
      .catch((err) => {
        if (isActive) {
          setError(
            err.message || 'Unable to load dashboard statistics.'
          );
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <Screen
      eyebrow="KAKVOYAM / ADMIN"
      title="Dashboard."
      subtitle="An overview of your clients and nutrition diary activity."
      refreshing={refreshing}
      onRefresh={() => loadStats(true)}
    >
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeIcon}>
          <Ionicons
            name="grid-outline"
            size={24}
            color={Colors.primary}
          />
        </View>

        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeTitle}>
            Practice overview
          </Text>
          <Text style={styles.welcomeSubtitle}>
            Monitor client activity and submitted diaries.
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          KEY STATISTICS
        </Text>

        <Text style={styles.sectionHint}>
          LIVE DATA
        </Text>
      </View>

      <View style={styles.statsGrid}>
        {statItems.map((item) => (
          <View key={item.key} style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={styles.statIcon}>
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <Ionicons
                name="trending-up-outline"
                size={17}
                color={Colors.textMuted}
              />
            </View>

            <Text style={styles.statValue}>
              {stats ? stats[item.key] : '—'}
            </Text>

            <Text style={styles.statLabel}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {loading && !stats && (
        <View style={styles.stateCard}>
          <ActivityIndicator
            size="small"
            color={Colors.primary}
          />
          <Text style={styles.stateText}>
            Loading dashboard statistics...
          </Text>
        </View>
      )}

      {!!error && (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={20}
            color={Colors.danger || '#FF5555'}
          />

          <View style={styles.errorCopy}>
            <Text style={styles.errorTitle}>
              Unable to refresh dashboard
            </Text>
            <Text style={styles.errorText}>
              {error}
            </Text>
          </View>

          <Pressable
            onPress={() => loadStats()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          QUICK ACTIONS
        </Text>
      </View>

      <Pressable
        onPress={() => router.push('/admin/clients')}
        style={({ pressed }) => [
          styles.actionCard,
          pressed && styles.actionPressed,
        ]}
      >
        <View style={styles.actionIcon}>
          <Ionicons
            name="people-outline"
            size={23}
            color={Colors.primary}
          />
        </View>

        <View style={styles.actionCopy}>
          <Text style={styles.actionTitle}>
            Manage clients
          </Text>
          <Text style={styles.actionSubtitle}>
            View client accounts and open their diary records.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={21}
          color={Colors.textMuted}
        />
      </Pressable>

      <View style={styles.footerCard}>
        <Ionicons
          name="information-circle-outline"
          size={19}
          color={Colors.primary}
        />
        <Text style={styles.footerText}>
          Select a client to view their three-day food diary
          and attached meal photographs.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  welcomeCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  welcomeIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.lg,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  welcomeCopy: {
    flex: 1,
    gap: 5,
  },
  welcomeTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  welcomeSubtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  sectionHint: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  statCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
    gap: Spacing.sm,
    minWidth: '46%',
    padding: Spacing.lg,
  },
  statTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  statValue: {
    color: Colors.text,
    fontSize: 30,
    fontWeight: '900',
    marginTop: Spacing.xs,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  stateText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  errorCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  errorCopy: {
    flex: 1,
    gap: 4,
  },
  errorTitle: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  errorText: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  retryText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  actionCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  actionCopy: {
    flex: 1,
    gap: 5,
  },
  actionTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  actionSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 16,
  },
  footerCard: {
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  footerText: {
    color: Colors.textMuted,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
});