import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import useAuth from '../../contexts/auth-context/useAuth';
import { updateProfile } from '../../api/profile.api';

const activityLevelOptions = [
  {
    value: 'sedentary',
    label: 'Sedentary — little or no exercise (0–1 days/week)',
  },
  {
    value: 'light',
    label: 'Lightly active — exercise 1–2 times/week',
  },
  {
    value: 'moderate',
    label: 'Moderately active — exercise 3–4 times/week',
  },
  {
    value: 'active',
    label: 'Active — exercise 5–6 times/week',
  },
  {
    value: 'very_active',
    label: 'Very active — intense daily training or physically demanding work',
  },
];

const dietaryGoalOptions = [
  { value: 'weight_loss', label: 'Weight loss' },
  { value: 'other', label: 'Other (including weight gain)' },
  { value: 'maintenance', label: 'Weight maintenance' },
  { value: 'muscle_gain', label: 'Muscle gain' },
  { value: 'general_health', label: 'General health' },
];

function getActivityLevelLabel(value) {
  return (
    activityLevelOptions.find((option) => option.value === value)?.label ||
    'Select activity level'
  );
}

function getDietaryGoalLabel(value) {
  return (
    dietaryGoalOptions.find((option) => option.value === value)?.label ||
    value ||
    'Select dietary goal'
  );
}

