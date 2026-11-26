import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ClothingCategory, ClothingColor } from '../types/clothing';
import { removeWardrobeImage } from '../utils/imageStorage';
import {
  deleteWardrobeItemRow,
  deleteWardrobePhoto,
  uploadWardrobePhoto,
  upsertWardrobeItem,
} from './wardrobeApi';

const SYNC_QUEUE_KEY_PREFIX = '@clotheme/cloud-sync-queue/';

export type PendingUpsertOperation = {
  category: ClothingCategory;
  clientReference: string;
  createdAt: string;
  itemId?: string;
  kind: 'upsert';
  localImageUri: string;
  operationId: string;
  ownerId: string;
  photoPath: string;
  primaryColor: ClothingColor | null;
  removeLocalAfterSync: boolean;
};

export type PendingDeleteOperation = {
  itemId: string;
  kind: 'delete';
  operationId: string;
  ownerId: string;
  photoPath: string;
};

export type PendingWardrobeOperation = PendingUpsertOperation | PendingDeleteOperation;

export type SyncQueueResult = {
  completedOperationIds: string[];
  errors: string[];
  pendingOperations: PendingWardrobeOperation[];
};

function getQueueKey(ownerId: string) {
  return `${SYNC_QUEUE_KEY_PREFIX}${ownerId}`;
}

function isPendingOperation(value: unknown): value is PendingWardrobeOperation {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const operation = value as Partial<PendingWardrobeOperation>;

  const hasBaseFields =
    typeof operation.operationId === 'string' &&
    typeof operation.ownerId === 'string' &&
    typeof operation.photoPath === 'string';

  if (!hasBaseFields) {
    return false;
  }

  if (operation.kind === 'delete') {
    return typeof operation.itemId === 'string';
  }

  if (operation.kind === 'upsert') {
    return (
      typeof operation.category === 'string' &&
      typeof operation.clientReference === 'string' &&
      typeof operation.createdAt === 'string' &&
      typeof operation.localImageUri === 'string' &&
      typeof operation.removeLocalAfterSync === 'boolean' &&
      (operation.primaryColor === null || typeof operation.primaryColor === 'string')
    );
  }

  return false;
}

export async function getPendingOperations(ownerId: string) {
  const storedQueue = await AsyncStorage.getItem(getQueueKey(ownerId));

  if (!storedQueue) {
    return [];
  }

  try {
    const parsedQueue: unknown = JSON.parse(storedQueue);

    if (!Array.isArray(parsedQueue)) {
      return [];
    }

    return parsedQueue.filter(
      (operation): operation is PendingWardrobeOperation =>
        isPendingOperation(operation) && operation.ownerId === ownerId,
    );
  } catch {
    return [];
  }
}

async function savePendingOperations(
  ownerId: string,
  operations: PendingWardrobeOperation[],
) {
  await AsyncStorage.setItem(getQueueKey(ownerId), JSON.stringify(operations));
}

export async function enqueueWardrobeOperation(operation: PendingWardrobeOperation) {
  const currentQueue = await getPendingOperations(operation.ownerId);
  const nextQueue = [
    ...currentQueue.filter((entry) => entry.operationId !== operation.operationId),
    operation,
  ];

  await savePendingOperations(operation.ownerId, nextQueue);
}

async function processOperation(operation: PendingWardrobeOperation) {
  if (operation.kind === 'delete') {
    await deleteWardrobeItemRow(operation.ownerId, operation.itemId);
    await deleteWardrobePhoto(operation.photoPath);
    return;
  }

  await uploadWardrobePhoto(operation.photoPath, operation.localImageUri);
  await upsertWardrobeItem({
    category: operation.category,
    clientReference: operation.clientReference,
    createdAt: operation.createdAt,
    itemId: operation.itemId,
    ownerId: operation.ownerId,
    photoPath: operation.photoPath,
    primaryColor: operation.primaryColor,
  });
}

export async function syncPendingWardrobeOperations(ownerId: string): Promise<SyncQueueResult> {
  const currentQueue = await getPendingOperations(ownerId);
  const pendingOperations: PendingWardrobeOperation[] = [];
  const completedOperationIds: string[] = [];
  const localImagesToRemove: string[] = [];
  const errors: string[] = [];

  for (const operation of currentQueue) {
    try {
      await processOperation(operation);
      completedOperationIds.push(operation.operationId);

      if (operation.kind === 'upsert' && operation.removeLocalAfterSync) {
        localImagesToRemove.push(operation.localImageUri);
      }
    } catch (error) {
      pendingOperations.push(operation);
      errors.push(error instanceof Error ? error.message : 'Falló una operación pendiente.');
    }
  }

  await savePendingOperations(ownerId, pendingOperations);

  for (const localImageUri of localImagesToRemove) {
    try {
      await removeWardrobeImage(localImageUri);
    } catch {
      // The cloud copy is already durable; local cache cleanup is best effort.
    }
  }

  return { completedOperationIds, errors, pendingOperations };
}

export async function getPendingClientReferences(ownerId: string) {
  const operations = await getPendingOperations(ownerId);

  return new Set(
    operations
      .filter((operation): operation is PendingUpsertOperation => operation.kind === 'upsert')
      .map((operation) => operation.clientReference),
  );
}
