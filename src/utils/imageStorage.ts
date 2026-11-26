import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

const WARDROBE_IMAGES_FOLDER = 'wardrobe-images';

function blobToDataUri(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('Unable to read image as data URI.'));
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error('Unable to read image as data URI.'));
    };

    reader.readAsDataURL(blob);
  });
}

async function persistWebImage(sourceUri: string) {
  if (sourceUri.startsWith('data:')) {
    return sourceUri;
  }

  const response = await fetch(sourceUri);
  const blob = await response.blob();

  return blobToDataUri(blob);
}

function getWardrobeImagesDirectory() {
  if (!FileSystem.documentDirectory) {
    return null;
  }

  return `${FileSystem.documentDirectory}${WARDROBE_IMAGES_FOLDER}/`;
}

function getFileExtension(uri: string) {
  const cleanUri = uri.split('?')[0] ?? uri;
  const fileName = cleanUri.split('/').pop();
  const extension = fileName?.split('.').pop();

  if (!extension || extension === fileName) {
    return 'jpg';
  }

  return extension;
}

async function ensureWardrobeImagesDirectory() {
  const directory = getWardrobeImagesDirectory();

  if (!directory) {
    return null;
  }

  const directoryInfo = await FileSystem.getInfoAsync(directory);

  if (!directoryInfo.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }

  return directory;
}

export async function persistWardrobeImage(sourceUri: string) {
  if (Platform.OS === 'web') {
    return persistWebImage(sourceUri);
  }

  const directory = await ensureWardrobeImagesDirectory();

  if (!directory || sourceUri.startsWith(directory)) {
    return sourceUri;
  }

  const extension = getFileExtension(sourceUri);
  const destinationUri = `${directory}${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.${extension}`;

  await FileSystem.copyAsync({
    from: sourceUri,
    to: destinationUri,
  });

  return destinationUri;
}

export async function removeWardrobeImage(imageUri: string) {
  if (Platform.OS === 'web') {
    return;
  }

  const directory = getWardrobeImagesDirectory();

  if (!directory || !imageUri.startsWith(directory)) {
    return;
  }

  await FileSystem.deleteAsync(imageUri, { idempotent: true });
}

export async function getImageByteSize(imageUri: string) {
  if (Platform.OS === 'web') {
    const response = await fetch(imageUri);

    if (!response.ok) {
      throw new Error('No se pudo leer la imagen seleccionada.');
    }

    return (await response.blob()).size;
  }

  const info = await FileSystem.getInfoAsync(imageUri);

  if (!info.exists) {
    throw new Error('La imagen ya no está disponible en este dispositivo.');
  }

  return info.size ?? 0;
}

export async function isWardrobeImageAvailable(imageUri: string) {
  if (!imageUri) {
    return false;
  }

  if (Platform.OS !== 'web') {
    try {
      const info = await FileSystem.getInfoAsync(imageUri);
      return info.exists;
    } catch {
      return false;
    }
  }

  if (imageUri.startsWith('data:image/')) {
    return imageUri.includes(',') && imageUri.length > 32;
  }

  try {
    const response = await fetch(imageUri);
    return response.ok && (await response.blob()).size > 0;
  } catch {
    return false;
  }
}
