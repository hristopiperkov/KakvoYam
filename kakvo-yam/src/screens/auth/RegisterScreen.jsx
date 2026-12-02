import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import useAuth from '../../contexts/auth-context/useAuth';
import { Colors, Radius, Spacing } from '../../constants/theme';

export default function RegisterScreen() {
  const { register, loading, isAuthenticated, role } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!loading && isAuthenticated && role) {
      router.replace(role === 'admin' ? '/admin' : '/client');
    }
  }, [loading, isAuthenticated, role]);

  function validateForm() {
    const newErrors = {};

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedFullName = fullName.trim();

    if (!normalizedFullName) {
      newErrors.fullName = 'Full name is required.';
    } else if (normalizedFullName.length < 2) {
      newErrors.fullName = 'Full name must contain at least 2 characters.';
    }

    if (!normalizedEmail) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      newErrors.password = 'Password must contain at least 6 characters.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleRegister() {
    setFormError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    try {
      setIsSubmitting(true);

      const result = await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (!result.session) {
        setSuccessMessage(
          'Registration successful! Please check your email to verify your account before logging in.'
        );
      }
    } catch (error) {
      if (error.message?.toLowerCase().includes('already registered')) {
        setFormError('An account with this email already exists.');
      } else {
        setFormError(
          error.message || 'An error occurred while registering. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateField(field, value, setter) {
    setter(value);

    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }));

    setFormError('');
    setSuccessMessage('');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>KY</Text>
            </View>

            <Text style={styles.brandName}>KAKVOYAM</Text>

            <Text style={styles.brandSubtitle}>
              YOUR FOOD. YOUR HABITS. YOUR HEALTH.
            </Text>
          </View>

          <View style={styles.heading}>
            <Text style={styles.eyebrow}>GET STARTED</Text>

            <Text style={styles.title}>
              Create your{'\n'}
              account.
            </Text>

            <Text style={styles.subtitle}>
              Start recording your meals and build a clearer picture
              of your eating habits.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>FULL NAME</Text>

              <TextInput
                style={[
                  styles.input,
                  errors.fullName && styles.inputError,
                ]}
                placeholder="Enter your full name"
                placeholderTextColor={Colors.textMuted}
                value={fullName}
                onChangeText={(value) =>
                  updateField('fullName', value, setFullName)
                }
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="name"
                textContentType="name"
              />

              {errors.fullName ? (
                <Text style={styles.errorText}>
                  {errors.fullName}
                </Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>EMAIL ADDRESS</Text>

              <TextInput
                style={[
                  styles.input,
                  errors.email && styles.inputError,
                ]}
                placeholder="Enter your email"
                placeholderTextColor={Colors.textMuted}
                value={email}
                onChangeText={(value) =>
                  updateField('email', value, setEmail)
                }
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
              />

              {errors.email ? (
                <Text style={styles.errorText}>
                  {errors.email}
                </Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>PASSWORD</Text>

              <View
                style={[
                  styles.passwordContainer,
                  errors.password && styles.inputError,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Create a password"
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={(value) =>
                    updateField('password', value, setPassword)
                  }
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                />

                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  style={styles.passwordToggle}
                >
                  <Text style={styles.toggleText}>
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </Text>
                </Pressable>
              </View>

              {errors.password ? (
                <Text style={styles.errorText}>
                  {errors.password}
                </Text>
              ) : null}

              <Text style={styles.helperText}>
                Minimum 6 characters.
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>CONFIRM PASSWORD</Text>

              <View
                style={[
                  styles.passwordContainer,
                  errors.confirmPassword && styles.inputError,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirm your password"
                  placeholderTextColor={Colors.textMuted}
                  value={confirmPassword}
                  onChangeText={(value) =>
                    updateField(
                      'confirmPassword',
                      value,
                      setConfirmPassword
                    )
                  }
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                />

                <Pressable
                  onPress={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    showConfirmPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  style={styles.passwordToggle}
                >
                  <Text style={styles.toggleText}>
                    {showConfirmPassword ? 'HIDE' : 'SHOW'}
                  </Text>
                </Pressable>
              </View>

              {errors.confirmPassword ? (
                <Text style={styles.errorText}>
                  {errors.confirmPassword}
                </Text>
              ) : null}
            </View>

            {formError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            {successMessage ? (
              <View style={styles.successContainer}>
                <Text style={styles.successText}>
                  {successMessage}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleRegister}
              disabled={isSubmitting || !register}
              style={({ pressed }) => [
                styles.registerButton,
                pressed && styles.buttonPressed,
                isSubmitting && styles.buttonDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <Text style={styles.registerButtonText}>
                  CREATE ACCOUNT →
                </Text>
              )}
            </Pressable>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>
                Already have an account?
              </Text>

              <Pressable
                onPress={() => router.replace('/auth/login')}
              >
                <Text style={styles.loginLink}>Log in</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.footer}>
            FUEL YOUR BODY. BUILD BETTER HABITS.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  keyboardView: {
    flex: 1,
  },

  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },

  brand: {
    alignItems: 'center',
    marginBottom: 36,
  },

  logo: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },

  logoText: {
    color: Colors.black,
    fontSize: 21,
    fontWeight: '900',
  },

  brandName: {
    color: Colors.text,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: 3,
  },

  brandSubtitle: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: Spacing.xs,
  },

  heading: {
    marginBottom: Spacing.xxl,
    gap: Spacing.sm,
  },

  eyebrow: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.8,
  },

  title: {
    color: Colors.text,
    fontSize: 36,
    fontWeight: '900',
    lineHeight: 42,
    letterSpacing: -1,
  },

  subtitle: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },

  form: {
    gap: Spacing.lg,
  },

  field: {
    gap: Spacing.sm,
  },

  label: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  input: {
    height: 56,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    color: Colors.text,
    paddingHorizontal: Spacing.lg,
    fontSize: 15,
  },

  inputError: {
    borderColor: Colors.error,
  },

  passwordContainer: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingLeft: Spacing.lg,
  },

  passwordInput: {
    flex: 1,
    height: '100%',
    color: Colors.text,
    fontSize: 15,
  },

  passwordToggle: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },

  toggleText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
  },

  helperText: {
    color: Colors.textMuted,
    fontSize: 11,
  },

  errorContainer: {
    backgroundColor: 'rgba(255, 92, 92, 0.1)',
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },

  errorText: {
    color: Colors.error,
    fontSize: 12,
    lineHeight: 18,
  },

  successContainer: {
    backgroundColor: 'rgba(185, 245, 43, 0.08)',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },

  successText: {
    color: Colors.primary,
    fontSize: 13,
    lineHeight: 20,
  },

  registerButton: {
    height: 56,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },

  buttonPressed: {
    opacity: 0.8,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  registerButtonText: {
    color: Colors.black,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },

  loginText: {
    color: Colors.textMuted,
    fontSize: 13,
  },

  loginLink: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  footer: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    textAlign: 'center',
    marginTop: 36,
  },
});
