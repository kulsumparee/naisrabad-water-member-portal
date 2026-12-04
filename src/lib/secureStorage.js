import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

// SecureStore (Android Keystore) values are limited to about 2 KB, and a Supabase session
// is larger, so each value is split across numbered chunks.
const CHUNK_SIZE = 1800

function safeKey(key) {
  return key.replace(/[^A-Za-z0-9._-]/g, '_')
}

async function readChunked(key) {
  const base = safeKey(key)
  const countValue = await SecureStore.getItemAsync(`${base}.n`)
  if (countValue === null) return null
  const count = Number(countValue)
  const parts = []
  for (let index = 0; index < count; index += 1) {
    const part = await SecureStore.getItemAsync(`${base}.${index}`)
    if (part === null) return null
    parts.push(part)
  }
  return parts.join('')
}

async function removeChunked(key) {
  const base = safeKey(key)
  const countValue = await SecureStore.getItemAsync(`${base}.n`)
  const count = countValue === null ? 0 : Number(countValue)
  for (let index = 0; index < count; index += 1) {
    await SecureStore.deleteItemAsync(`${base}.${index}`)
  }
  await SecureStore.deleteItemAsync(`${base}.n`)
}

async function writeChunked(key, value) {
  await removeChunked(key)
  const base = safeKey(key)
  const count = Math.ceil(value.length / CHUNK_SIZE)
  for (let index = 0; index < count; index += 1) {
    await SecureStore.setItemAsync(`${base}.${index}`, value.slice(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE))
  }
  await SecureStore.setItemAsync(`${base}.n`, String(count))
}

const webStorage = {
  getItem: async (key) => globalThis.localStorage?.getItem(key) ?? null,
  setItem: async (key, value) => globalThis.localStorage?.setItem(key, value),
  removeItem: async (key) => globalThis.localStorage?.removeItem(key),
}

export const secureStorage =
  Platform.OS === 'web'
    ? webStorage
    : { getItem: readChunked, setItem: writeChunked, removeItem: removeChunked }
