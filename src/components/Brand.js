import { StyleSheet, Text, View } from 'react-native'
import { Droplets } from 'lucide-react-native'
import { colors, fonts, radius } from '../theme'

export function BrandMark({ size = 56, inverted = false }) {
  return (
    <View
      style={[
        styles.mark,
        { width: size, height: size, borderRadius: size * 0.3 },
        inverted ? styles.markInverted : styles.markSolid,
      ]}
    >
      <Droplets size={size * 0.52} color={inverted ? colors.brand900 : colors.white} strokeWidth={2.2} />
    </View>
  )
}

export function BrandLockup({ inverted = false, subtitle = 'Member Portal' }) {
  return (
    <View style={styles.lockup}>
      <BrandMark inverted={inverted} size={48} />
      <View>
        <Text style={[styles.name, inverted && { color: colors.white }]}>Nasirabad Water</Text>
        <Text style={[styles.subtitle, inverted && { color: colors.brand200 }]}>{subtitle}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center' },
  markSolid: { backgroundColor: colors.brand600 },
  markInverted: { backgroundColor: colors.white },
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, letterSpacing: -0.2 },
  subtitle: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted, borderRadius: radius.sm },
})
