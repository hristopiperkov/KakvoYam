import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';

import {
  getDiarySession,
  getDiaryDays,
  getFoodEntries,
  getMealPhotoUrl,
} from '../../api/diary.api';


async function fetchDiaryReview(clientId, sessionId) {
  if (!clientId || !sessionId) {
    throw new Error('Client or diary session reference is missing.');
  }

  const sessionData = await getDiarySession(sessionId);

  if (sessionData.client_id !== clientId) {
    throw new Error('This diary does not belong to the selected client.');
  }

  const diaryDays = await getDiaryDays(sessionId);

  const daysWithEntries = await Promise.all(
    diaryDays.map(async (day) => {
      const entries = await getFoodEntries(day.id);

      const entriesWithPhotos = await Promise.all(
        entries.map(async (entry) => {
          if (!entry.photo_path) {
            return { ...entry, photoUrl: null };
          }

          try {
            const photoUrl = await getMealPhotoUrl(entry.photo_path);
            return { ...entry, photoUrl };
          } catch {
            return { ...entry, photoUrl: null };
          }
        })
      );

      return {
        ...day,
        entries: entriesWithPhotos,
      };
    })
  );

  return { sessionData, daysWithEntries };
}

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatMealType(value) {
  return (value || 'other')
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function ClientDiaryReviewScreen({ clientId, sessionId }) {
  const [session, setSession] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    fetchDiaryReview(clientId, sessionId)
      .then(({ sessionData, daysWithEntries }) => {
        if (!isActive) return;

        setError('');
        setSession(sessionData);
        setDays(daysWithEntries);
      })
      .catch((err) => {
        if (isActive) {
          setError(err.message || 'Unable to load this diary review.');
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
  }, [clientId, sessionId]);

  async function refreshReview() {
    setRefreshing(true);

    try {
      const { sessionData, daysWithEntries } = await fetchDiaryReview(
        clientId,
        sessionId
      );
      setError('');
      setSession(sessionData);
      setDays(daysWithEntries);
    } catch (err) {
      setError(err.message || 'Unable to load this diary review.');
    } finally {
      setRefreshing(false);
    }
  }

  if (loading) {
    return (
      <Screen eyebrow="KAKVOYAM / ADMIN" title="Diary review.">
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.mutedText}>Loading diary review...</Text>
        </View>
      </Screen>
    );
  }

  if (error && !session) {
    return (
      <Screen eyebrow="KAKVOYAM / ADMIN" title="Diary review.">
        <View style={styles.stateCard}>
          <Ionicons
            name="alert-circle-outline"
            size={32}
            color={Colors.danger || '#FF5555'}
          />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </Screen>
    );
  }

  const totalEntries = days.reduce(
    (total, day) => total + day.entries.length,
    0
  );

  return (
    <Screen
      eyebrow="KAKVOYAM / ADMIN"
      title="Diary review."
      subtitle={`Session starting ${formatDate(session.start_date)}`}
      refreshing={refreshing}
      onRefresh={() => void refreshReview()}
    >
      <View style={styles.overviewCard}>
        <View style={styles.overviewHeader}>
          <View style={styles.overviewIcon}>
            <Ionicons
              name="clipboard-outline"
              size={25}
              color={Colors.primary}
            />
          </View>

          <View style={styles.overviewCopy}>
            <Text style={styles.overviewTitle}>Three-day food diary</Text>
            <Text style={styles.overviewSubtitle}>
              Client ID: {clientId.slice(0, 8)}...
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{days.length}</Text>
            <Text style={styles.statLabel}>DAYS</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.stat}>
            <Text style={styles.statValue}>{totalEntries}</Text>
            <Text style={styles.statLabel}>FOOD ENTRIES</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.stat}>
            <Text style={[styles.statusValue, styles[session.status] || {}]}>
              {session.status.toUpperCase()}
            </Text>
            <Text style={styles.statLabel}>STATUS</Text>
          </View>
        </View>
      </View>

      {!!error && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {session.submitted_at && (
        <View style={styles.submittedCard}>
          <Ionicons
            name="checkmark-circle-outline"
            size={19}
            color={Colors.primary}
          />
          <Text style={styles.submittedText}>
            Submitted {formatDate(session.submitted_at.slice(0, 10))}
          </Text>
        </View>
      )}

      {days.map((day) => (
        <View key={day.id} style={styles.daySection}>
          <View style={styles.dayHeader}>
            <View style={styles.dayNumber}>
              <Text style={styles.dayNumberText}>
                {String(day.day_number).padStart(2, '0')}
              </Text>
            </View>

            <View style={styles.dayCopy}>
              <Text style={styles.dayTitle}>Day {day.day_number}</Text>
              <Text style={styles.dayDate}>
                {formatDate(day.diary_date)}
              </Text>
            </View>

            <Text style={styles.entryCount}>
              {day.entries.length} ENTRIES
            </Text>
          </View>

          {day.entries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.mutedText}>
                No meals recorded for this day.
              </Text>
            </View>
          ) : (
            day.entries.map((entry) => (
              <View key={entry.id} style={styles.entryCard}>
                <View style={styles.entryHeader}>
                  <View style={styles.mealBadge}>
                    <Text style={styles.mealBadgeText}>
                      {formatMealType(entry.meal_type)}
                    </Text>
                  </View>

                  {!!entry.meal_time && (
                    <Text style={styles.mealTime}>
                      {entry.meal_time.slice(0, 5)}
                    </Text>
                  )}
                </View>

                <Text style={styles.foodName}>{entry.food_name}</Text>

                <Text style={styles.quantity}>
                  {entry.quantity} {entry.unit}
                  {entry.is_homemade ? ' · Homemade' : ''}
                </Text>

                {!!entry.preparation && (
                  <Text style={styles.description}>
                    Preparation: {entry.preparation}
                  </Text>
                )}

                {!!entry.notes && (
                  <Text style={styles.description}>
                    Notes: {entry.notes}
                  </Text>
                )}

                {!!entry.photoUrl && (
                  <Image
                    source={{ uri: entry.photoUrl }}
                    style={styles.mealPhoto}
                    resizeMode="cover"
                  />
                )}

                {!!entry.photo_path && !entry.photoUrl && (
                  <Text style={styles.mutedText}>
                    Meal photo unavailable.
                  </Text>
                )}
              </View>
            ))
          )}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  overviewCard: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.lg,
    padding: Spacing.lg,
  },
  overviewHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  overviewIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  overviewCopy: {
    flex: 1,
    gap: 4,
  },
  overviewTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  overviewSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  statsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
    gap: 5,
  },
  statValue: {
    color: Colors.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  statDivider: {
    backgroundColor: Colors.border,
    height: 35,
    width: 1,
  },
  statusValue: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
  },
  draft: {
    color: Colors.textMuted,
  },
  submitted: {
    color: '#E5B84B',
  },
  reviewed: {
    color: Colors.success,
  },
  submittedCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  submittedText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  daySection: {
    gap: Spacing.md,
  },
  dayHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  dayNumber: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  dayNumberText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  dayCopy: {
    flex: 1,
    gap: 4,
  },
  dayTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  dayDate: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  entryCount: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
  },
  entryCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  entryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  mealBadge: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  mealBadgeText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
  },
  mealTime: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  foodName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  quantity: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  description: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  mealPhoto: {
    borderRadius: Radius.md,
    height: 190,
    width: '100%',
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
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
  mutedText: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
  },
  errorText: {
    color: Colors.danger || '#FF5555',
    fontSize: 12,
    textAlign: 'center',
  },
});