import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { getPublishedNutritionReview } from '../../api/nutrition.api';

import {
  getDiarySessions,
  getDiaryDays,
  getFoodEntries,
  createDiarySession,
  submitDiarySession,
} from '../../api/diary.api';

// -----------------------------------------------------------------------------
// Data fetching
// -----------------------------------------------------------------------------

async function fetchDiarySessionWithDays(session) {
  // Review loading is deliberately isolated from diary loading. If the client
  // SELECT policy is missing, their diary history can still load normally.
  const [days, reviewResult] = await Promise.all([
    getDiaryDays(session.id),
    getPublishedNutritionReview(session.id)
      .then((review) => ({ review, loadFailed: false }))
      .catch(() => ({ review: null, loadFailed: true })),
  ]);

  const daysWithCounts = await Promise.all(
    (days || []).map(async (day) => {
      const entries = await getFoodEntries(day.id);

      return {
        ...day,
        entryCount: entries.length,
      };
    })
  );

  return {
    ...session,
    days: daysWithCounts,
    publishedReview: reviewResult.review,
    reviewLoadFailed: reviewResult.loadFailed,
  };
}

async function fetchDiarySessionsWithDays() {
  const data = await getDiarySessions();

  return Promise.all(
    (data || []).map(fetchDiarySessionWithDays)
  );
}

// -----------------------------------------------------------------------------
// Diary progress
// -----------------------------------------------------------------------------

function getDiaryProgress(session) {
  const days = session.days || [];

  const daysByNumber = new Map(
    days.map((day) => [Number(day.day_number), day])
  );

  const expectedDays = [1, 2, 3];

  const completedDays = expectedDays.filter(
    (dayNumber) =>
      (daysByNumber.get(dayNumber)?.entryCount || 0) > 0
  ).length;

  const canSubmit =
    days.length === 3 &&
    expectedDays.every(
      (dayNumber) =>
        (daysByNumber.get(dayNumber)?.entryCount || 0) > 0
    );

  return {
    completedDays,
    canSubmit,
  };
}

// -----------------------------------------------------------------------------
// Formatting helpers
// -----------------------------------------------------------------------------

function formatDatabaseDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// -----------------------------------------------------------------------------
// Status colors
// -----------------------------------------------------------------------------

const statusColors = {
  draft: Colors.textMuted,
  submitted: '#E5B84B',
  reviewed: Colors.success,
};

// -----------------------------------------------------------------------------
// Diary Screen
// -----------------------------------------------------------------------------

