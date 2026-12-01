import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../constants/theme';
import AuthProvider from '../contexts/auth-context/AuthProvider';

export default function RootLayout() {
  return (
    <AuthProvider>
      <>
        <StatusBar
          style="light"
          backgroundColor={Colors.background}
        />

        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: Colors.background,
            },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="client" />
          <Stack.Screen name="admin" />
        </Stack>
      </>
    </AuthProvider>
  );
}
