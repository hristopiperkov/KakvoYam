import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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

export default function LoginScreen() {
  const { login, loading, isAuthenticated, role } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!loading && isAuthenticated && role) {
      router.replace(role === 'admin' ? '/admin' : '/client');
    }
  }, [loading, isAuthenticated, role]);

  function validateForm() {
    const newErrors = {};

    const normalizedEmail = email.trim().toLowerCase();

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

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleLogin() {
    setFormError('');

    if (!validateForm()) {
      return;
    }

    try {
      setIsSubmitting(true);

      await login({
        email: email.trim().toLowerCase(),
        password,
      });

    } catch (error) {
      if (error.message === 'Invalid login credentials') {
        setFormError('Incorrect email or password.');
      } else {
        setFormError(error.message || 'Unable to log in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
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
            <Image
              source={require('../../../assets/images/login-mascot.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="KakvoYam mascot logo"
            />

            <Text style={styles.brandName}>KAKVOYAM</Text>
            <Text style={styles.brandSubtitle}>
              YOUR FOOD. YOUR HABITS. YOUR HEALTH.
            </Text>
          </View>

          {/* Heading */}
          <View style={styles.heading}>
            <Text style={styles.eyebrow}>WELCOME BACK</Text>

            <Text style={styles.title}>
              Good to see{'\n'}
              you again.
            </Text>

            <Text style={styles.subtitle}>
              Log in to continue tracking your food diary.
            </Text>
          </View>

          <View style={styles.form}>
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
                onChangeText={(value) => {
                  setEmail(value);
                  setErrors((previous) => ({
                    ...previous,
                    email: '',
                  }));
                  setFormError('');
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
              />

              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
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
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.textMuted}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setErrors((previous) => ({
                      ...previous,
                      password: '',
                    }));
                    setFormError('');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  textContentType="password"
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
            </View>

            {formError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleLogin}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.loginButton,
                pressed && styles.buttonPressed,
                isSubmitting && styles.buttonDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <Text style={styles.loginButtonText}>
                  LOG IN →
                </Text>
              )}
            </Pressable>

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>
                Don&apos;t have an account?
              </Text>

              <Pressable
                onPress={() => router.push('/auth/register')}
              >
                <Text style={styles.registerLink}>
                  Register
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.footer}>
            FUEL YOUR BODY. BUILD BETTER HABITS.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView >
    </SafeAreaView >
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
    marginBottom: 48,
  },

  logo: {
  width: 86,
  height: 69,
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

  loginButton: {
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

  loginButtonText: {
    color: Colors.black,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },

  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
    flexWrap: 'wrap',
  },

  registerText: {
    color: Colors.textMuted,
    fontSize: 13,
  },

  registerLink: {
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
    marginTop: 48,
  },
});

