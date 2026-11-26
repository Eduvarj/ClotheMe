import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Image, Platform } from 'react-native';

import type { LocalWardrobeImage } from '../types/clothing';
import {
  getImageByteSize,
  persistWardrobeImage,
  removeWardrobeImage,
} from './imageStorage';

export const MAX_SOURCE_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_UPLOAD_IMAGE_BYTES = 8 * 1024 * 1024;

const MAX_IMAGE_DIMENSION = 1600;
const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
const SUPPORTED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']);

function getExtension(value: string | null | undefined) {
  const cleanValue = value?.split('?')[0];
  const extension = cleanValue?.split('.').pop()?.toLowerCase();
  return extension && extension !== cleanValue ? extension : null;
}

function validateSourceFormat(asset: ImagePickerAsset) {
  if (asset.type && asset.type !== 'image') {
    throw new Error('El archivo seleccionado no es una imagen.');
  }

  const normalizedMimeType = asset.mimeType?.toLowerCase();
  const extension = getExtension(asset.fileName) ?? getExtension(asset.uri);

  if (
    (normalizedMimeType && !SUPPORTED_MIME_TYPES.has(normalizedMimeType)) ||
    (!normalizedMimeType && extension && !SUPPORTED_EXTENSIONS.has(extension))
  ) {
    throw new Error('Usa una imagen JPG, PNG, WebP, HEIC o HEIF.');
  }
}

function getImageDimensions(uri: string) {
  return new Promise<{ height: number; width: number }>((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ height, width }),
      () => reject(new Error('No se pudo abrir la imagen seleccionada.')),
    );
  });
}

async function normalizeImage(
  sourceUri: string,
  dimensions: { height: number; width: number },
): Promise<LocalWardrobeImage> {
  const context = ImageManipulator.manipulate(sourceUri);
  const largestDimension = Math.max(dimensions.width, dimensions.height);

  if (largestDimension > MAX_IMAGE_DIMENSION) {
    if (dimensions.width >= dimensions.height) {
      context.resize({ width: MAX_IMAGE_DIMENSION, height: null });
    } else {
      context.resize({ height: MAX_IMAGE_DIMENSION, width: null });
    }
  }

  const renderedImage = await context.renderAsync();
  const result = await renderedImage.saveAsync({
    base64: Platform.OS === 'web',
    compress: 0.8,
    format: SaveFormat.JPEG,
  });
  const normalizedUri =
    Platform.OS === 'web' && result.base64
      ? `data:image/jpeg;base64,${result.base64}`
      : result.uri;
  const localUri = await persistWardrobeImage(normalizedUri);

  try {
    const byteSize = await getImageByteSize(localUri);

    if (byteSize > MAX_UPLOAD_IMAGE_BYTES) {
      throw new Error('La imagen sigue siendo mayor a 8 MB después de optimizarla.');
    }

    return {
      byteSize,
      height: result.height,
      localUri,
      mimeType: 'image/jpeg',
      width: result.width,
    };
  } catch (error) {
    await removeWardrobeImage(localUri);
    throw error;
  }
}

export async function preparePickedImage(asset: ImagePickerAsset) {
  validateSourceFormat(asset);
  const sourceByteSize = asset.fileSize ?? (await getImageByteSize(asset.uri));

  if (sourceByteSize > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error('La imagen original no puede superar 20 MB.');
  }

  return normalizeImage(asset.uri, {
    height: asset.height,
    width: asset.width,
  });
}

export async function prepareLegacyImage(sourceUri: string) {
  const byteSize = await getImageByteSize(sourceUri);

  if (byteSize > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error('La imagen local supera 20 MB.');
  }

  const dimensions = await getImageDimensions(sourceUri);
  return normalizeImage(sourceUri, dimensions);
}

export async function imageUriToArrayBuffer(imageUri: string) {
  if (Platform.OS === 'web') {
    const response = await fetch(imageUri);

    if (!response.ok) {
      throw new Error('No se pudo leer la foto para subirla.');
    }

    return response.arrayBuffer();
  }

  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return decode(base64);
}
