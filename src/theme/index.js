// Design tokens shared by every screen. Palette and type follow the Nasirabad Water
// brand used by the Admin Dashboard; adjust here to retune the whole app.
export const colors = {
  brand50: '#EEF6FB',
  brand100: '#D4E8F4',
  brand200: '#ABD0E8',
  brand300: '#78B2D6',
  brand500: '#2E78A6',
  brand600: '#226089',
  brand700: '#1D4D6E',
  brand800: '#1B415C',
  brand900: '#123044',
  brand950: '#0B1F2E',

  accent50: '#F0FDFA',
  accent100: '#CCFBF1',
  accent500: '#14B8A6',
  accent600: '#0D9488',
  accent700: '#0F766E',

  surface: '#F4F7FA',
  surfaceMuted: '#E8EEF4',
  card: '#FFFFFF',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  text: '#0B1F2E',
  textMuted: '#526173',
  textSubtle: '#7A8898',
  white: '#FFFFFF',

  success: '#047857',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  warning: '#B45309',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  danger: '#BE123C',
  dangerBg: '#FFF1F2',
  dangerBorder: '#FECDD3',
  info: '#226089',
  infoBg: '#EEF6FB',
  infoBorder: '#ABD0E8',
  partial: '#7C3AED',
  partialBg: '#F5F3FF',
  partialBorder: '#DDD6FE',
}

export const fonts = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semibold: 'IBMPlexSans_600SemiBold',
  bold: 'IBMPlexSans_700Bold',
}

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 }

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 }

export const shadow = {
  card: {
    shadowColor: '#0B1F2E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F2E',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
}
