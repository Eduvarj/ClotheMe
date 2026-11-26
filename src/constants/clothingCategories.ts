import type {
  ClothingCategory,
  ClothingCategoryFilter,
  ClothingColor,
} from '../types/clothing';

export const CLOTHING_CATEGORIES: readonly ClothingCategory[] = [
  'Playera',
  'Pantalón',
  'Calzado',
  'Accesorio',
];

export const CLOTHING_CATEGORY_FILTERS: readonly ClothingCategoryFilter[] = [
  'Todas',
  ...CLOTHING_CATEGORIES,
];

export const CLOTHING_COLORS: readonly { label: ClothingColor; value: string }[] = [
  { label: 'Negro', value: '#202124' },
  { label: 'Blanco', value: '#ffffff' },
  { label: 'Gris', value: '#8b9097' },
  { label: 'Beige', value: '#d9c8a9' },
  { label: 'Café', value: '#744c32' },
  { label: 'Rojo', value: '#c94545' },
  { label: 'Rosa', value: '#e69ab3' },
  { label: 'Naranja', value: '#de7b32' },
  { label: 'Amarillo', value: '#e0bd35' },
  { label: 'Verde', value: '#4f8a63' },
  { label: 'Azul', value: '#4778bd' },
  { label: 'Morado', value: '#7655a6' },
];
