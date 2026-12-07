import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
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
import { getProfile } from '../../api/profile.api';
import { getDiarySessions } from '../../api/diary.api';

const goalLabels = {
  weight_loss: 'Weight loss',
  maintenance: 'Maintenance',
  muscle_gain: 'Muscle gain',
  general_health: 'General health',
  other: 'Other (including weight gain)',
};

const activityLabels = {
  sedentary: 'Sedentary (0–1 days/week)',
  light: 'Light activity (1–2 days/week)',
  moderate: 'Moderate activity (3–4 days/week)',
  active: 'Active (5–6 days/week)',
  very_active: 'Very active (daily training / physical work)',
};

const statusColors = {
  draft: Colors.textMuted,
  submitted: '#E5B84B',
  reviewed: Colors.success,
};

function formatDate(value) {
  if (!value) return 'Not provided';

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  if (!year || !month || !day) return 'Not provided';

  return new Date(year, month - 1, day).toLocaleDateString();
}

async function fetchClientDetails(clientId) {
  if (!clientId) {
    throw new Error('No client ID was provided.');
  }

  const [profileData, sessionData] = await Promise.all([
    getProfile(clientId),
    getDiarySessions(),
  ]);

  const clientSessions = (sessionData || []).filter(
    (session) => session.client_id === clientId
  );

  return { profileData, clientSessions };
}

function DetailItem({ icon, label, value }) {
  return (
    <View style={styles.detailItem}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={17} color={Colors.primary} />
      </View>

      <View style={styles.detailCopy}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value || 'Not provided'}</Text>
      </View>
    </View>
  );
}