export default function DiaryScreen() {
  const router = useRouter();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);

  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // ---------------------------------------------------------------------------
  // Automatically refresh diaries when returning to the screen
  // ---------------------------------------------------------------------------

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      fetchDiarySessionsWithDays()
        .then((sessionsWithDays) => {
          if (!isActive) return;

          setError('');
          setSessions(sessionsWithDays);
        })
        .catch((err) => {
          if (isActive) {
            setError(
              err.message || 'Unable to load your food diaries.'
            );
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

  // ---------------------------------------------------------------------------
  // Pull to refresh
  // ---------------------------------------------------------------------------

  async function refreshDiaries() {
    setRefreshing(true);

    try {
      const sessionsWithDays = await fetchDiarySessionsWithDays();

      setError('');
      setSessions(sessionsWithDays);
    } catch (err) {
      setError(err.message || 'Unable to load your food diaries.');
    } finally {
      setRefreshing(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Date picker
  // ---------------------------------------------------------------------------

  function handleDateChange(event, selectedDate) {
    if (Platform.OS !== 'ios') {
      setShowDatePicker(false);
    }

    if (event.type === 'set' && selectedDate) {
      setStartDate(selectedDate);
    }
  }

  // ---------------------------------------------------------------------------
  // Create diary
  // ---------------------------------------------------------------------------

  async function handleCreateDiary() {
    try {
      setCreating(true);
      setError('');
      setSuccessMessage('');

      const newSession = await createDiarySession(
        formatDatabaseDate(startDate)
      );

      const newSessionWithDetails =
        await fetchDiarySessionWithDays(newSession);

      setSessions((previous) => [
        newSessionWithDetails,
        ...previous,
      ]);

      setSuccessMessage(
        'Your three-day diary has been created.'
      );
    } catch (err) {
      setError(
        err.message || 'Unable to create your diary.'
      );
    } finally {
      setCreating(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Submit diary
  // ---------------------------------------------------------------------------

  async function performSubmitDiary(session) {
    if (submittingId) return;

    try {
      setSubmittingId(session.id);
      setError('');
      setSuccessMessage('');

      const updatedSession = await submitDiarySession(session.id);

      setSessions((previous) =>
        previous.map((item) =>
          item.id === session.id
            ? { ...item, ...updatedSession }
            : item
        )
      );

      setSuccessMessage(
        'Your diary has been submitted to your nutritionist.'
      );
    } catch (err) {
      setError(
        err.message ||
          'Unable to submit your diary. Please try again.'
      );
    } finally {
      setSubmittingId(null);
    }
  }

  // ---------------------------------------------------------------------------
  // Confirm submission
  // ---------------------------------------------------------------------------

  function confirmSubmitDiary(session) {
    if (submittingId) return;

    const { canSubmit } = getDiaryProgress(session);

    if (!canSubmit) {
      setError(
        'Add at least one food entry to each of the three days before submitting.'
      );
      return;
    }

    Alert.alert(
      'Submit your three-day diary?',
      'After submission, you will no longer be able to edit or delete its food entries. Your nutritionist will be able to review it.',
      [
        {
          text: 'Keep editing',
          style: 'cancel',
        },
        {
          text: 'Submit diary',
          onPress: () => void performSubmitDiary(session),
        },
      ]
    );
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  function openDiaryDay(dayId) {
    router.push(`/client/diary/${dayId}`);
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <Screen
      eyebrow="YOUR FOOD LOG"
      title="Three days. One picture."
      subtitle="Record what you eat across three days. Your progress can be saved as you go."
      refreshing={refreshing}
      onRefresh={() => void refreshDiaries()}
    >
      {/* Diary overview */}

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>
            DIARY OVERVIEW
          </Text>

          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: sessions[0]
                    ? statusColors[sessions[0].status] ||
                      Colors.textMuted
                    : Colors.textMuted,
                },
              ]}
            />

            <Text style={styles.statusText}>
              {sessions[0]?.status?.toUpperCase() ||
                'NOT STARTED'}
            </Text>
          </View>
        </View>

        <View style={styles.summaryBottom}>
          <View>
            <Text style={styles.summaryValue}>
              {sessions.length}
            </Text>

            <Text style={styles.summaryCaption}>
              TOTAL DIARIES
            </Text>
          </View>

          <Ionicons
            name="calendar-outline"
            size={34}
            color={Colors.primary}
          />
        </View>
      </View>

      {/* Create new diary */}

      <View style={styles.createCard}>
        <Text style={styles.sectionTitle}>
          START A NEW DIARY
        </Text>

        <Text style={styles.description}>
          Choose the first day of your three-day food diary.
        </Text>

        <Pressable
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
          disabled={creating}
        >
          <Ionicons
            name="calendar-outline"
            size={20}
            color={Colors.primary}
          />

          <Text style={styles.dateButtonText}>
            {formatDate(formatDatabaseDate(startDate))}
          </Text>

          <Ionicons
            name="chevron-down"
            size={18}
            color={Colors.textMuted}
          />
        </Pressable>

        {showDatePicker && (
          <View style={styles.pickerContainer}>
            <DateTimePicker
              value={startDate}
              mode="date"
              display={
                Platform.OS === 'ios' ? 'spinner' : 'calendar'
              }
              maximumDate={new Date()}
              onChange={handleDateChange}
              themeVariant="dark"
            />

            {Platform.OS === 'ios' && (
              <Pressable
                style={styles.pickerDone}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.pickerDoneText}>
                  DONE
                </Text>
              </Pressable>
            )}
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.createButton,
            (pressed || creating) && styles.buttonPressed,
          ]}
          onPress={handleCreateDiary}
          disabled={creating}
        >
          {creating ? (
            <ActivityIndicator color={Colors.black} />
          ) : (
            <>
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={Colors.black}
              />

              <Text style={styles.createButtonText}>
                CREATE 3-DAY DIARY
              </Text>
            </>
          )}
        </Pressable>
      </View>

      {/* Success message */}

      {!!successMessage && (
        <View style={styles.successCard}>
          <Ionicons
            name="checkmark-circle-outline"
            size={20}
            color={Colors.primary}
          />

          <Text style={styles.successText}>
            {successMessage}
          </Text>
        </View>
      )}

      {/* Error message */}

      {!!error && (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={20}
            color={Colors.danger}
          />

          <Text style={styles.errorText}>
            {error}
          </Text>
        </View>
      )}

      {/* Diary history */}

      <View style={styles.daysSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            YOUR DIARY HISTORY
          </Text>

          <Text style={styles.sectionHint}>
            PULL DOWN TO REFRESH
          </Text>
        </View>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.stateText}>
              Loading your diaries...
            </Text>
          </View>
        ) : sessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="book-outline"
              size={32}
              color={Colors.textMuted}
            />

            <Text style={styles.emptyTitle}>
              No diaries yet
            </Text>

            <Text style={styles.stateText}>
              Create your first three-day food diary above.
            </Text>
          </View>
        ) : (
          sessions.map((session) => {
            const {
              completedDays,
              canSubmit,
            } = getDiaryProgress(session);

            const isSubmitting = submittingId === session.id;

            return (
              <View
                key={session.id}
                style={styles.sessionSection}
              >
                {/* Session heading */}

                <View style={styles.sessionHeader}>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionTitle}>
                      Diary starting {formatDate(session.start_date)}
                    </Text>

                    <Text style={styles.sessionSubtitle}>
                      Three consecutive days
                    </Text>
                  </View>

                  <View style={styles.sessionStatus}>
                    <Text
                      style={[
                        styles.sessionStatusText,
                        {
                          color:
                            statusColors[session.status] ||
                            Colors.textMuted,
                        },
                      ]}
                    >
                      {(session.status || 'unknown').toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Diary days */}

                {(session.days || []).map((day) => (
                  <Pressable
                    key={day.id}
                    style={({ pressed }) => [
                      styles.dayCard,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => openDiaryDay(day.id)}
                  >
                    <View style={styles.dayNumber}>
                      <Text style={styles.dayNumberText}>
                        {String(day.day_number).padStart(2, '0')}
                      </Text>
                    </View>

                    <View style={styles.dayCopy}>
                      <Text style={styles.dayTitle}>
                        Day {day.day_number}
                      </Text>

                      <Text style={styles.daySubtitle}>
                        {formatDate(day.diary_date)} ·{' '}
                        {day.entryCount || 0}{' '}
                        {(day.entryCount || 0) === 1
                          ? 'entry'
                          : 'entries'}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={Colors.textMuted}
                    />
                  </Pressable>
                ))}

                {/* Submission progress and button */}

                {session.status === 'draft' && (
                  <View style={styles.submitPanel}>
                    <View style={styles.submitCopy}>
                      <Text style={styles.submitTitle}>
                        {completedDays} of 3 days completed
                      </Text>

                      <View style={styles.progressTrack}>
                        {[1, 2, 3].map((dayNumber) => (
                          <View
                            key={dayNumber}
                            style={[
                              styles.progressSegment,
                              dayNumber <= completedDays &&
                                styles.progressSegmentDone,
                            ]}
                          />
                        ))}
                      </View>

                      <Text style={styles.submitHint}>
                        Add at least one food entry to each day to enable submission.
                      </Text>
                    </View>

                    <Pressable
                      style={({ pressed }) => [
                        styles.submitButton,
                        (!canSubmit || isSubmitting) &&
                          styles.submitButtonDisabled,
                        pressed &&
                          canSubmit &&
                          styles.buttonPressed,
                      ]}
                      onPress={() => confirmSubmitDiary(session)}
                      disabled={!canSubmit || isSubmitting}
                      accessibilityRole="button"
                    >
                      {isSubmitting ? (
                        <ActivityIndicator color={Colors.black} />
                      ) : (
                        <>
                          <Ionicons
                            name="send-outline"
                            size={17}
                            color={Colors.black}
                          />

                          <Text style={styles.submitButtonText}>
                            SUBMIT TO NUTRITIONIST
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                )}

                {/* Submitted status */}

                {session.status === 'submitted' && (
                  <View style={styles.statusNotice}>
                    <Ionicons
                      name="time-outline"
                      size={19}
                      color="#E5B84B"
                    />

                    <Text style={styles.statusNoticeText}>
                      Submitted to your nutritionist. Your diary is now read-only.
                    </Text>
                  </View>
                )}

                {/* Reviewed status */}

                {session.status === 'reviewed' && (
                  <View style={styles.statusNotice}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={19}
                      color={Colors.success}
                    />

                    <Text style={styles.statusNoticeText}>
                      Your nutritionist has reviewed this diary.
                    </Text>
                  </View>
                )}

                {/* Published nutritionist feedback */}

                {session.publishedReview?.is_published ? (
                  <View style={styles.reviewCard}>
                    <View style={styles.reviewCardHeader}>
                      <View style={styles.reviewHeading}>
                        <Ionicons
                          name="clipboard-outline"
                          size={21}
                          color={Colors.primary}
                        />
                        <Text style={styles.reviewTitle}>
                          NUTRITIONIST FEEDBACK
                        </Text>
                      </View>

                      <Text style={styles.reviewPublishedBadge}>
                        PUBLISHED
                      </Text>
                    </View>

                    {!!session.publishedReview.summary?.trim() && (
                      <View style={styles.reviewContentSection}>
                        <Text style={styles.reviewFieldLabel}>
                          SUMMARY
                        </Text>
                        <Text style={styles.reviewBodyText}>
                          {session.publishedReview.summary}
                        </Text>
                      </View>
                    )}

                    {!!session.publishedReview.recommendations?.trim() && (
                      <View style={styles.reviewContentSection}>
                        <Text style={styles.reviewFieldLabel}>
                          RECOMMENDATIONS
                        </Text>
                        <Text style={styles.reviewBodyText}>
                          {session.publishedReview.recommendations}
                        </Text>
                      </View>
                    )}
                  </View>
                ) : session.status !== 'draft' && session.reviewLoadFailed ? (
                  <View style={styles.reviewNotice}>
                    <Ionicons
                      name="alert-circle-outline"
                      size={19}
                      color={Colors.textMuted}
                    />
                    <Text style={styles.reviewNoticeText}>
                      Feedback could not be loaded. Pull down to refresh. If
                      this continues, the app&apos;s client read permissions may
                      need to be checked.
                    </Text>
                  </View>
                ) : session.status === 'reviewed' ? (
                  <View style={styles.reviewNotice}>
                    <Ionicons
                      name="information-circle-outline"
                      size={19}
                      color={Colors.textMuted}
                    />
                    <Text style={styles.reviewNoticeText}>
                      No published feedback is available yet. Pull down to
                      refresh if your nutritionist has just published it.
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      {/* Helpful information */}

      <View style={styles.tipCard}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={Colors.primary}
        />

        <Text style={styles.tipText}>
          Include meals, snacks, drinks and approximate quantities. Every
          detail helps your nutritionist understand your eating habits.
        </Text>
      </View>
    </Screen>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.lg,
    padding: Spacing.xl,
  },
  summaryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  statusPill: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statusDot: {
    borderRadius: Radius.pill,
    height: 6,
    width: 6,
  },
  statusText: {
    color: Colors.text,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  summaryBottom: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryValue: {
    color: Colors.primary,
    fontSize: 38,
    fontWeight: '900',
  },
  summaryCaption: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  createCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  description: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 19,
  },
  dateButton: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  dateButtonText: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  pickerContainer: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    overflow: 'hidden',
    padding: Spacing.sm,
  },
  pickerDone: {
    alignItems: 'flex-end',
    padding: Spacing.sm,
  },
  pickerDoneText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  createButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 50,
    padding: Spacing.md,
  },
  createButtonText: {
    color: Colors.black,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  buttonPressed: {
    opacity: 0.65,
  },
  successCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  successText: {
    color: Colors.primary,
    flex: 1,
    fontSize: 12,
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
    fontSize: 12,
  },
  daysSection: {
    gap: Spacing.md,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionHint: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sessionSection: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  sessionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.xs,
  },
  sessionInfo: {
    flex: 1,
    gap: 4,
  },
  sessionTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  sessionSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  sessionStatus: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  sessionStatusText: {
    fontSize: 9,
    fontWeight: '900',
  },
  dayCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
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
    fontSize: 14,
    fontWeight: '800',
  },
  daySubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
    marginVertical: Spacing.xs,
  },
  progressSegment: {
    backgroundColor: '#41434A',
    borderRadius: Radius.pill,
    flex: 1,
    height: 6,
  },
  progressSegmentDone: {
    backgroundColor: Colors.primary,
  },
  submitPanel: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    marginTop: Spacing.xs,
    padding: Spacing.md,
  },
  submitCopy: {
    gap: 4,
  },
  submitTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
  },
  submitHint: {
    color: Colors.textMuted,
    fontSize: 10,
    lineHeight: 16,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 48,
    padding: Spacing.md,
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitButtonText: {
    color: Colors.black,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  statusNotice: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    padding: Spacing.md,
  },
  statusNoticeText: {
    color: Colors.textMuted,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    marginTop: Spacing.xs,
    padding: Spacing.lg,
  },
  reviewCardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'space-between',
  },
  reviewHeading: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  reviewTitle: {
    color: Colors.text,
    flex: 1,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  reviewPublishedBadge: {
    color: Colors.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  reviewContentSection: {
    gap: Spacing.xs,
  },
  reviewFieldLabel: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  reviewBodyText: {
    color: Colors.text,
    fontSize: 12,
    lineHeight: 19,
  },
  reviewNotice: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    padding: Spacing.md,
  },
  reviewNoticeText: {
    color: Colors.textMuted,
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
  },
  stateContainer: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  stateText: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  tipCard: {
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  tipText: {
    color: Colors.textMuted,
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
  },
});