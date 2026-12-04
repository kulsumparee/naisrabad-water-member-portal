import { forwardRef, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  RefreshCw,
  XCircle,
  CircleDashed,
  CircleSlash,
} from 'lucide-react-native'
import { colors, fonts, radius, shadow, space, type } from '../theme'
import { STATUS } from '../lib/fees'

export function Screen({ children, refreshing, onRefresh, scroll = true, contentStyle, footer, inTabs = false }) {
  const safe = useSafeAreaInsets()
  const insets = inTabs ? { ...safe, bottom: 0 } : safe
  const padTop = insets.top
  if (!scroll) {
    return <View style={[styles.screen, { paddingTop: padTop }, contentStyle]}>{children}</View>
  }
  return (
    <View style={[styles.screen, { paddingTop: padTop }]}>
      <ScrollView
        contentContainerStyle={[styles.screenContent, { paddingBottom: space.xxxl + (footer ? 0 : insets.bottom) }, contentStyle]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              colors={[colors.brand600]}
              tintColor={colors.brand600}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: space.lg + insets.bottom }]}>{footer}</View> : null}
    </View>
  )
}

export function ScreenHeader({ title, subtitle, back = false, right }) {
  const router = useRouter()
  return (
    <View style={styles.header}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  )
}

export function Card({ children, style, onPress, accessibilityLabel }) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [styles.card, style, pressed && styles.cardPressed]}
      >
        {children}
      </Pressable>
    )
  }
  return <View style={[styles.card, style]}>{children}</View>
}

export function SectionTitle({ children, action }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action}
    </View>
  )
}

const BUTTON_VARIANTS = {
  primary: { bg: colors.brand600, pressed: colors.brand700, text: colors.white, border: colors.brand600 },
  secondary: { bg: colors.card, pressed: colors.brand50, text: colors.brand700, border: colors.brand200 },
  ghost: { bg: 'transparent', pressed: colors.brand50, text: colors.brand700, border: 'transparent' },
  danger: { bg: colors.card, pressed: colors.dangerBg, text: colors.danger, border: colors.dangerBorder },
  onDark: { bg: 'rgba(255,255,255,0.08)', pressed: 'rgba(255,255,255,0.16)', text: colors.white, border: 'rgba(255,255,255,0.28)' },
}

export function Button({ title, onPress, variant = 'primary', loading = false, disabled = false, icon: Icon, style, size = 'lg' }) {
  const palette = BUTTON_VARIANTS[variant]
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' && styles.buttonSmall,
        { backgroundColor: pressed ? palette.pressed : palette.bg, borderColor: palette.border },
        inactive && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <>
          {Icon ? <Icon size={size === 'sm' ? 16 : 19} color={palette.text} /> : null}
          <Text style={[styles.buttonText, size === 'sm' && styles.buttonTextSmall, { color: palette.text }]}>{title}</Text>
        </>
      )}
    </Pressable>
  )
}

export const TextField = forwardRef(function TextField(
  { label, hint, error, secure = false, icon: Icon, style, inputStyle, prefix, ...props },
  ref,
) {
  const [focused, setFocused] = useState(false)
  const [hidden, setHidden] = useState(secure)
  return (
    <View style={[styles.field, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputFocused,
          error && styles.inputError,
          props.editable === false && styles.inputReadOnly,
        ]}
      >
        {Icon ? <Icon size={19} color={focused ? colors.brand600 : colors.textSubtle} /> : null}
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={hidden}
          onFocus={(event) => {
            setFocused(true)
            props.onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            props.onBlur?.(event)
          }}
          style={[styles.input, inputStyle]}
          accessibilityLabel={label}
          {...props}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={10}
            onPress={() => setHidden((value) => !value)}
          >
            {hidden ? <Eye size={20} color={colors.textSubtle} /> : <EyeOff size={20} color={colors.textSubtle} />}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  )
})

export const STATUS_META = {
  [STATUS.PAID]: { label: 'Paid', fg: colors.success, bg: colors.successBg, border: colors.successBorder, icon: CheckCircle2 },
  [STATUS.UNPAID]: { label: 'Unpaid', fg: colors.danger, bg: colors.dangerBg, border: colors.dangerBorder, icon: CircleDashed },
  [STATUS.PARTIAL]: { label: 'Partially Paid', fg: colors.partial, bg: colors.partialBg, border: colors.partialBorder, icon: CircleSlash },
  [STATUS.PENDING]: { label: 'Pending Verification', fg: colors.warning, bg: colors.warningBg, border: colors.warningBorder, icon: Clock3 },
  [STATUS.REJECTED]: { label: 'Rejected', fg: colors.danger, bg: colors.dangerBg, border: colors.dangerBorder, icon: XCircle },
}

