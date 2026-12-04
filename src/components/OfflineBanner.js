import { useSyncExternalStore } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { onlineManager } from '@tanstack/react-query'
import { WifiOff } from 'lucide-react-native'
import { colors, space, type } from '../theme'

export function useOnline() {
  return useSyncExternalStore(
    (callback) => onlineManager.subscribe(callback),
    () => onlineManager.isOnline(),
    () => true,
  )
}

export function OfflineBanner({ message = 'You are offline. Showing your last saved information.' }) {
  const online = useOnline()
  if (online) return null
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <WifiOff size={16} color={colors.white} />
      <Text style={styles.text}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.brand900,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: 10,
  },
  text: { ...type.smallStrong, color: colors.white, flex: 1 },
})
