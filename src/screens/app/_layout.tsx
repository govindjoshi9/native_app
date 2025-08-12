// app/_layout.tsx
import { Stack } from 'expo-router';
import Toast from 'react-native-toast-message';

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="login" options={{ title: 'Login', headerShown: false }} />
        <Stack.Screen name="Dashboard" options={{ title: 'Dashboard' }} />
        <Stack.Screen name="ConsentPage" options={{ title: 'ConsentPage' }} />
        <Stack.Screen name="WithoutConsent" options={{ title: 'WithoutConsent' }} />
        <Stack.Screen name="AddDetails" options={{ title: 'AddDetails' }} />
        <Stack.Screen name="loading" options={{ title: 'Loading' }} />
      </Stack>
      <Toast />
    </>
  );
}