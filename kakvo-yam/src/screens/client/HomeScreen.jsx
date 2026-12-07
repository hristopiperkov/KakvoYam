import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Screen, { screenStyles } from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import {
  getDiarySessions,
  getDiaryDays,
  getFoodEntries,
} from '../../api/diary.api';

const steps = [
  {
    number: '01',
    title: 'Record what you eat',
    description: 'Add meals, snacks, drinks and quantities.',
  },
  {
    number: '02',
    title: 'Complete three days',
    description: 'Add at least one food entry to each day.',
  },
  {
    number: '03',
    title: 'Submit for review',
    description: 'Your nutritionist can review your diary and publish feedback.',
  },
];

async function fetchHomeProgress() {
  const sessions = await getDiarySessions();
  const latestSession = sessions?.[0];

  if (!latestSession) {
    return {
      hasDiary: false,
      mealCount: 0,
      daysCompleted: 0,
      status: null,
    };
  }

  const days = await getDiaryDays(latestSession.id);

  const dayStats = await Promise.all(
    (days || []).map(async (day) => {
      const entries = await getFoodEntries(day.id);

      return {
        dayNumber: Number(day.day_number),
        entryCount: entries.length,
      };
    })
  );

  return {
    hasDiary: true,
    mealCount: dayStats.reduce(
      (total, day) => total + day.entryCount,
      0
    ),
    daysCompleted: [1, 2, 3].filter((dayNumber) =>
      dayStats.some(
        (day) =>
          day.dayNumber === dayNumber && day.entryCount > 0
      )
    ).length,
    status: latestSession.status,
  };
}

export default function HomeScreen() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      fetchHomeProgress()
        .then((data) => {
          if (isActive) {
            setStats(data);
            setError('');
          }
        })
        .catch((err) => {
          if (isActive) {
            setError(
              err.message || 'Unable to load your diary progress.'
            );
          }
        })
        .finally(() => {
          if (isActive) setLoading(false);
        });

      return () => {
        isActive = false;
      };
    }, [])
  );

  async function refreshProgress() {
    setRefreshing(true);

    try {
      const data = await fetchHomeProgress();
      setStats(data);
      setError('');
    } catch (err) {
      setError(
        err.message || 'Unable to refresh your diary progress.'
      );
    } finally {
      setRefreshing(false);
    }
  }

  const daysCompleted = stats?.daysCompleted ?? 0;
  const mealCount = stats?.mealCount ?? 0;

  return (
    <Screen
      eyebrow="KAKVOYAM  /  FOOD DIARY"
      title="Fuel your body."
      subtitle="Track what you eat. Build a clearer picture of your everyday habits."
      refreshing={refreshing}
      onRefresh={() => void refreshProgress()}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroEyebrow}>YOUR THREE-DAY DIARY</Text>
          <View style={styles.liveDot} />
        </View>

        <Text style={styles.heroTitle}>
          Small details. Clearer picture.
        </Text>

        <Text style={styles.heroText}>
          Record your meals, snacks and drinks. Your nutritionist can review
          everything after you submit your completed diary.
        </Text>

        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>DIARY PROGRESS</Text>
          <Text style={styles.progressValue}>
            {loading || !stats ? '—' : `${daysCompleted} / 3 DAYS`}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          {[1, 2, 3].map((dayNumber) => (
            <View
              key={dayNumber}
              style={[
                styles.progressSegment,
                dayNumber <= daysCompleted &&
                  styles.progressSegmentDone,
              ]}
            />
          ))}
        </View>

        {stats?.status && (
          <Text style={styles.statusText}>
            Latest diary: {stats.status.toUpperCase()}
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/client/diary')}
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.buttonText}>Open my diary</Text>
          <Ionicons
            name="arrow-forward"
            size={18}
            color={Colors.black}
          />
        </Pressable>
      </View>

      {!!error && (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={Colors.danger}
          />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => void refreshProgress()}>
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>MEALS LOGGED</Text>

          {loading ? (
            <ActivityIndicator
              size="small"
              color={Colors.primary}
            />
          ) : (
            <Text style={styles.statValue}>
              {stats ? mealCount : '—'}
            </Text>
          )}

          <Text style={styles.statHint}>Latest diary</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>DAYS COMPLETED</Text>

          {loading ? (
            <ActivityIndicator
              size="small"
              color={Colors.primary}
            />
          ) : (
            <Text style={[styles.statValue, styles.greenValue]}>
              {stats ? `${daysCompleted}/3` : '—'}
            </Text>
          )}

          <Text style={styles.statHint}>
            Days with food entries
          </Text>
        </View>
      </View>

      <View style={styles.stepsSection}>
        <View style={styles.sectionHeader}>
          <Text style={screenStyles.sectionTitle}>HOW IT WORKS</Text>
          <Text style={styles.sectionHint}>3 SIMPLE STEPS</Text>
        </View>

        {steps.map((step) => (
          <View key={step.number} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>
                {step.number}
              </Text>
            </View>

            <View style={styles.stepCopy}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={screenStyles.muted}>
                {step.description}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  heroTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroEyebrow: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  liveDot: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    height: 8,
    width: 8,
  },
  heroTitle: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 31,
  },
  heroText: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  progressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  progressLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  progressValue: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    backgroundColor: '#41434A',
    borderRadius: Radius.pill,
    flex: 1,
    height: 7,
  },
  progressSegmentDone: {
    backgroundColor: Colors.primary,
  },
  statusText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  button: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
  },
  buttonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: Colors.black,
    fontSize: 14,
    fontWeight: '900',
  },
  errorCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  errorText: {
    color: Colors.danger,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
  retryText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flex: 1,
    gap: Spacing.xs,
    padding: Spacing.lg,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  statValue: {
    color: Colors.text,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  greenValue: {
    color: Colors.primary,
  },
  statHint: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  stepsSection: {
    gap: Spacing.md,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionHint: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  stepRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  stepNumber: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderColor: '#48502E',
    borderRadius: Radius.md,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  stepNumberText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  stepCopy: {
    flex: 1,
    gap: 3,
  },
  stepTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
});