import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { CLOTHING_COLORS } from '../constants/clothingCategories';
import { theme } from '../styles/theme';
import type { ClothingItem } from '../types/clothing';

type ClothingItemCardProps = {
  item: ClothingItem;
  onDelete: (item: ClothingItem) => void;
  onEdit: (item: ClothingItem) => void;
  width: number;
};

function formatSavedDate(value: string) {
  try {
    return new Date(value).toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Fecha no disponible';
  }
}

export function ClothingItemCard({
  item,
  onDelete,
  onEdit,
  width,
}: ClothingItemCardProps) {
  const [hasImageError, setHasImageError] = useState(!item.imageUri);
  const color = CLOTHING_COLORS.find((option) => option.label === item.primaryColor);

  useEffect(() => {
    setHasImageError(!item.imageUri);
  }, [item.imageUri]);

  return (
    <View style={[styles.card, { width }]}>
      {hasImageError || !item.imageUri ? (
        <View style={styles.imageFallback}>
          <Text style={styles.imageFallbackText}>Foto no disponible</Text>
          <Text style={styles.imageFallbackHint}>Actualiza para generar un enlace nuevo</Text>
        </View>
      ) : (
        <Image
          onError={() => setHasImageError(true)}
          resizeMode="cover"
          source={{ uri: item.imageUri }}
          style={styles.image}
        />
      )}

      <View style={styles.content}>
        <Text style={styles.category}>{item.category}</Text>
        <View style={styles.metadataRow}>
          {color ? <View style={[styles.colorDot, { backgroundColor: color.value }]} /> : null}
          <Text style={styles.colorLabel}>{item.primaryColor ?? 'Sin color'}</Text>
        </View>
        <Text style={styles.date}>{formatSavedDate(item.createdAt)}</Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onEdit(item)}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
        >
          <Text style={styles.editText}>Editar</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onDelete(item)}
          style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
        >
          <Text style={styles.deleteText}>Eliminar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...theme.shadow,
  },
  category: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  colorDot: {
    borderColor: '#9aa2ad',
    borderRadius: 7,
    borderWidth: 1,
    height: 14,
    width: 14,
  },
  colorLabel: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  content: {
    flex: 1,
    padding: theme.spacing.md,
  },
  date: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: theme.spacing.sm,
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.borderRadius.pill,
    flex: 1,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  deleteText: {
    color: theme.colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.borderRadius.pill,
    flex: 1,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  editText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  image: {
    aspectRatio: 1,
    backgroundColor: theme.colors.surfaceMuted,
    width: '100%',
  },
  imageFallback: {
    alignItems: 'center',
    aspectRatio: 1,
    backgroundColor: theme.colors.surfaceMuted,
    justifyContent: 'center',
    padding: theme.spacing.md,
    width: '100%',
  },
  imageFallbackHint: {
    color: theme.colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  imageFallbackText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  metadataRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  pressed: {
    opacity: 0.75,
  },
});
