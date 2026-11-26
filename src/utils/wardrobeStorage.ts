import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ClothingCategory, LegacyClothingItem } from '../types/clothing';

const WARDROBE_STORAGE_KEY = '@clotheme/wardrobe-items';
const VALID_CATEGORIES: ClothingCategory[] = ['Playera', 'Pantalón', 'Calzado', 'Accesorio'];

function isClothingItem(value: unknown): value is LegacyClothingItem {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Partial<LegacyClothingItem>;

  return (
    typeof item.id === 'string' &&
    typeof item.imageUri === 'string' &&
    typeof item.createdAt === 'string' &&
    Boolean(item.category && VALID_CATEGORIES.includes(item.category))
  );
}

export async function loadLegacyWardrobeItems(): Promise<LegacyClothingItem[]> {
  const storedItems = await AsyncStorage.getItem(WARDROBE_STORAGE_KEY);

  if (!storedItems) {
    return [];
  }

  let parsedItems: unknown;

  try {
    parsedItems = JSON.parse(storedItems);
  } catch {
    return [];
  }

  if (!Array.isArray(parsedItems)) {
    return [];
  }

  return parsedItems.filter(isClothingItem);
}

// Kept for the v1 data format. Phase 1 never removes or overwrites these local copies.
export async function saveWardrobeItems(items: LegacyClothingItem[]) {
  await AsyncStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(items));
}
