import { Platform } from 'react-native'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { File } from 'expo-file-system'

const MAX_WIDTH = 1280
export const MAX_PROOF_BYTES = 3 * 1024 * 1024

// Phone screenshots are often 3-5 MB; shrink them so uploads succeed on weak 3G
// and stay under the payment-proofs bucket limit.
export async function prepareProofImage(asset) {
  const context = ImageManipulator.manipulate(asset.uri)
  if (asset.width && asset.width > MAX_WIDTH) {
    context.resize({ width: MAX_WIDTH })
  }
  const rendered = await context.renderAsync()
  const saved = await rendered.saveAsync({ compress: 0.6, format: SaveFormat.JPEG })
  return { uri: saved.uri, width: saved.width, height: saved.height, mimeType: 'image/jpeg' }
}

export async function readImageBytes(uri) {
  if (Platform.OS === 'web') {
    const response = await fetch(uri)
    return response.arrayBuffer()
  }
  return new File(uri).arrayBuffer()
}
