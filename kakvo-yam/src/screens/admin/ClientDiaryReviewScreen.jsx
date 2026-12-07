
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';

import {
  getDiarySession,
  getDiaryDays,
  getFoodEntries,
  getMealPhotoUrl,
  markDiarySessionReviewed,
} from '../../api/diary.api';

import {
  getNutritionReview,
  saveNutritionReview,
} from '../../api/nutrition.api';

async function fetchDiaryReview(clientId, sessionId) {
  if (!clientId || !sessionId) {
    throw new Error('Client or diary session reference is missing.');
  }

  const sessionData = await getDiarySession(sessionId);

  if (sessionData.client_id !== clientId) {
    throw new Error('This diary does not belong to the selected client.');
  }

  const [diaryDays, reviewData] = await Promise.all([
    getDiaryDays(sessionId),
    getNutritionReview(sessionId),
  ]);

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

  return { sessionData, daysWithEntries, reviewData };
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
  const [successMessage, setSuccessMessage] = useState('');
  const [reviewData, setReviewData] = useState(null);
  const [summary, setSummary] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    let isActive = true;

    fetchDiaryReview(clientId, sessionId)
      .then(({ sessionData, daysWithEntries, reviewData: savedReview }) => {
        if (!isActive) return;

        setError('');
        setSession(sessionData);
        setDays(daysWithEntries);
        setReviewData(savedReview);
        setSummary(savedReview?.summary || '');
        setRecommendations(savedReview?.recommendations || '');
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
      const {
        sessionData,
        daysWithEntries,
        reviewData: savedReview,
      } = await fetchDiaryReview(clientId, sessionId);

      setError('');
      setSession(sessionData);
      setDays(daysWithEntries);
      setReviewData(savedReview);
      setSummary(savedReview?.summary || '');
      setRecommendations(savedReview?.recommendations || '');
      setSuccessMessage('');
    } catch (err) {
      setError(err.message || 'Unable to load this diary review.');
    } finally {
      setRefreshing(false);
    }
  }

  async function handlePublishReview() {
    if (!session || !['submitted', 'reviewed'].includes(session.status)) {
      setError(
        'The client must submit this diary before it can be reviewed.'
      );
      return;
    }

    const normalizedRecommendations = recommendations.trim();

    if (!normalizedRecommendations) {
      setError('Add recommendations before publishing the review.');
      return;
    }

    try {
      setSavingReview(true);
      setError('');
      setSuccessMessage('');

      const savedReview = await saveNutritionReview({
        session_id: session.id,
        summary: summary.trim() || null,
        recommendations: normalizedRecommendations,
        is_published: true,
      });

      setReviewData(savedReview);

      if (session.status === 'submitted') {
        try {
          const updatedSession = await markDiarySessionReviewed(session.id);
          setSession(updatedSession);
        } catch (statusError) {
          throw new Error(
            `The review was published, but the diary status could not be updated: ${statusError.message}`
          );
        }
      }

      setSuccessMessage(
        session.status === 'submitted'
          ? 'Review published. The diary is now marked as reviewed.'
          : 'Published review updated successfully.'
      );
    } catch (err) {
      setError(err.message || 'Unable to publish the nutritionist review.');
    } finally {
      setSavingReview(false);
    }
  }

  const canPublishReview = Boolean(
    session && ['submitted', 'reviewed'].includes(session.status)
  );

  if (loading) {
    return (
      <Screen eyebrow="KAKVOYAM / NUTRITIONIST" title="Diary review.">
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.mutedText}>Loading diary review...</Text>
        </View>
      </Screen>
    );
  }

  if (error && !session) {
    return (
      <Screen eyebrow="KAKVOYAM / NUTRITIONIST" title="Diary review.">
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
      eyebrow="KAKVOYAM / NUTRITIONIST"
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

      <View style={styles.reviewCard}>
        <View style={styles.reviewHeading}>
          <View style={styles.reviewHeadingCopy}>
            <Text style={styles.reviewTitle}>NUTRITIONIST FEEDBACK</Text>
            <Text style={styles.reviewSubtitle}>
              Publish recommendations for the client after reviewing the diary.
            </Text>
          </View>

          {reviewData?.is_published && (
            <Text style={styles.publishedBadge}>PUBLISHED</Text>
          )}
        </View>

        {!canPublishReview ? (
          <View style={styles.waitingCard}>
            <Ionicons name="time-outline" size={19} color={Colors.textMuted} />
            <Text style={styles.mutedText}>
              The client has not submitted this diary yet. Feedback can be
              published after submission.
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.fieldLabel}>SUMMARY (OPTIONAL)</Text>

            <TextInput
              style={[styles.reviewInput, styles.summaryInput]}
              value={summary}
              onChangeText={(value) => {
                setSummary(value);
                setError('');
                setSuccessMessage('');
              }}
              placeholder="Brief summary of the client's food diary..."
              placeholderTextColor={Colors.textMuted}
              multiline
              maxLength={500}
              editable={!savingReview}
              textAlignVertical="top"
            />

            <Text style={styles.fieldLabel}>RECOMMENDATIONS *</Text>

            <TextInput
              style={[styles.reviewInput, styles.recommendationsInput]}
              value={recommendations}
              onChangeText={(value) => {
                setRecommendations(value);
                setError('');
                setSuccessMessage('');
              }}
              placeholder="Write practical nutrition recommendations for the client..."
              placeholderTextColor={Colors.textMuted}
              multiline
              maxLength={3000}
              editable={!savingReview}
              textAlignVertical="top"
            />

            {!!successMessage && (
              <View style={styles.successCard}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={Colors.primary}
                />
                <Text style={styles.successText}>{successMessage}</Text>
              </View>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.publishButton,
                pressed && !savingReview && styles.publishButtonPressed,
                savingReview && styles.publishButtonDisabled,
              ]}
              onPress={() => void handlePublishReview()}
              disabled={savingReview}
              accessibilityRole="button"
            >
              {savingReview ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={19}
                    color={Colors.black}
                  />
                  <Text style={styles.publishButtonText}>
                    {session.status === 'reviewed'
                      ? 'UPDATE PUBLISHED REVIEW'
                      : 'PUBLISH REVIEW & MARK AS REVIEWED'}
                  </Text>
                </>
              )}
            </Pressable>

            <Text style={styles.reviewFootnote}>
              Publishing makes the recommendations visible to the client and
              marks the diary as reviewed.
            </Text>
          </>
        )}
      </View>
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
  reviewCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  reviewHeading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'space-between',
  },
  reviewHeadingCopy: {
    flex: 1,
    gap: 4,
  },
  reviewTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  reviewSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 16,
  },
  publishedBadge: {
    color: Colors.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  waitingCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  fieldLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  reviewInput: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 12,
    lineHeight: 18,
    padding: Spacing.md,
  },
  summaryInput: {
    minHeight: 76,
  },
  recommendationsInput: {
    minHeight: 140,
  },
  publishButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 50,
    padding: Spacing.md,
  },
  publishButtonPressed: {
    opacity: 0.75,
  },
  publishButtonDisabled: {
    opacity: 0.55,
  },
  publishButtonText: {
    color: Colors.black,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  reviewFootnote: {
    color: Colors.textMuted,
    fontSize: 9,
    lineHeight: 14,
  },
  successCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  successText: {
    color: Colors.primary,
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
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