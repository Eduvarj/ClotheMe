import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CLOTHING_CATEGORIES } from '../constants/clothingCategories';
import { theme } from '../styles/theme';
import type { ClothingCategory, ClothingColor, ClothingItem } from '../types/clothing';
import { AppButton } from './AppButton';
import { CategorySelector } from './CategorySelector';
import { ColorSwatchSelector } from './ColorSwatchSelector';

type EditClothingItemModalProps = {
  item: ClothingItem | null;
  onClose: () => void;
  onSave: (
    itemId: string,
    category: ClothingCategory,
    primaryColor: ClothingColor | null,
  ) => Promise<boolean>;
};

export function EditClothingItemModal({
  item,
  onClose,
  onSave,
}: EditClothingItemModalProps) {
  const [category, setCategory] = useState<ClothingCategory>('Playera');
  const [primaryColor, setPrimaryColor] = useState<ClothingColor | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setCategory(item.category);
      setPrimaryColor(item.primaryColor);
    }
  }, [item]);

  const save = async () => {
    if (!item) {
      return;
    }

    setIsSaving(true);
    const didSave = await onSave(item.id, category, primaryColor);
    setIsSaving(false);

    if (didSave) {
      onClose();
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={Boolean(item)}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title}>Editar prenda</Text>
            <Text style={styles.description}>
              Corrige la categoría o el color principal de la foto.
            </Text>

            <Text style={styles.label}>Categoría</Text>
            <CategorySelector
              categories={CLOTHING_CATEGORIES}
              onSelectCategory={setCategory}
              selectedCategory={category}
            />

            <Text style={styles.label}>Color principal</Text>
            <ColorSwatchSelector
              onSelectColor={setPrimaryColor}
              selectedColor={primaryColor}
            />

            <View style={styles.actions}>
              <AppButton
                disabled={isSaving}
                onPress={onClose}
                title="Cancelar"
                variant="secondary"
              />
              <AppButton
                disabled={isSaving}
                onPress={() => void save()}
                title={isSaving ? 'Guardando...' : 'Guardar cambios'}
                variant="success"
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'flex-end',
    marginTop: theme.spacing.xl,
  },
  backdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(20, 29, 25, 0.55)',
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    maxHeight: '90%',
    maxWidth: 620,
    width: '100%',
    ...theme.shadow,
  },
  content: {
    padding: theme.spacing.xl,
  },
  description: {
    color: theme.colors.textMuted,
    lineHeight: 21,
    marginBottom: theme.spacing.lg,
  },
  label: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
});
