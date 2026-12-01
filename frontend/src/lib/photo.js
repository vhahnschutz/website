// Les photos de téléphone dépassent souvent la limite de 5 Mo du stockage.
// Elles sont donc réduites et réencodées en JPEG avant l'envoi. Le réencodage
// retire aussi les métadonnées du fichier, dont la position GPS.

const maxSide = 2000
const jpegQuality = 0.85

const unreadableMessage =
  'Cette photo ne peut pas être lue. Choisissez une image JPEG, PNG ou WebP.'
const encodingMessage =
  'Impossible de préparer cette photo. Essayez avec une photo plus petite.'

// Dimensions réduites pour que le grand côté tienne dans la limite,
// sans jamais agrandir.
export function fitWithin(width, height, limit) {
  const scale = Math.min(1, limit / Math.max(width, height))

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

async function decodePhoto(file) {
  try {
    // Respecte l'orientation enregistrée par l'appareil photo.
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    console.error('Photo illisible :', error)
    throw new Error(unreadableMessage, { cause: error })
  }
}

function encodeJpeg(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(encodingMessage))),
      'image/jpeg',
      jpegQuality,
    )
  })
}

export async function preparePhoto(file) {
  const bitmap = await decodePhoto(file)

  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, maxSide)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)

    return await encodeJpeg(canvas)
  } finally {
    bitmap.close()
  }
}
