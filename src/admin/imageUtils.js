// src/utils/imageUtils.js

const MAX_SIDE = 800 // px

/**
 * Shrinks an image file and returns it as a Base64 JPEG data URL.
 * @param {File} file - The raw file from an input or drop zone.
 * @returns {Promise<string>}
 */
export async function fileToSmallDataUrl(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}