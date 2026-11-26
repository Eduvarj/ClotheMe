export type ClothingCategory = 'Playera' | 'Pantalón' | 'Calzado' | 'Accesorio';

export type ClothingCategoryFilter = 'Todas' | ClothingCategory;

export type ClothingColor =
  | 'Negro'
  | 'Blanco'
  | 'Gris'
  | 'Beige'
  | 'Café'
  | 'Rojo'
  | 'Rosa'
  | 'Naranja'
  | 'Amarillo'
  | 'Verde'
  | 'Azul'
  | 'Morado';

export type ClothingItem = {
  id: string;
  ownerId: string;
  clientReference: string;
  category: ClothingCategory;
  primaryColor: ClothingColor | null;
  photoPath: string;
  imageUri: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LocalWardrobeImage = {
  byteSize: number;
  height: number;
  localUri: string;
  mimeType: 'image/jpeg';
  width: number;
};

export type LegacyClothingItem = {
  id: string;
  category: ClothingCategory;
  imageUri: string;
  createdAt: string;
};