function parseDatabaseDate(value) {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function formatDatabaseDate(value) {
  if (!value) return null;

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDisplayDate(value) {
  if (!value) return 'Select date of birth';

  return value.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function OptionModal({ visible, title, options, selected, onSelect, onClose }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={() => {}}>
          <Text style={styles.modalTitle}>{title}</Text>

          {options.map((option) => (
            <Pressable
              key={option.value}
              style={[
                styles.modalOption,
                selected === option.value && styles.modalOptionSelected,
              ]}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  selected === option.value && styles.modalOptionTextSelected,
                ]}
              >
                {option.label}
              </Text>

              {selected === option.value && (
                <Ionicons
                  name="checkmark"
                  size={19}
                  color={Colors.primary}
                />
              )}
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FieldLabel({ children }) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  maxLength,
}) {
  return (
    <View style={styles.fieldGroup}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
        textAlignVertical={multiline ? 'top' : 'center'}
        maxLength={maxLength}
        accessibilityLabel={label}
      />
    </View>
  );
}

function SelectorField({ label, value, onPress }) {
  return (
    <View style={styles.fieldGroup}>
      <FieldLabel>{label}</FieldLabel>
      <Pressable
        style={styles.selector}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
      >
        <Text style={styles.selectorText}>{value}</Text>
        <Ionicons
          name="chevron-down"
          size={18}
          color={Colors.textMuted}
        />
      </Pressable>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, profile, logout, refreshProfile } = useAuth();
  const router = useRouter();
  const isAdmin = profile?.role === 'admin';

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [birthDate, setBirthDate] = useState(() =>
    parseDatabaseDate(profile?.date_of_birth)
  );
  const [heightCm, setHeightCm] = useState(
    profile?.height_cm == null ? '' : String(profile.height_cm)
  );
  const [weightKg, setWeightKg] = useState(
    profile?.weight_kg == null ? '' : String(profile.weight_kg)
  );
  const [activityLevel, setActivityLevel] = useState(
    profile?.activity_level || ''
  );
  const [dietaryGoal, setDietaryGoal] = useState(profile?.dietary_goal || '');
  const [dietaryPreferences, setDietaryPreferences] = useState(
    profile?.dietary_preferences || ''
  );
  const [allergies, setAllergies] = useState(profile?.allergies || '');

  const [showActivityPicker, setShowActivityPicker] = useState(false);
  const [showGoalPicker, setShowGoalPicker] = useState(false);
  const [showBirthDatePicker, setShowBirthDatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  function validateForm() {
    const normalizedName = fullName.trim();
    const normalizedHeight = heightCm.trim();
    const normalizedWeight = weightKg.trim();

    if (!normalizedName) {
      setFormError('Full name is required.');
      return false;
    }

    if (normalizedName.length < 2 || normalizedName.length > 100) {
      setFormError('Full name must be between 2 and 100 characters.');
      return false;
    }

    if (birthDate && birthDate.getTime() > Date.now()) {
      setFormError('Date of birth cannot be in the future.');
      return false;
    }

    if (normalizedHeight) {
      const parsedHeight = Number(normalizedHeight);

      if (!Number.isFinite(parsedHeight) || parsedHeight < 1 || parsedHeight > 300) {
        setFormError('Height must be a number between 1 and 300 cm.');
        return false;
      }
    }

    if (normalizedWeight) {
      const parsedWeight = Number(normalizedWeight);

      if (!Number.isFinite(parsedWeight) || parsedWeight < 1 || parsedWeight > 500) {
        setFormError('Weight must be a number between 1 and 500 kg.');
        return false;
      }
    }

    if (dietaryPreferences.trim().length > 500) {
      setFormError('Dietary preferences cannot exceed 500 characters.');
      return false;
    }

    if (allergies.trim().length > 500) {
      setFormError('Allergies and intolerances cannot exceed 500 characters.');
      return false;
    }

    if (
      activityLevel &&
      !activityLevelOptions.some((option) => option.value === activityLevel)
    ) {
      setFormError('Please select a valid activity level.');
      return false;
    }

    setFormError('');
    return true;
  }

  async function handleSaveProfile() {
    setSuccessMessage('');
    setFormError('');

    if (!user?.id) {
      setFormError('Your account could not be identified. Please sign in again.');
      return;
    }

    if (!validateForm()) return;

    const updates = {
      full_name: fullName.trim(),
      date_of_birth: formatDatabaseDate(birthDate),
      height_cm: heightCm.trim() ? Number(heightCm.trim()) : null,
      weight_kg: weightKg.trim() ? Number(weightKg.trim()) : null,
      activity_level: activityLevel || null,
      dietary_goal: dietaryGoal || null,
      dietary_preferences: dietaryPreferences.trim() || null,
      allergies: allergies.trim() || null,
    };

    try {
      setIsSaving(true);
      await updateProfile(user.id, updates);
      await refreshProfile();
      setSuccessMessage('Your profile has been updated successfully.');
    } catch (error) {
      setFormError(
        error.message || 'Unable to save your profile. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    try {
      setIsLoggingOut(true);
      await logout();
      router.replace('/auth/login');
    } catch (error) {
      Alert.alert(
        'Logout failed',
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  function handleBirthDateChange(event, selectedDate) {
    if (Platform.OS !== 'ios') {
      setShowBirthDatePicker(false);
    }

    if (event.type === 'set' && selectedDate) {
      setBirthDate(selectedDate);
      setFormError('');
      setSuccessMessage('');
    }
  }

  return (
    <Screen
      eyebrow="YOUR ACCOUNT"
      title="Profile."
      subtitle={
        isAdmin
          ? 'Your nutritionist account details.'
          : 'Manage your personal details and food preferences.'
      }
    >
      <View style={styles.profileCard}>
        <Image
          source={require('../../../assets/images/login-mascot.png')}
          style={styles.avatar}
          resizeMode="contain"
          accessibilityLabel="KakvoYam mascot logo"
        />

        <View style={styles.profileCopy}>
          <Text style={styles.profileName} numberOfLines={2}>
            {profile?.full_name || user?.user_metadata?.full_name || 'Your profile'}
          </Text>
          <Text style={styles.profileEmail} numberOfLines={2}>
            {profile?.email || user?.email || 'Email unavailable'}
          </Text>
          <View style={[styles.roleBadge, isAdmin && styles.adminRoleBadge]}>
            <Ionicons
              name={isAdmin ? 'shield-checkmark' : 'person'}
              size={12}
              color={Colors.primary}
            />
            <Text style={styles.roleBadgeText}>
              {isAdmin ? 'NUTRITIONIST' : 'CLIENT ACCOUNT'}
            </Text>
          </View>
        </View>
      </View>

      {!isAdmin && (
        <>
          <View style={styles.sectionCard}>
            <Text style={styles.cardEyebrow}>PERSONAL DETAILS</Text>

            <TextField
              label="FULL NAME *"
              value={fullName}
              onChangeText={(value) => {
                setFullName(value);
                setFormError('');
                setSuccessMessage('');
              }}
              placeholder="Enter your full name"
              maxLength={100}
            />

            <View style={styles.fieldGroup}>
              <FieldLabel>DATE OF BIRTH</FieldLabel>
              <Pressable
                style={styles.selector}
                onPress={() => setShowBirthDatePicker(true)}
                accessibilityRole="button"
                accessibilityLabel={`Date of birth: ${formatDisplayDate(birthDate)}`}
              >
                <Text
                  style={[
                    styles.selectorText,
                    !birthDate && styles.placeholderText,
                  ]}
                >
                  {formatDisplayDate(birthDate)}
                </Text>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>

              {showBirthDatePicker && (
                <View style={styles.datePickerContainer}>
                  <DateTimePicker
                    value={birthDate || new Date()}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    maximumDate={new Date()}
                    onChange={handleBirthDateChange}
                    themeVariant="dark"
                  />
                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.datePickerDone}
                      onPress={() => setShowBirthDatePicker(false)}
                    >
                      <Text style={styles.datePickerDoneText}>DONE</Text>
                    </Pressable>
                  )}
                </View>
              )}
              <Text style={styles.helperText}>
                Used to understand your nutritional requirements.
              </Text>
            </View>

            <View style={styles.twoColumnRow}>
              <View style={styles.columnField}>
                <TextField
                  label="HEIGHT (CM)"
                  value={heightCm}
                  onChangeText={(value) => {
                    setHeightCm(value.replace(',', '.'));
                    setFormError('');
                    setSuccessMessage('');
                  }}
                  placeholder="e.g. 180"
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.columnField}>
                <TextField
                  label="WEIGHT (KG)"
                  value={weightKg}
                  onChangeText={(value) => {
                    setWeightKg(value.replace(',', '.'));
                    setFormError('');
                    setSuccessMessage('');
                  }}
                  placeholder="e.g. 75"
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.cardEyebrow}>FOOD PREFERENCES</Text>

            <SelectorField
              label="ACTIVITY LEVEL"
              value={getActivityLevelLabel(activityLevel)}
              onPress={() => setShowActivityPicker(true)}
            />
            <Text style={styles.helperText}>
              Choose the option that best matches how often you exercise each week.
            </Text>

            <SelectorField
              label="DIETARY GOAL"
              value={getDietaryGoalLabel(dietaryGoal)}
              onPress={() => setShowGoalPicker(true)}
            />

            <TextField
              label="DIETARY PREFERENCES"
              value={dietaryPreferences}
              onChangeText={(value) => {
                setDietaryPreferences(value);
                setFormError('');
                setSuccessMessage('');
              }}
              placeholder="Describe foods or eating styles you prefer."
              multiline
              maxLength={500}
            />
            <Text style={styles.helperText}>
              Describe foods or eating styles you prefer.
            </Text>

            <TextField
              label="ALLERGIES & INTOLERANCES"
              value={allergies}
              onChangeText={(value) => {
                setAllergies(value);
                setFormError('');
                setSuccessMessage('');
              }}
              placeholder="List any known food allergies or intolerances."
              multiline
              maxLength={500}
            />
            <Text style={styles.helperText}>
              List any known food allergies or intolerances.
            </Text>
          </View>

          {!!formError && (
            <View style={styles.messageCardError}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={Colors.danger}
              />
              <Text style={styles.messageTextError}>{formError}</Text>
            </View>
          )}

          {!!successMessage && (
            <View style={styles.messageCardSuccess}>
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color={Colors.primary}
              />
              <Text style={styles.messageTextSuccess}>{successMessage}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              (pressed || isSaving) && styles.buttonPressed,
            ]}
            onPress={handleSaveProfile}
            disabled={isSaving}
            accessibilityRole="button"
          >
            {isSaving ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <>
                <Ionicons
                  name="save-outline"
                  size={20}
                  color={Colors.black}
                />
                <Text style={styles.saveButtonText}>Save profile</Text>
              </>
            )}
          </Pressable>
        </>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          (pressed || isLoggingOut) && styles.buttonPressed,
          isAdmin && styles.adminLogoutButton,
        ]}
        onPress={handleLogout}
        disabled={isLoggingOut}
        accessibilityRole="button"
      >
        {isLoggingOut ? (
          <ActivityIndicator color={isAdmin ? Colors.text : Colors.black} />
        ) : (
          <Ionicons
            name="log-out-outline"
            size={20}
            color={isAdmin ? Colors.text : Colors.black}
          />
        )}
        <Text
          style={[
            styles.logoutButtonText,
            isAdmin && styles.adminLogoutButtonText,
          ]}
        >
          {isLoggingOut ? 'Signing out...' : 'Log out'}
        </Text>
      </Pressable>

      <OptionModal
        visible={showActivityPicker}
        title="Select activity level"
        options={activityLevelOptions}
        selected={activityLevel}
        onSelect={(value) => {
          setActivityLevel(value);
          setFormError('');
          setSuccessMessage('');
        }}
        onClose={() => setShowActivityPicker(false)}
      />

      <OptionModal
        visible={showGoalPicker}
        title="Select dietary goal"
        options={dietaryGoalOptions}
        selected={dietaryGoal}
        onSelect={(value) => {
          setDietaryGoal(value);
          setFormError('');
          setSuccessMessage('');
        }}
        onClose={() => setShowGoalPicker(false)}
      />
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
    width: 64,
    height: 64,
  },
  profileCopy: {
    flex: 1,
    gap: 5,
  },
  profileName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  profileEmail: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  roleBadge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    gap: 5,
    marginTop: 3,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  adminRoleBadge: {
    backgroundColor: Colors.surface,
  },
  roleBadgeText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.lg,
    padding: Spacing.lg,
  },
  cardEyebrow: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  fieldGroup: {
    gap: Spacing.sm,
  },
  fieldLabel: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 15,
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  multilineInput: {
    minHeight: 112,
    paddingTop: Spacing.md,
  },
  selector: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    minHeight: 54,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  selectorText: {
    color: Colors.text,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  placeholderText: {
    color: Colors.textMuted,
  },
  helperText: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: -4,
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  columnField: {
    flex: 1,
  },
  datePickerContainer: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: Spacing.sm,
  },
  datePickerDone: {
    alignSelf: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  datePickerDoneText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  messageCardError: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.danger,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  messageTextError: {
    color: Colors.danger,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  messageCardSuccess: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  messageTextSuccess: {
    color: Colors.primary,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 58,
    padding: Spacing.md,
  },
  saveButtonText: {
    color: Colors.black,
    fontSize: 15,
    fontWeight: '900',
  },
  buttonPressed: {
    opacity: 0.65,
  },
  logoutButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 52,
    padding: Spacing.md,
  },
  adminLogoutButton: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  logoutButtonText: {
    color: Colors.black,
    fontSize: 14,
    fontWeight: '900',
  },
  adminLogoutButtonText: {
    color: Colors.text,
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.sm,
    maxWidth: 480,
    padding: Spacing.lg,
    width: '100%',
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '900',
    marginBottom: Spacing.sm,
  },
  modalOption: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  modalOptionSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.primary,
  },
  modalOptionText: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  modalOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '800',
  },
});