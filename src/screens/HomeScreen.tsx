import { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { AppButton } from '../components/AppButton';
import { CategorySelector } from '../components/CategorySelector';
import { CategoryFilter } from '../components/CategoryFilter';
import { ClothingImagePreview } from '../components/ClothingImagePreview';
import { ClothingItemCard } from '../components/ClothingItemCard';
import { ColorSwatchSelector } from '../components/ColorSwatchSelector';
import { EditClothingItemModal } from '../components/EditClothingItemModal';
import { EmptyWardrobe } from '../components/EmptyWardrobe';
import { LegacyImportBanner } from '../components/LegacyImportBanner';
import { CLOTHING_CATEGORIES, CLOTHING_CATEGORY_FILTERS } from '../constants/clothingCategories';
import { useClothingForm } from '../hooks/useClothingForm';
import { theme } from '../styles/theme';
import type { ClothingCategoryFilter, ClothingItem } from '../types/clothing';

type HomeScreenProps = {
  email: string;
  onSignOut: () => void;
  ownerId: string;
};

const GRID_GAP = 14;

export function HomeScreen({ email, onSignOut, ownerId }: HomeScreenProps) {
  const {
    cancelSelection,
    chooseImage,
    clothingItems,
    editClothingItem,
    hasPendingSave,
    importLegacyWardrobe,
    isComposerOpen,
    isImporting,
    isLoadingWardrobe,
    isPreparingImage,
    isRefreshing,
    isSaving,
    legacyImportState,
    openComposer,
    pendingOperationCount,
    refreshWardrobe,
    removeClothingItem,
    saveClothingItem,
    selectedCategory,
    selectedColor,
    selectedImage,
    setSelectedCategory,
    setSelectedColor,
    syncMessage,
  } = useClothingForm(ownerId);
  const { width: windowWidth } = useWindowDimensions();
  const [selectedFilter, setSelectedFilter] = useState<ClothingCategoryFilter>('Todas');
  const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);

  const pagePadding = windowWidth < 600 ? theme.spacing.md : theme.spacing.xl;
  const contentWidth = Math.max(280, Math.min(1180, windowWidth - pagePadding * 2));
  const columnCount =
    contentWidth >= 1040 ? 4 : contentWidth >= 720 ? 3 : contentWidth >= 340 ? 2 : 1;
  const cardWidth = (contentWidth - GRID_GAP * (columnCount - 1)) / columnCount;
  const filteredItems =
    selectedFilter === 'Todas'
      ? clothingItems
      : clothingItems.filter((item) => item.category === selectedFilter);
  const counterText =
    selectedFilter === 'Todas'
      ? `${clothingItems.length} ${clothingItems.length === 1 ? 'prenda' : 'prendas'}`
      : `${filteredItems.length} de ${clothingItems.length} prendas`;
  const draftIsLocked = isSaving || hasPendingSave;

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: pagePadding }]}
        refreshControl={
          <RefreshControl
            onRefresh={() => void refreshWardrobe()}
            refreshing={isRefreshing}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View style={[styles.content, { maxWidth: contentWidth }]}>
          <View style={styles.header}>
            <View style={styles.headingCopy}>
              <Text style={styles.eyebrow}>ClotheMe · armario privado</Text>
              <Text style={styles.title}>Mi Armario</Text>
              <Text style={styles.description}>
                Tus prendas y fotos sincronizadas en celular, tablet y laptop.
              </Text>
              <Text style={styles.account} numberOfLines={1}>
                Sesión: {email}
              </Text>
            </View>

            <View style={styles.headerActions}>
              <AppButton onPress={openComposer} title="Agregar prenda" />
              <AppButton
                disabled={isRefreshing}
                onPress={() => void refreshWardrobe()}
                title={isRefreshing ? 'Actualizando...' : 'Actualizar'}
                variant="secondary"
              />
              <AppButton onPress={onSignOut} title="Cerrar sesión" variant="secondary" />
            </View>
          </View>

          {syncMessage ? (
            <View style={styles.syncNotice}>
              <Text style={styles.syncNoticeTitle}>
                {pendingOperationCount > 0
                  ? `${pendingOperationCount} cambio(s) pendiente(s)`
                  : 'Sin conexión con el armario'}
              </Text>
              <Text style={styles.syncNoticeText}>{syncMessage}</Text>
            </View>
          ) : null}

          <LegacyImportBanner
            importState={legacyImportState}
            isImporting={isImporting}
            onImport={() => void importLegacyWardrobe()}
          />

          {isComposerOpen ? (
            <View style={styles.formSection}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionHeadingCopy}>
                  <Text style={styles.sectionTitle}>Agregar prenda</Text>
                  <Text style={styles.sectionHint}>
                    Las imágenes se convierten a JPEG y deben quedar por debajo de 8 MB.
                  </Text>
                </View>
                <AppButton
                  disabled={draftIsLocked}
                  onPress={() => void cancelSelection()}
                  title="Cerrar"
                  variant="secondary"
                />
              </View>

              {selectedImage ? (
                <ClothingImagePreview imageUri={selectedImage.localUri} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderTitle}>Agrega una foto clara</Text>
                  <Text style={styles.photoPlaceholderText}>
                    Puedes usar la cámara o elegir un archivo del dispositivo.
                  </Text>
                </View>
              )}

              <View style={styles.photoActions}>
                <AppButton
                  disabled={isPreparingImage || draftIsLocked}
                  onPress={() => void chooseImage('camera')}
                  title={isPreparingImage ? 'Preparando...' : 'Tomar foto'}
                  variant="secondary"
                />
                <AppButton
                  disabled={isPreparingImage || draftIsLocked}
                  onPress={() => void chooseImage('library')}
                  title="Elegir foto"
                  variant="secondary"
                />
              </View>

              <Text style={styles.fieldLabel}>Categoría</Text>
              <CategorySelector
                categories={CLOTHING_CATEGORIES}
                onSelectCategory={setSelectedCategory}
                selectedCategory={selectedCategory}
              />

              <Text style={styles.fieldLabel}>Color principal (opcional)</Text>
              <Text style={styles.fieldHint}>
                Elige o corrige el color manualmente; el nombre siempre queda visible.
              </Text>
              <ColorSwatchSelector
                onSelectColor={setSelectedColor}
                selectedColor={selectedColor}
              />

              <View style={styles.saveAction}>
                <AppButton
                  disabled={isSaving || !selectedImage}
                  onPress={() => void saveClothingItem()}
                  title={
                    isSaving
                      ? 'Guardando...'
                      : hasPendingSave
                        ? 'Reintentar guardado'
                        : 'Guardar prenda'
                  }
                  variant="success"
                />
              </View>
            </View>
          ) : null}

          <View style={styles.wardrobeSection}>
            <View style={styles.wardrobeHeadingRow}>
              <View>
                <Text style={styles.sectionTitle}>Prendas</Text>
                <Text style={styles.sectionHint}>{counterText}</Text>
              </View>
              {isLoadingWardrobe ? <ActivityIndicator color={theme.colors.primary} /> : null}
            </View>

            <CategoryFilter
              filters={CLOTHING_CATEGORY_FILTERS}
              onSelectFilter={setSelectedFilter}
              selectedFilter={selectedFilter}
            />

            {isLoadingWardrobe ? (
              <Text style={styles.loadingText}>Abriendo tu armario privado...</Text>
            ) : clothingItems.length === 0 ? (
              <EmptyWardrobe description="Toca Agregar prenda para guardar tu primera foto." />
            ) : filteredItems.length === 0 ? (
              <EmptyWardrobe
                description="Cambia el filtro o agrega una prenda con esta categoría."
                title="No hay prendas en esta categoría"
              />
            ) : (
              <View style={styles.grid}>
                {filteredItems.map((item) => (
                  <ClothingItemCard
                    item={item}
                    key={item.id}
                    onDelete={(selectedItem) => void removeClothingItem(selectedItem)}
                    onEdit={setEditingItem}
                    width={cardWidth}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <EditClothingItemModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={editClothingItem}
      />
    </>
  );
}

const styles = StyleSheet.create({
  account: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: theme.spacing.sm,
  },
  container: {
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    flexGrow: 1,
    paddingBottom: 56,
    paddingTop: theme.spacing.xl,
  },
  content: {
    width: '100%',
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  fieldHint: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: theme.spacing.md,
  },
  fieldLabel: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  formSection: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    marginBottom: theme.spacing.xxl,
    padding: theme.spacing.lg,
    ...theme.shadow,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xl,
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xl,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  headingCopy: {
    flex: 1,
    maxWidth: 640,
    minWidth: 260,
  },
  loadingText: {
    color: theme.colors.textMuted,
    padding: theme.spacing.xl,
    textAlign: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'center',
  },
  photoPlaceholder: {
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderColor: '#b8d0c2',
    borderRadius: theme.borderRadius.lg,
    borderStyle: 'dashed',
    borderWidth: 1,
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.xxl,
  },
  photoPlaceholderText: {
    color: theme.colors.textMuted,
    lineHeight: 20,
    textAlign: 'center',
  },
  photoPlaceholderTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
  saveAction: {
    alignItems: 'flex-start',
    marginTop: theme.spacing.xl,
  },
  sectionHeaderRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  sectionHeadingCopy: {
    flex: 1,
    minWidth: 220,
  },
  sectionHint: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: theme.spacing.xs,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  syncNotice: {
    backgroundColor: theme.colors.warningSoft,
    borderColor: '#efd69c',
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.md,
  },
  syncNoticeText: {
    color: theme.colors.warning,
    lineHeight: 20,
  },
  syncNoticeTitle: {
    color: theme.colors.warning,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
  title: {
    color: theme.colors.text,
    fontSize: 36,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  wardrobeHeadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  wardrobeSection: {
    width: '100%',
  },
});
