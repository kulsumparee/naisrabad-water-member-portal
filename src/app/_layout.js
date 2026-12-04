import { useEffect } from 'react'
import { Platform } from 'react-native'
import { Stack, SplashScreen, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import * as Notifications from 'expo-notifications'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import {
  useFonts,
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
} from '@expo-google-fonts/ibm-plex-sans'
import { AuthProvider, useAuth } from '../context/AuthProvider'
import { keys, persistOptions, queryClient } from '../lib/queryClient'
import { registerForPush } from '../lib/push'
import { colors } from '../theme'

SplashScreen.preventAutoHideAsync().catch(() => {})

const PAYMENT_KINDS = ['payment_submitted', 'payment_approved', 'payment_rejected', 'payment', 'bill', 'fee_reminder']

function usePushWiring(active) {
  const router = useRouter()

  useEffect(() => {
    if (!active) return undefined
    registerForPush().catch(() => {})
    if (Platform.OS === 'web') return undefined

    const refresh = (kind) => {
      queryClient.invalidateQueries({ queryKey: keys.notifications })
      if (!kind || PAYMENT_KINDS.includes(kind)) queryClient.invalidateQueries({ queryKey: keys.account })
    }
    const received = Notifications.addNotificationReceivedListener((notification) => {
      refresh(notification.request.content.data?.kind)
    })
    const opened = Notifications.addNotificationResponseReceivedListener((response) => {
      const kind = response.notification.request.content.data?.kind
      refresh(kind)
      router.push(PAYMENT_KINDS.includes(kind) ? '/fees' : '/notifications')
    })
    return () => {
      received.remove()
      opened.remove()
    }
  }, [active, router])
}

function RootNavigator({ fontsReady }) {
  const { initializing, session, mustChangePassword } = useAuth()
  const signedIn = Boolean(session)
  const ready = fontsReady && !initializing

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {})
  }, [ready])

  usePushWiring(signedIn && !mustChangePassword)

  if (!ready) return null

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.surface },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && mustChangePassword}>
        <Stack.Screen name="change-password" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !mustChangePassword}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="pay" />
        <Stack.Screen name="month/[key]" />
        <Stack.Screen name="receipt/[id]" />
        <Stack.Screen name="security" />
      </Stack.Protected>
    </Stack>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
  })

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator fontsReady={fontsLoaded || Boolean(fontError)} />
        </AuthProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  )
}
