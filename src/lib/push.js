import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { supabase } from './supabase'
import { colors } from '../theme'

const TOKEN_KEY = 'nasirabad.push-token'

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  })
}

export async function ensureChannels() {
  if (Platform.OS !== 'android') return
  await Promise.all([
    Notifications.setNotificationChannelAsync('default', {
      name: 'General',
      importance: AndroidImportance.DEFAULT,
      lightColor: colors.brand500,
    }),
    Notifications.setNotificationChannelAsync('payments', {
      name: 'Payments and fees',
      description: 'Payment approvals, rejections and monthly fee reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: colors.brand500,
    }),
    Notifications.setNotificationChannelAsync('announcements', {
      name: 'Committee announcements',
      description: 'Water schedule changes, interruptions and committee notices',
      importance: AndroidImportance.HIGH,
      lightColor: colors.brand500,
    }),
  ])
}

function projectId() {
  return Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId || null
}

// Returns a short status so the profile screen can explain why alerts are off.
export async function registerForPush({ askPermission = true } = {}) {
  if (Platform.OS === 'web' || !supabase) return 'unsupported'
  if (!Device.isDevice) return 'unsupported'
  await ensureChannels()

  let { status } = await Notifications.getPermissionsAsync()
  if (status !== 'granted' && askPermission) {
    status = (await Notifications.requestPermissionsAsync()).status
  }
  if (status !== 'granted') return 'denied'

  const id = projectId()
  if (!id) return 'unconfigured'

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id })
  const { error } = await supabase.rpc('register_push_token', {
    push_token: token,
    device_platform: Platform.OS,
    device_label: Device.modelName || null,
  })
  if (error) throw error
  await SecureStore.setItemAsync(TOKEN_KEY, token)
  return 'registered'
}

export async function pushPermissionStatus() {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported'
  const { status } = await Notifications.getPermissionsAsync()
  return status
}

// Must run while the session is still valid so the RPC can remove this member's token.
export async function unregisterPush() {
  if (Platform.OS === 'web' || !supabase) return
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY)
    if (token) {
      await supabase.rpc('unregister_push_token', { push_token: token })
      await SecureStore.deleteItemAsync(TOKEN_KEY)
    }
  } catch {
    // Signing out must still succeed when offline; the server prunes dead tokens on delivery.
  }
}
