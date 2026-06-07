/**
 * Subida directa de imágenes a Cloudinary (unsigned upload).
 *
 * Flujo:
 *  1. El usuario selecciona un archivo en el formulario.
 *  2. El frontend llama a uploadImage() — va directo a Cloudinary sin pasar por el backend.
 *  3. Cloudinary devuelve la URL pública de la imagen.
 *  4. Esa URL se guarda en el campo imageUrl del formulario.
 *  5. Al hacer submit, el backend recibe solo la URL (string) y la almacena en la BD.
 *
 * Configuración necesaria en .env:
 *   CLOUDINARY_CLOUD_NAME=tu_cloud_name
 *   CLOUDINARY_UPLOAD_PRESET=kantus_products   (unsigned preset)
 */
export const useCloudinary = () => {
  const config = useRuntimeConfig()
  const cloudName = config.public.cloudinaryCloudName as string
  const uploadPreset = config.public.cloudinaryUploadPreset as string

  const uploading = ref(false)
  const uploadError = ref<string | null>(null)
  const uploadProgress = ref(0)

  /**
   * Sube un archivo de imagen a Cloudinary y devuelve la URL pública.
   * @param file Archivo seleccionado por el usuario
   * @returns URL de la imagen en Cloudinary, o null si falló
   */
  async function uploadImage(file: File): Promise<string | null> {
    if (!cloudName || !uploadPreset) {
      uploadError.value = 'Cloudinary no está configurado. Agrega CLOUDINARY_CLOUD_NAME y CLOUDINARY_UPLOAD_PRESET en .env'
      console.error('[Cloudinary]', uploadError.value)
      return null
    }

    uploading.value = true
    uploadError.value = null
    uploadProgress.value = 0

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('upload_preset', uploadPreset)
      formData.append('folder', 'kantus/products')

      const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`

      const response = await fetch(url, {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err?.error?.message ?? `Error ${response.status}`)
      }

      const data = await response.json()
      uploadProgress.value = 100
      // Insertar transformaciones: recorte inteligente 600×400, calidad y formato automáticos.
      // Así todas las imágenes de productos se ven uniformes sin importar la foto original.
      return applyTransformations(data.secure_url as string)
    } catch (error) {
      uploadError.value = getApiErrorMessage(error, 'Error al subir la imagen')
      console.error('[Cloudinary] Error de subida:', error)
      return null
    } finally {
      uploading.value = false
    }
  }

  /** Valida que el archivo sea una imagen y no supere el límite (5 MB por defecto) */
  function validateFile(file: File, maxMb = 5): string | null {
    if (!file.type.startsWith('image/')) {
      return 'El archivo debe ser una imagen (JPG, PNG, WEBP…)'
    }
    if (file.size > maxMb * 1024 * 1024) {
      return `La imagen no puede superar ${maxMb} MB`
    }
    return null
  }

  /**
   * Inserta transformaciones de Cloudinary en la URL para que todas las
   * imágenes de productos tengan el mismo tamaño y aspecto, sin importar
   * cómo sea la foto original (vertical, horizontal, cuadrada, etc.).
   */
  function applyTransformations(url: string): string {
    // Cloudinary URLs tienen la forma: .../image/upload/v.../archivo
    // Insertamos los parámetros justo después de "/upload/"
    return url.replace('/upload/', '/upload/c_fill,w_600,h_400,q_auto,f_auto/')
  }

  return {
    uploading,
    uploadError,
    uploadProgress,
    uploadImage,
    validateFile
  }
}
