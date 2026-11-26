import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CLOTHING_COLORS } from '../constants/clothingCategories';
import { theme } from '../styles/theme';
import type { ClothingColor } from '../types/clothing';

type ColorSwatchSelectorProps = {
  onSelectColor: (color: ClothingColor | null) => void;
  selectedColor: ClothingColor | null;
};

export function ColorSwatchSelector({
  onSelectColor,
  selectedColor,
}: ColorSwatchSelectorProps) {
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: selectedColor === null }}
        onPress={() => onSelectColor(null)}
        style={[styles.option, selectedColor === null && styles.optionActive]}
      >
        <View style={styles.emptySwatch} />
        <Text style={[styles.label, selectedColor === null && styles.labelActive]}>
          Sin especificar
        </Text>
      </Pressable>

      {CLOTHING_COLORS.map((color) => {
        const isSelected = selectedColor === color.label;

        return (
          <Pressable
            accessibilityLabel={`Color ${color.label}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={color.label}
            onPress={() => onSelectColor(color.label)}
            style={[styles.option, isSelected && styles.optionActive]}
          >
            <View style={[styles.swatch, { backgroundColor: color.value }]} />
            <Text style={[styles.label, isSelected && styles.labelActive]}>{color.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  emptySwatch: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.secondary,
    borderRadius: 9,
    borderStyle: 'dashed',
    borderWidth: 1,
    height: 18,
    width: 18,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  labelActive: {
    color: theme.colors.primary,
  },
  option: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: theme.spacing.xs,
    minHeight: 40,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  optionActive: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
  },
  swatch: {
    borderColor: '#aab2bd',
    borderRadius: 9,
    borderWidth: 1,
    height: 18,
    width: 18,
  },
});