export default function ClientDetailsScreen({ clientId }) {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      fetchClientDetails(clientId)
        .then(({ profileData, clientSessions }) => {
          if (!isActive) return;
          setError('');
          setProfile(profileData);
          setSessions(clientSessions);
        })
        .catch((err) => {
          if (isActive) {
            setError(err.message || 'Unable to load client information.');
          }
        })
        .finally(() => {
          if (isActive) setLoading(false);
        });

      return () => {
        isActive = false;
      };
    }, [clientId])
  );

  async function retryLoading() {
    setLoading(true);
    setError('');

    try {
      const { profileData, clientSessions } = await fetchClientDetails(clientId);
      setProfile(profileData);
      setSessions(clientSessions);
    } catch (err) {
      setError(err.message || 'Unable to load client information.');
    } finally {
      setLoading(false);
    }
  }

  function openDiaryReview(sessionId) {
    router.push({
      pathname: '/admin/clients/[clientId]/diaries/[sessionId]',
      params: {
        clientId: profile.id,
        sessionId,
      },
    });
  }

  if (loading) {
    return (
      <Screen eyebrow="KAKVOYAM / NUTRITIONIST" title="Client details.">
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>
            Loading client information...
          </Text>
        </View>
      </Screen>
    );
  }

  if (error || !profile) {
    return (
      <Screen
        eyebrow="KAKVOYAM / NUTRITIONIST"
        title="Client details."
        subtitle="Unable to retrieve this client's information."
      >
        <View style={styles.stateCard}>
          <Ionicons
            name="alert-circle-outline"
            size={32}
            color={Colors.danger || '#FF5555'}
          />

          <Text style={styles.errorText}>
            {error || 'Client profile not found.'}
          </Text>

          <Pressable style={styles.retryButton} onPress={() => void retryLoading()}>
            <Text style={styles.retryText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const initials = profile.full_name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'CL';

  return (
    <Screen
      eyebrow="KAKVOYAM / NUTRITIONIST"
      title="Client details."
      subtitle="Review personal information and food diary activity."
    >
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <View style={styles.profileCopy}>
          <Text style={styles.profileName}>
            {profile.full_name || 'Unnamed client'}
          </Text>
          <Text style={styles.profileEmail}>{profile.email}</Text>
          <Text style={styles.profileStatus}>REGISTERED CLIENT</Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Ionicons
            name="book-outline"
            size={22}
            color={Colors.primary}
          />
          <Text style={styles.summaryNumber}>{sessions.length}</Text>
          <Text style={styles.summaryLabel}>DIARY SESSIONS</Text>
        </View>

        <View style={styles.summaryCard}>
          <Ionicons
            name="checkmark-circle-outline"
            size={22}
            color={Colors.success}
          />
          <Text style={styles.summaryNumber}>
            {sessions.filter((session) => session.status === 'reviewed').length}
          </Text>
          <Text style={styles.summaryLabel}>REVIEWED</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>PERSONAL INFORMATION</Text>

        <View style={styles.detailsCard}>
          <DetailItem
            icon="calendar-outline"
            label="Date of birth"
            value={formatDate(profile.date_of_birth)}
          />

          <View style={styles.separator} />

          <DetailItem
            icon="resize-outline"
            label="Height"
            value={profile.height_cm ? `${profile.height_cm} cm` : null}
          />

          <View style={styles.separator} />

          <DetailItem
            icon="fitness-outline"
            label="Weight"
            value={profile.weight_kg ? `${profile.weight_kg} kg` : null}
          />

          <View style={styles.separator} />

          <DetailItem
            icon="flag-outline"
            label="Dietary goal"
            value={goalLabels[profile.dietary_goal] || profile.dietary_goal}
          />

          <View style={styles.separator} />

          <DetailItem
            icon="walk-outline"
            label="Activity level"
            value={
              activityLabels[profile.activity_level] ||
              profile.activity_level
            }
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>DIETARY INFORMATION</Text>

        <View style={styles.detailsCard}>
          <View style={styles.textDetail}>
            <Text style={styles.detailLabel}>FOOD PREFERENCES</Text>
            <Text style={styles.descriptionText}>
              {profile.dietary_preferences || 'No preferences provided.'}
            </Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.textDetail}>
            <Text style={styles.detailLabel}>ALLERGIES</Text>
            <Text style={styles.descriptionText}>
              {profile.allergies || 'No allergies provided.'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>FOOD DIARY HISTORY</Text>
          <Text style={styles.sessionCount}>
            {sessions.length} SESSIONS
          </Text>
        </View>

        {sessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="calendar-outline"
              size={28}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>No diary sessions yet</Text>
            <Text style={styles.stateText}>
              This client has not created a food diary.
            </Text>
          </View>
        ) : (
          sessions.map((session) => (
            <Pressable
              key={session.id}
              style={({ pressed }) => [
                styles.sessionCard,
                pressed && styles.sessionCardPressed,
              ]}
              onPress={() => openDiaryReview(session.id)}
            >
              <View style={styles.sessionIcon}>
                <Ionicons
                  name="book-outline"
                  size={21}
                  color={Colors.primary}
                />
              </View>

              <View style={styles.sessionCopy}>
                <Text style={styles.sessionTitle}>
                  Food diary · {formatDate(session.start_date)}
                </Text>

                <Text style={styles.sessionDate}>
                  Created {formatDate(session.created_at?.slice(0, 10))}
                </Text>
              </View>

              <View style={styles.statusBadge}>
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        statusColors[session.status] || Colors.textMuted,
                    },
                  ]}
                >
                  {(session.status || 'unknown').toUpperCase()}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textMuted}
              />
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  avatarText: {
    color: Colors.black,
    fontSize: 17,
    fontWeight: '900',
  },
  profileCopy: {
    flex: 1,
    gap: 5,
  },
  profileName: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  profileEmail: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  profileStatus: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  summaryCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flex: 1,
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  summaryNumber: {
    color: Colors.text,
    fontSize: 25,
    fontWeight: '900',
  },
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  section: {
    gap: Spacing.md,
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
  detailsCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  detailItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  detailIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  detailCopy: {
    flex: 1,
    gap: 4,
  },
  detailLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  detailValue: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  textDetail: {
    gap: Spacing.sm,
  },
  descriptionText: {
    color: Colors.text,
    fontSize: 13,
    lineHeight: 20,
  },
  separator: {
    backgroundColor: Colors.border,
    height: 1,
  },
  sessionCount: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  sessionCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  sessionCardPressed: {
    opacity: 0.65,
  },
  sessionIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  sessionCopy: {
    flex: 1,
    gap: 4,
  },
  sessionTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  sessionDate: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  statusBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  statusText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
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
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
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
  emptyCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
});