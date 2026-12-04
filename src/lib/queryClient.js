import { AppState, Platform } from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(state.isConnected !== false && state.isInternetReachable !== false)
  }),
)

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (status) => {
    focusManager.setFocused(status === 'active')
  })
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 1000 * 60 * 60 * 24 * 14,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: 0,
    },
  },
})

// Last-loaded fees and alerts stay readable on a cold start without signal.
// Cleared on sign-out; signed screenshot URLs are never persisted.
export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'nasirabad.query-cache',
  throttleTime: 2000,
})

export const persistOptions = {
  persister,
  maxAge: 1000 * 60 * 60 * 24 * 14,
  buster: 'v1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      query.state.status === 'success' && ['account', 'notifications', 'receipt'].includes(query.queryKey[0]),
  },
}

export async function clearQueryCache() {
  queryClient.clear()
  await persister.removeClient()
}

export const keys = {
  account: ['account'],
  notifications: ['notifications'],
  receipt: (id) => ['receipt', id],
  proof: (path) => ['proof', path],
}