export function StatusPill({ status, compact = false }) {
  const meta = STATUS_META[status] || STATUS_META[STATUS.UNPAID]
  const Icon = meta.icon
  return (
    <View style={[styles.pill, { backgroundColor: meta.bg, borderColor: meta.border }]}>
      <Icon size={13} color={meta.fg} />
      <Text style={[styles.pillText, { color: meta.fg }]} numberOfLines={1}>
        {compact && status === STATUS.PENDING ? 'Pending' : compact && status === STATUS.PARTIAL ? 'Partial' : meta.label}
      </Text>
    </View>
  )
}

export function InfoRow({ label, value, strong = false, valueColor, last = false }) {
  return (
    <View style={[styles.infoRow, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[strong ? styles.infoValueStrong : styles.infoValue, valueColor && { color: valueColor }]} selectable>
        {value}
      </Text>
    </View>
  )
}

export function Banner({ tone = 'info', title, children, icon: Icon }) {
  const palette = {
    info: { fg: colors.info, bg: colors.infoBg, border: colors.infoBorder },
    warning: { fg: colors.warning, bg: colors.warningBg, border: colors.warningBorder },
    danger: { fg: colors.danger, bg: colors.dangerBg, border: colors.dangerBorder },
    success: { fg: colors.success, bg: colors.successBg, border: colors.successBorder },
  }[tone]
  return (
    <View style={[styles.banner, { backgroundColor: palette.bg, borderColor: palette.border }]} accessibilityRole="alert">
      {Icon ? <Icon size={20} color={palette.fg} style={{ marginTop: 1 }} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Text style={[styles.bannerTitle, { color: palette.fg }]}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={styles.bannerBody}>{children}</Text> : children}
      </View>
    </View>
  )
}

export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <View style={styles.empty}>
      {Icon ? (
        <View style={styles.emptyIcon}>
          <Icon size={28} color={colors.brand600} />
        </View>
      ) : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {action}
    </View>
  )
}

export function ErrorState({ message, onRetry, retrying }) {
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.dangerBg }]}>
        <AlertTriangle size={28} color={colors.danger} />
      </View>
      <Text style={styles.emptyTitle}>Could not load this page</Text>
      <Text style={styles.emptyMessage}>{message || 'Something went wrong. Please try again.'}</Text>
      {onRetry ? (
        <Button title="Try again" icon={RefreshCw} variant="secondary" onPress={onRetry} loading={retrying} style={{ alignSelf: 'stretch' }} />
      ) : null}
    </View>
  )
}

export function Skeleton({ height = 16, width = '100%', style, rounded = radius.sm }) {
  const [opacity] = useState(() => new Animated.Value(0.45))
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])
  return <Animated.View style={[{ height, width, borderRadius: rounded, backgroundColor: colors.surfaceMuted, opacity }, style]} />
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <View style={[styles.card, { gap: space.md }]} accessibilityLabel="Loading">
      <Skeleton width="45%" height={14} />
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} height={index === 0 ? 26 : 14} width={index === 0 ? '70%' : `${90 - index * 12}%`} />
      ))}
    </View>
  )
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  screenContent: { paddingHorizontal: space.lg, paddingTop: space.md, gap: space.lg },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pressed: { opacity: 0.6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.sm },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: { ...type.title, color: colors.text },
  headerSubtitle: { ...type.small, color: colors.textMuted, marginTop: 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  cardPressed: { backgroundColor: colors.brand50 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -space.sm },
  sectionTitle: { ...type.caption, color: colors.textMuted, textTransform: 'uppercase' },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonSmall: { minHeight: 40, paddingHorizontal: space.md, borderRadius: radius.sm },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16 },
  buttonTextSmall: { fontSize: 14 },
  field: { gap: 6 },
  fieldLabel: { ...type.smallStrong, color: colors.text },
  inputWrap: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  inputFocused: { borderColor: colors.brand500, borderWidth: 2, paddingHorizontal: space.md - 1 },
  inputError: { borderColor: colors.danger },
  inputReadOnly: { backgroundColor: colors.surface },
  input: { flex: 1, ...type.body, color: colors.text, paddingVertical: space.md },
  prefix: { ...type.bodyStrong, color: colors.textMuted },
  fieldHint: { ...type.small, color: colors.textMuted },
  fieldError: { ...type.smallStrong, color: colors.danger },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  pillText: { fontFamily: fonts.semibold, fontSize: 12 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  infoLabel: { ...type.small, color: colors.textMuted },
  infoValue: { ...type.bodyStrong, color: colors.text, flexShrink: 1, textAlign: 'right' },
  infoValueStrong: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, flexShrink: 1, textAlign: 'right' },
  banner: { flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  bannerTitle: { ...type.smallStrong },
  bannerBody: { ...type.small, color: colors.text },
  empty: { alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.lg, gap: space.md },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.brand50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...type.heading, color: colors.text, textAlign: 'center' },
  emptyMessage: { ...type.body, color: colors.textMuted, textAlign: 'center', maxWidth: 320 },
})
