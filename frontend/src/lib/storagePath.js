// Chemin d'un fichier à l'intérieur de son bucket, tiré de son URL publique.
export function storagePath(publicUrl, bucket) {
  const path = publicUrl?.split(`/storage/v1/object/public/${bucket}/`)[1]
  return path ? decodeURIComponent(path.split('?')[0]) : null
}
