import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import type {
  ClothingCategory,
  ClothingColor,
  ClothingItem,
  LocalWardrobeImage,
} from '../types/clothing';
import type { LegacyImportState } from '../services/legacyWardrobeImport';
import {
  inspectLegacyWardrobe,
  queueLegacyWardrobeImport,
} from '../services/legacyWardrobeImport';
import { listWardrobeItems, updateWardrobeItem } from '../services/wardrobeApi';
import {
  enqueueWardrobeOperation,
  syncPendingWardrobeOperations,
} from '../services/wardrobeSyncQueue';
import { confirmAction } from '../utils/confirmAction';
import { preparePickedImage } from '../utils/imageProcessing';
import { removeWardrobeImage } from '../utils/imageStorage';
import { createUuid } from '../utils/ids';

const EMPTY_LEGACY_STATE: LegacyImportState = {
  availableItems: [],
  missingPhotoItems: [],
};

type ImageSource = 'camera' | 'library';

export function useClothingForm(ownerId: string) {
  const [selectedImage, setSelectedImage] = useState<LocalWardrobeImage | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ClothingCategory | null>(null);
  const [selectedColor, setSelectedColor] = useState<ClothingColor | null>(null);
  const [clothingItems, setClothingItems] = useState<ClothingItem[]>([]);
  const [legacyImportState, setLegacyImportState] =
    useState<LegacyImportState>(EMPTY_LEGACY_STATE);
  const [pendingOperationCount, setPendingOperationCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [pendingSaveOperationId, setPendingSaveOperationId] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isLoadingWardrobe, setIsLoadingWardrobe] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const refreshWardrobe = useCallback(
    async (showRefreshIndicator = true) => {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      }

      let nextSyncMessage: string | null = null;

      try {
        let completedOperationIds: string[] = [];

        try {
          const syncResult = await syncPendingWardrobeOperations(ownerId);
          completedOperationIds = syncResult.completedOperationIds;
          setPendingOperationCount(syncResult.pendingOperations.length);

          if (syncResult.pendingOperations.length > 0) {
            nextSyncMessage =
              'Hay cambios pendientes. Revisa tu conexión y vuelve a actualizar.';
          }
        } catch {
          nextSyncMessage = 'No se pudieron procesar los cambios pendientes.';
        }

        const items = await listWardrobeItems();
        const cloudReferences = new Set(items.map((item) => item.clientReference));

        setClothingItems(items);

        try {
          const legacyState = await inspectLegacyWardrobe(ownerId, cloudReferences);
          setLegacyImportState(legacyState);
        } catch {
          setLegacyImportState(EMPTY_LEGACY_STATE);
        }

        if (
          pendingSaveOperationId &&
          completedOperationIds.includes(pendingSaveOperationId)
        ) {
          setPendingSaveOperationId(null);
          setSelectedImage(null);
          setSelectedCategory(null);
          setSelectedColor(null);
          setIsComposerOpen(false);
        }
      } catch {
        nextSyncMessage = 'No se pudo actualizar el armario. Revisa tu conexión e intenta de nuevo.';
      } finally {
        setSyncMessage(nextSyncMessage);
        setIsLoadingWardrobe(false);
        setIsRefreshing(false);
      }
    },
    [ownerId, pendingSaveOperationId],
  );

  useEffect(() => {
    void refreshWardrobe(false);
  }, [refreshWardrobe]);

  const handlePickedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    setIsPreparingImage(true);

    try {
      const preparedImage = await preparePickedImage(asset);

      if (selectedImage) {
        try {
          await removeWardrobeImage(selectedImage.localUri);
        } catch {
          // Replacing the draft should not fail because an older local cache could not be removed.
        }
      }

      setSelectedImage(preparedImage);
      setIsComposerOpen(true);
      setSyncMessage(null);
    } catch (error) {
      Alert.alert(
        'No se pudo usar la imagen',
        error instanceof Error ? error.message : 'Elige otra foto e intenta de nuevo.',
      );
    } finally {
      setIsPreparingImage(false);
    }
  };

  const chooseImage = async (source: ImageSource) => {
    if (pendingSaveOperationId) {
      Alert.alert(
        'Guardado pendiente',
        'Actualiza el armario para terminar el guardado antes de cambiar la foto.',
      );
      return;
    }

    if (source === 'camera' && Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permiso de cámara necesario',
          'Activa el permiso de cámara para tomar una foto de la prenda.',
        );
        return;
      }
    }

    if (source === 'library' && Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permiso de fotos necesario',
          'Activa el permiso de fotos para elegir una imagen de la prenda.',
        );
        return;
      }
    }

    try {
      const options: ImagePicker.ImagePickerOptions = {
        allowsEditing: Platform.OS !== 'web',
        aspect: [1, 1],
        cameraType: ImagePicker.CameraType.back,
        mediaTypes: ['images'],
        quality: 0.9,
      };
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets[0]) {
        await handlePickedAsset(result.assets[0]);
      }
    } catch {
      Alert.alert(
        source === 'camera' ? 'No se pudo abrir la cámara' : 'No se pudo abrir el selector',
        'Intenta de nuevo o usa la otra opción para agregar la foto.',
      );
    }
  };

  const cancelSelection = async () => {
    if (pendingSaveOperationId) {
      Alert.alert(
        'Guardado pendiente',
        'La operación ya está en cola. Usa Actualizar para reintentarla sin duplicar la prenda.',
      );
      return;
    }

    if (selectedImage) {
      await removeWardrobeImage(selectedImage.localUri);
    }

    setSelectedImage(null);
    setSelectedCategory(null);
    setSelectedColor(null);
    setIsComposerOpen(false);
  };

  const saveClothingItem = async () => {
    if (!selectedImage) {
      Alert.alert('Selecciona una imagen', 'Toma o elige una foto de la prenda primero.');
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Selecciona una categoría', 'Elige una categoría para guardar la prenda.');
      return;
    }

    setIsSaving(true);

    try {
      let operationId = pendingSaveOperationId;

      if (!operationId) {
        const itemId = createUuid();
        const clientReference = `app:${itemId}`;
        operationId = `upsert:${clientReference}`;

        await enqueueWardrobeOperation({
          category: selectedCategory,
          clientReference,
          createdAt: new Date().toISOString(),
          itemId,
          kind: 'upsert',
          localImageUri: selectedImage.localUri,
          operationId,
          ownerId,
          photoPath: `${ownerId}/items/${itemId}.jpg`,
          primaryColor: selectedColor,
          removeLocalAfterSync: true,
        });
        setPendingSaveOperationId(operationId);
      }

      const syncResult = await syncPendingWardrobeOperations(ownerId);
      const isStillPending = syncResult.pendingOperations.some(
        (operation) => operation.operationId === operationId,
      );

      if (isStillPending) {
        setPendingOperationCount(syncResult.pendingOperations.length);
        setSyncMessage(
          'No se completó el guardado. La prenda quedó en cola y Actualizar la reintentará.',
        );
        Alert.alert(
          'Guardado pendiente',
          'No se duplicará la prenda. Revisa tu conexión y toca Actualizar para reintentar.',
        );
      } else {
        setPendingSaveOperationId(null);
        setSelectedImage(null);
        setSelectedCategory(null);
        setSelectedColor(null);
        setIsComposerOpen(false);
      }

      await refreshWardrobe(false);
    } catch {
      setSyncMessage('No se pudo poner el guardado en cola. Intenta nuevamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const editClothingItem = async (
    itemId: string,
    category: ClothingCategory,
    primaryColor: ClothingColor | null,
  ) => {
    try {
      await updateWardrobeItem(ownerId, itemId, category, primaryColor);
      await refreshWardrobe(false);
      return true;
    } catch {
      Alert.alert('No se pudo actualizar la prenda', 'Revisa tu conexión e intenta nuevamente.');
      return false;
    }
  };

  const removeClothingItem = async (item: ClothingItem) => {
    const didConfirm = await confirmAction(
      'Eliminar prenda',
      'Se quitarán la prenda y su foto del armario sincronizado.',
    );

    if (!didConfirm) {
      return;
    }

    try {
      const operationId = `delete:${item.id}`;
      await enqueueWardrobeOperation({
        itemId: item.id,
        kind: 'delete',
        operationId,
        ownerId,
        photoPath: item.photoPath,
      });
      const syncResult = await syncPendingWardrobeOperations(ownerId);
      const isStillPending = syncResult.pendingOperations.some(
        (operation) => operation.operationId === operationId,
      );

      if (isStillPending) {
        setSyncMessage(
          'El borrado quedó pendiente. Actualizar lo reintentará de forma segura.',
        );
      }

      await refreshWardrobe(false);
    } catch {
      Alert.alert(
        'No se pudo eliminar',
        'La prenda permanece en el armario. Revisa tu conexión e intenta nuevamente.',
      );
    }
  };

  const importLegacyWardrobe = async () => {
    if (legacyImportState.availableItems.length === 0) {
      return;
    }

    const missingCount = legacyImportState.missingPhotoItems.length;
    const didConfirm = await confirmAction(
      'Importar armario anterior',
      `Se subirán ${legacyImportState.availableItems.length} prendas a esta cuenta. Las copias locales se conservarán.${
        missingCount > 0 ? ` ${missingCount} fotos no disponibles se omitirán.` : ''
      }`,
    );

    if (!didConfirm) {
      return;
    }

    setIsImporting(true);

    try {
      const queueResult = await queueLegacyWardrobeImport(
        ownerId,
        legacyImportState.availableItems,
      );
      const syncResult = await syncPendingWardrobeOperations(ownerId);

      if (queueResult.failedItems.length > 0) {
        const failedLabels = queueResult.failedItems
          .map((item) => `${item.category} (${item.id})`)
          .join(', ');
        Alert.alert('Algunas fotos no se pudieron preparar', failedLabels);
      }

      if (syncResult.pendingOperations.length > 0) {
        setSyncMessage(
          'Parte de la importación quedó pendiente. Actualizar la reintentará sin duplicados.',
        );
      }

      await refreshWardrobe(false);
    } catch {
      Alert.alert(
        'No se pudo importar',
        'Las copias locales siguen intactas. Revisa tu conexión e intenta nuevamente.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  return {
    cancelSelection,
    chooseImage,
    clothingItems,
    editClothingItem,
    hasPendingSave: Boolean(pendingSaveOperationId),
    importLegacyWardrobe,
    isComposerOpen,
    isImporting,
    isLoadingWardrobe,
    isPreparingImage,
    isRefreshing,
    isSaving,
    legacyImportState,
    openComposer: () => setIsComposerOpen(true),
    pendingOperationCount,
    refreshWardrobe: () => refreshWardrobe(true),
    removeClothingItem,
    saveClothingItem,
    selectedCategory,
    selectedColor,
    selectedImage,
    setSelectedCategory,
    setSelectedColor,
    syncMessage,
  };
}
