import { useMemo, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Banknote,
  Building2,
  Camera,
  CheckCircle2,
  Clock3,
  Hash,
  Images,
  Landmark,
  MessageSquareText,
  Smartphone,
  Trash2,
  UserRound,
  Wallet,
} from 'lucide-react-native'
import { useAccount } from '../hooks/useAccount'
import { submitPayment } from '../api'
import { keys } from '../lib/queryClient'
import { payableRows } from '../lib/fees'
import { PAYMENT_METHODS, formatPkr, periodLabel, shortPeriodLabel } from '../lib/format'
import { prepareProofImage } from '../lib/image'
import {
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InfoRow,
  Screen,
  ScreenHeader,
  SectionTitle,
  SkeletonCard,
  TextField,
} from '../components/ui'
import { OfflineBanner, useOnline } from '../components/OfflineBanner'
import { colors, fonts, radius, space, type } from '../theme'

const METHOD_ICONS = { jazzcash: Smartphone, easypaisa: Wallet, bank_transfer: Landmark, cash: Banknote }

function parseAmount(text) {
  const cleaned = String(text).replace(/,/g, '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN
  return Number(cleaned)
}

function SuccessView({ result, row, onHome, onMonth }) {
  return (
    <Screen>
      <View style={styles.success}>
        <View style={styles.successIcon}>
          <CheckCircle2 size={44} color={colors.success} />
        </View>
        <Text style={styles.successTitle} accessibilityRole="header">
          Payment sent for checking
        </Text>
        <Text style={styles.successBody}>
          The committee will check your screenshot and approve your {formatPkr(result.amount)} payment for{' '}
          {periodLabel(row.year, row.month)}. You will get a notification and a receipt once it is approved.
        </Text>
        <View style={styles.successPill}>
          <Clock3 size={16} color={colors.warning} />
          <Text style={styles.successPillText}>Pending Verification</Text>
        </View>
      </View>
      <Button title="Back to home" onPress={onHome} />
      <Button title={`View ${periodLabel(row.year, row.month)}`} variant="secondary" onPress={onMonth} />
    </Screen>
  )
}

export default function PayScreen() {
  const router = useRouter()
  const params = useLocalSearchParams()
  const queryClient = useQueryClient()
  const online = useOnline()
  const { data, rows, isPending, error, refetch, isRefetching } = useAccount()

  const payable = useMemo(() => payableRows(rows), [rows])
  const [monthKey, setMonthKey] = useState(null)
  const selectedKey = monthKey || (payable.some((row) => row.key === params.month) ? params.month : payable[0]?.key)
  const row = payable.find((item) => item.key === selectedKey) || null

  const [amountText, setAmountText] = useState(null)
  const [method, setMethod] = useState('jazzcash')
  const [transactionRef, setTransactionRef] = useState('')
  const [payerAccount, setPayerAccount] = useState('')
  const [note, setNote] = useState('')
  const [image, setImage] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const [errors, setErrors] = useState({})
  const [stage, setStage] = useState(null)

  const amountValue = amountText === null ? String(row?.remaining ?? '') : amountText
  const methodMeta = PAYMENT_METHODS.find((item) => item.value === method)

  const mutation = useMutation({
    mutationFn: async (payload) => {
      setStage('Uploading screenshot…')
      const result = await submitPayment({ ...payload, onStage: setStage })
      return result
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.account })
      queryClient.invalidateQueries({ queryKey: keys.notifications })
    },
    onSettled: () => setStage(null),
  })

  const pickImage = async (source) => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync()
        if (!permission.granted) {
          Alert.alert('Camera permission needed', 'Allow camera access in Settings, or choose a screenshot from your gallery instead.')
          return
        }
      }
      const options = { mediaTypes: ['images'], quality: 0.85, allowsEditing: false, exif: false }
      const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
      if (picked.canceled || !picked.assets?.length) return
      setPreparing(true)
      const prepared = await prepareProofImage(picked.assets[0])
      setImage(prepared)
      setErrors((current) => ({ ...current, image: null }))
    } catch {
      Alert.alert('Could not use this image', 'Please try a different photo or screenshot.')
    } finally {
      setPreparing(false)
    }
  }

  const validate = () => {
    const next = {}
    const amount = parseAmount(amountValue)
    if (!row) next.month = 'Choose a month to pay.'
    if (!Number.isFinite(amount) || amount <= 0) next.amount = 'Enter the amount you paid, for example 100.'
    else if (row && amount > row.remaining) next.amount = `You owe ${formatPkr(row.remaining)} for this month. Enter that amount or less.`
    const ref = transactionRef.trim()
    if (methodMeta.needsRef && ref.length < 4) next.transactionRef = 'Enter the transaction ID from your payment message (at least 4 characters).'
    if (!methodMeta.needsRef && ref && ref.length < 4) next.transactionRef = 'A slip number needs at least 4 characters, or leave it empty.'
    if (!image) next.image = method === 'cash' ? 'Add a photo of the committee slip.' : 'Add a screenshot of your payment.'
    setErrors(next)
    return Object.keys(next).length === 0 ? amount : null
  }

  const submit = () => {
    if (mutation.isPending) return
    const amount = validate()
    if (amount === null) return
    mutation.mutate({
      memberId: data.member.id,
      year: row.year,
      month: row.month,
      amount,
      method,
      transactionRef: transactionRef.trim(),
      payerAccount: payerAccount.trim(),
      note: note.trim(),
      image,
    })
  }

  if (mutation.isSuccess && mutation.variables) {
    const paidRow = { year: mutation.variables.year, month: mutation.variables.month }
    const key = `${paidRow.year}-${String(paidRow.month).padStart(2, '0')}`
    return (
      <SuccessView
        result={mutation.data || { amount: mutation.variables.amount }}
        row={paidRow}
        onHome={() => router.dismissTo('/')}
        onMonth={() => router.replace(`/month/${key}`)}
      />
    )
  }

  if (isPending) {
    return (
      <Screen>
        <ScreenHeader back title="Pay monthly fee" />
        <SkeletonCard lines={2} />
        <SkeletonCard lines={4} />
      </Screen>
    )
  }
  if (!data) {
    return (
      <Screen>
        <ScreenHeader back title="Pay monthly fee" />
        <ErrorState message={error?.message} onRetry={refetch} retrying={isRefetching} />
      </Screen>
    )
  }
  if (!payable.length) {
    return (
      <Screen>
        <ScreenHeader back title="Pay monthly fee" />
        <EmptyState
          icon={CheckCircle2}
          title="Nothing to pay right now"
          message="All your months are paid or waiting for committee verification."
          action={<Button title="Back to home" variant="secondary" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />}
        />
      </Screen>
    )
  }

  const submitting = mutation.isPending

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        footer={
          <View style={{ gap: space.sm }}>
            {!online ? <Text style={styles.footerHint}>Connect to the internet to send your payment.</Text> : null}
            <Button
              title={submitting ? stage || 'Sending…' : `Submit ${Number.isFinite(parseAmount(amountValue)) ? formatPkr(parseAmount(amountValue)) : 'payment'}`}
              onPress={submit}
              loading={submitting}
              disabled={!online || preparing}
            />
          </View>
        }
      >
        <ScreenHeader back title="Pay monthly fee" subtitle="Send proof of payment to the committee" />
        <OfflineBanner message="You are offline. You can fill the form, but sending needs internet." />
        {mutation.isError ? (
          <Banner tone="danger" icon={AlertCircle} title="Payment not sent">
            {mutation.error?.message || 'Please try again.'}
          </Banner>
        ) : null}

        <SectionTitle>1 · Month</SectionTitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
          {payable.map((item) => {
            const selected = item.key === selectedKey
            return (
              <Pressable
                key={item.key}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  setMonthKey(item.key)
                  setAmountText(null)
                  setErrors((current) => ({ ...current, amount: null, month: null }))
                }}
                style={[styles.monthChip, selected && styles.monthChipSelected]}
              >
                <Text style={[styles.monthChipLabel, selected && { color: colors.white }]}>{shortPeriodLabel(item.year, item.month)}</Text>
                <Text style={[styles.monthChipAmount, selected && { color: colors.brand100 }]}>{formatPkr(item.remaining)} due</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        {row ? (
          <Card style={{ paddingVertical: space.xs }}>
            <InfoRow label="Month" value={periodLabel(row.year, row.month)} />
            <InfoRow label="Monthly fee" value={formatPkr(row.fee)} />
            {row.paid > 0 ? <InfoRow label="Already paid" value={formatPkr(row.paid)} valueColor={colors.success} /> : null}
            <InfoRow label="Amount due" value={formatPkr(row.remaining)} strong valueColor={colors.danger} last />
          </Card>
        ) : null}
        {row?.status === 'rejected' && row.latestSubmission?.rejection_reason ? (
          <Banner tone="danger" icon={AlertCircle} title="Last time this was rejected">
            {row.latestSubmission.rejection_reason}
          </Banner>
        ) : null}

        <TextField
          label="Amount you paid"
          prefix="PKR"
          value={amountValue}
          onChangeText={(value) => {
            setAmountText(value.replace(/[^\d.]/g, ''))
            if (errors.amount) setErrors((current) => ({ ...current, amount: null }))
          }}
          keyboardType="decimal-pad"
          error={errors.amount}
          hint="Change this only if you paid part of the fee."
          maxLength={9}
        />

        <SectionTitle>2 · How did you pay?</SectionTitle>
        <View style={styles.methods}>
          {PAYMENT_METHODS.map((item) => {
            const Icon = METHOD_ICONS[item.value] || Building2
            const selected = item.value === method
            return (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={item.label}
                onPress={() => {
                  setMethod(item.value)
                  setErrors((current) => ({ ...current, transactionRef: null, image: null }))
                }}
                style={[styles.method, selected && styles.methodSelected]}
              >
                <Icon size={22} color={selected ? colors.brand700 : colors.textMuted} />
                <Text style={[styles.methodLabel, selected && { color: colors.brand800 }]}>{item.label}</Text>
                <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
              </Pressable>
            )
          })}
        </View>
        {method === 'cash' ? (
          <Banner tone="info" icon={Banknote}>
            Use this when you handed cash to a committee member. Add a clear photo of the slip they gave you.
          </Banner>
        ) : null}

        <TextField
          label={method === 'cash' ? 'Slip number (optional)' : 'Transaction ID'}
          icon={Hash}
          placeholder={methodMeta.refHint}
          value={transactionRef}
          onChangeText={(value) => {
            setTransactionRef(value)
            if (errors.transactionRef) setErrors((current) => ({ ...current, transactionRef: null }))
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={80}
          error={errors.transactionRef}
        />
        {method !== 'cash' ? (
          <TextField
            label="Paid from (optional)"
            icon={UserRound}
            placeholder={method === 'bank_transfer' ? 'Account title or last 4 digits' : 'Mobile number used'}
            value={payerAccount}
            onChangeText={setPayerAccount}
            maxLength={60}
            hint="Helps the committee match your payment if it came from someone else's account."
          />
        ) : null}

        <SectionTitle>3 · {method === 'cash' ? 'Slip photo' : 'Payment screenshot'}</SectionTitle>
        {image ? (
          <Card style={{ padding: space.sm, gap: space.sm }}>
            <Image source={{ uri: image.uri }} style={styles.preview} contentFit="contain" accessibilityLabel="Selected payment screenshot" />
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button title="Replace" variant="secondary" size="sm" icon={Images} onPress={() => pickImage('library')} style={{ flex: 1 }} disabled={submitting} />
              <Button title="Remove" variant="danger" size="sm" icon={Trash2} onPress={() => setImage(null)} style={{ flex: 1 }} disabled={submitting} />
            </View>
          </Card>
        ) : (
          <View style={[styles.dropzone, errors.image && { borderColor: colors.danger }]}>
            <Text style={styles.dropTitle}>{preparing ? 'Preparing image…' : 'Add a clear picture of the payment'}</Text>
            <Text style={styles.dropBody}>The transaction ID, amount and date should be easy to read. Only the committee can see it.</Text>
            <View style={{ flexDirection: 'row', gap: space.sm, alignSelf: 'stretch' }}>
              <Button title="Take photo" icon={Camera} variant="secondary" size="sm" onPress={() => pickImage('camera')} style={{ flex: 1 }} loading={preparing} />
              <Button title="Gallery" icon={Images} variant="secondary" size="sm" onPress={() => pickImage('library')} style={{ flex: 1 }} disabled={preparing} />
            </View>
            {errors.image ? <Text style={styles.errorText}>{errors.image}</Text> : null}
          </View>
        )}

        <TextField
          label="Note for the committee (optional)"
          icon={MessageSquareText}
          value={note}
          onChangeText={setNote}
          maxLength={500}
          multiline
          inputStyle={{ minHeight: 72, textAlignVertical: 'top' }}
        />
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  monthChip: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    minWidth: 112,
  },
  monthChipSelected: { backgroundColor: colors.brand800, borderColor: colors.brand800 },
  monthChipLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  monthChipAmount: { ...type.small, color: colors.textMuted, marginTop: 2 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  method: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  methodSelected: { borderColor: colors.brand500, borderWidth: 2, padding: space.md - 1, backgroundColor: colors.brand50 },
  methodLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, flex: 1 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.brand600 },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand600 },
  preview: { width: '100%', height: 320, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  dropzone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.brand300,
    borderRadius: radius.lg,
    backgroundColor: colors.brand50,
    padding: space.lg,
    gap: space.sm,
    alignItems: 'center',
  },
  dropTitle: { ...type.bodyStrong, color: colors.brand900, textAlign: 'center' },
  dropBody: { ...type.small, color: colors.textMuted, textAlign: 'center', marginBottom: space.xs },
  errorText: { ...type.smallStrong, color: colors.danger },
  footerHint: { ...type.small, color: colors.warning, textAlign: 'center' },
  success: { alignItems: 'center', gap: space.md, paddingTop: space.xxxl, paddingBottom: space.lg },
  successIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { ...type.title, color: colors.text, textAlign: 'center' },
  successBody: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  successPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  successPillText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.warning },
})
