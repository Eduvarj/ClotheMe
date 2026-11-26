import type { LegacyClothingItem } from '../types/clothing';
import { isWardrobeImageAvailable, removeWardrobeImage } from '../utils/imageStorage';
import { prepareLegacyImage } from '../utils/imageProcessing';
import { stablePathToken } from '../utils/ids';
import { loadLegacyWardrobeItems } from '../utils/wardrobeStorage';
import {
  enqueueWardrobeOperation,
  getPendingClientReferences,
} from './wardrobeSyncQueue';

export type LegacyImportState = {
  availableItems: LegacyClothingItem[];
  missingPhotoItems: LegacyClothingItem[];
};

export type LegacyQueueResult = {
  failedItems: LegacyClothingItem[];
  queuedCount: number;
};

export function getLegacyClientReference(itemId: string) {
  return `legacy:${itemId}`;
}

export async function inspectLegacyWardrobe(
  ownerId: string,
  cloudClientReferences: Set<string>,
): Promise<LegacyImportState> {
  const [localItems, pendingClientReferences] = await Promise.all([
    loadLegacyWardrobeItems(),
    getPendingClientReferences(ownerId),
  ]);
  const notImportedItems = localItems.filter((item) => {
    const clientReference = getLegacyClientReference(item.id);

    return (
      !cloudClientReferences.has(clientReference) &&
      !pendingClientReferences.has(clientReference)
    );
  });
  const availability = await Promise.all(
    notImportedItems.map((item) => isWardrobeImageAvailable(item.imageUri)),
  );

  return notImportedItems.reduce<LegacyImportState>(
    (state, item, index) => {
      if (availability[index]) {
        state.availableItems.push(item);
      } else {
        state.missingPhotoItems.push(item);
      }

      return state;
    },
    { availableItems: [], missingPhotoItems: [] },
  );
}

export async function queueLegacyWardrobeImport(
  ownerId: string,
  items: LegacyClothingItem[],
): Promise<LegacyQueueResult> {
  const failedItems: LegacyClothingItem[] = [];
  let queuedCount = 0;

  for (const item of items) {
    let preparedImageUri: string | null = null;

    try {
      const preparedImage = await prepareLegacyImage(item.imageUri);
      preparedImageUri = preparedImage.localUri;
      const token = stablePathToken(item.id);
      const clientReference = getLegacyClientReference(item.id);

      await enqueueWardrobeOperation({
        category: item.category,
        clientReference,
        createdAt: item.createdAt,
        kind: 'upsert',
        localImageUri: preparedImage.localUri,
        operationId: `upsert:${clientReference}`,
        ownerId,
        photoPath: `${ownerId}/legacy/${token}.jpg`,
        primaryColor: null,
        removeLocalAfterSync: true,
      });

      queuedCount += 1;
    } catch {
      failedItems.push(item);

      if (preparedImageUri) {
        await removeWardrobeImage(preparedImageUri);
      }
    }
  }

  return { failedItems, queuedCount };
}
