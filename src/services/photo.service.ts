import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { fitWithin } from '@/domain/photo';

export type PhotoSource = 'camera' | 'library';

export type PhotoOptions = {
  /** Lado más largo permitido, en píxeles. */
  maxSide: number;
  /** Calidad JPEG de 0 a 1. */
  quality: number;
  /** Deja recortar la foto antes de guardarla. */
  allowsEditing: boolean;
  aspect?: [number, number];
};

/** Foto de un producto: pequeña, porque se guarda dentro de la base de datos. */
export const PRODUCT_PHOTO_OPTIONS: PhotoOptions = {
  maxSide: 480,
  quality: 0.7,
  allowsEditing: true,
  aspect: [4, 3],
};

/** Tamaño máximo del texto base64 de una foto ya reducida (unos 450 KB). */
const MAX_BASE64_LENGTH = 600_000;

/**
 * Toma una foto con la cámara o la elige de la galería, la reduce y la devuelve como "data URI".
 * Devuelve null si el usuario canceló. Lanza un error con un mensaje claro si algo falla.
 */
export async function takePhoto(
  source: PhotoSource,
  options: PhotoOptions,
): Promise<string | null> {
  const pickerOptions: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: options.allowsEditing,
    aspect: options.aspect,
    quality: 1,
  };

  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error(
        'Para tomar fotos, permite el acceso a la cámara en los ajustes del teléfono. También puedes elegir una foto de la galería.',
      );
    }
    result = await ImagePicker.launchCameraAsync(pickerOptions);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(pickerOptions);
  }

  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) {
    return null;
  }

  const context = ImageManipulator.manipulate(asset.uri);
  const target = fitWithin(asset.width, asset.height, options.maxSide);
  if (target) {
    context.resize(target);
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({
    format: ImageManipulator.SaveFormat.JPEG,
    compress: options.quality,
    base64: true,
  });

  if (!saved.base64) {
    throw new Error('No se pudo leer la foto. Intenta con otra.');
  }
  if (saved.base64.length > MAX_BASE64_LENGTH) {
    throw new Error('La foto es demasiado pesada. Prueba con otra más sencilla.');
  }
  return `data:image/jpeg;base64,${saved.base64}`;
}

/** Evidencia de una transferencia: más grande que la foto de un producto, para poder leer el mensaje. */
export const EVIDENCE_PHOTO_OPTIONS: PhotoOptions = {
  maxSide: 1024,
  quality: 0.65,
  allowsEditing: false,
};