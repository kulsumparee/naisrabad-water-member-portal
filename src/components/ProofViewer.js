import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react-native'
import { fetchProofUrl } from '../api'
import { keys } from '../lib/queryClient'
import { colors, fonts, space, type } from '../theme'

// Signed URLs expire after two minutes, so they are fetched only while the viewer is open.
export function ProofViewer({ path, visible, onClose }) {
  const insets = useSafeAreaInsets()
  const { data: url, isPending, error } = useQuery({
    queryKey: keys.proof(path),
    queryFn: () => fetchProofUrl(path),
    enabled: Boolean(visible && path),
    staleTime: 90_000,
    gcTime: 90_000,
    retry: 1,
  })

  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="fade" transparent statusBarTranslucent>
      <View style={[styles.backdrop, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.bar}>
          <Text style={styles.title}>Payment screenshot</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12} style={styles.close}>
            <X size={22} color={colors.white} />
          </Pressable>
        </View>
        <View style={styles.body}>
          {isPending ? (
            <ActivityIndicator color={colors.white} size="large" />
          ) : error || !url ? (
            <Text style={styles.message}>{error?.message || 'This screenshot is not available.'}</Text>
          ) : (
            <Image source={{ uri: url }} style={styles.image} contentFit="contain" transition={150} cachePolicy="none" />
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5, 15, 23, 0.96)' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.lg },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  close: { padding: 6 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.md },
  image: { width: '100%', height: '100%' },
  message: { ...type.body, color: colors.brand100, textAlign: 'center' },
})
