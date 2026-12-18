import { Redirect, Stack } from 'expo-router'
import { useAuth } from '@clerk/clerk-expo'
import { StatusBar } from 'expo-status-bar'

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth()

  // Wait for auth to load before making decisions
  if (!isLoaded) {
    return null;
  }

  if (isSignedIn) {
    return <Redirect href={'/(root)/tabs/home'} />
  }

  // Sign-in screens are designed light-only, so keep dark status-bar text here even in dark mode.
  return (
    <>
    <StatusBar style="dark" />
    <Stack>
      <Stack.Screen 
        name="welcome" 
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="sign-in"
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="sign-up" 
        options={{ headerShown: false }} 
      />
    </Stack>
    </>
  );
}
