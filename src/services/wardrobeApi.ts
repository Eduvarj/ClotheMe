import type { ClothingCategory, ClothingColor, ClothingItem } from '../types/clothing';
import { requireSupabase } from '../lib/supabase';
import { imageUriToArrayBuffer } from '../utils/imageProcessing';

export const WARDROBE_BUCKET = 'wardrobe-photos';
const SIGNED_URL_LIFETIME_SECONDS = 60 * 60;

type ClothingItemRow = {
  id: string;
  owner_id: string;
  client_reference: string;
  category: ClothingCategory;
  primary_color: ClothingColor | null;
  photo_path: string;
  created_at: string;
  updated_at: string;
};

export type UpsertWardrobeItemInput = {
  category: ClothingCategory;
  clientReference: string;
  createdAt: string;
  itemId?: string;
  ownerId: string;
  photoPath: string;
  primaryColor: ClothingColor | null;
};

function mapRow(row: ClothingItemRow, imageUri: string | null): ClothingItem {
  return {
    category: row.category,
    clientReference: row.client_reference,
    createdAt: row.created_at,
    id: row.id,
    imageUri,
    ownerId: row.owner_id,
    photoPath: row.photo_path,
    primaryColor: row.primary_color,
    updatedAt: row.updated_at,
  };
}

export async function listWardrobeItems() {
  const client = requireSupabase();
  const { data, error } = await client
    .from('clothing_items')
    .select(
      'id, owner_id, client_reference, category, primary_color, photo_path, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as ClothingItemRow[];
  const signedUrls = await Promise.all(
    rows.map(async (row) => {
      const { data: signedData, error: signedError } = await client.storage
        .from(WARDROBE_BUCKET)
        .createSignedUrl(row.photo_path, SIGNED_URL_LIFETIME_SECONDS);

      return signedError ? null : signedData.signedUrl;
    }),
  );

  return rows.map((row, index) => mapRow(row, signedUrls[index] ?? null));
}

export async function uploadWardrobePhoto(photoPath: string, localImageUri: string) {
  const arrayBuffer = await imageUriToArrayBuffer(localImageUri);
  const { error } = await requireSupabase().storage
    .from(WARDROBE_BUCKET)
    .upload(photoPath, arrayBuffer, {
      cacheControl: '3600',
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw error;
  }
}

export async function upsertWardrobeItem(input: UpsertWardrobeItemInput) {
  const payload = {
    ...(input.itemId ? { id: input.itemId } : {}),
    category: input.category,
    client_reference: input.clientReference,
    created_at: input.createdAt,
    owner_id: input.ownerId,
    photo_path: input.photoPath,
    primary_color: input.primaryColor,
  };
  const { error } = await requireSupabase()
    .from('clothing_items')
    .upsert(payload, { onConflict: 'owner_id,client_reference' });

  if (error) {
    throw error;
  }
}

export async function updateWardrobeItem(
  ownerId: string,
  itemId: string,
  category: ClothingCategory,
  primaryColor: ClothingColor | null,
) {
  const { data, error } = await requireSupabase()
    .from('clothing_items')
    .update({ category, primary_color: primaryColor })
    .eq('id', itemId)
    .eq('owner_id', ownerId)
    .select('id')
    .single();

  if (error || !data) {
    throw error ?? new Error('No se encontró la prenda para actualizarla.');
  }
}

export async function deleteWardrobeItemRow(ownerId: string, itemId: string) {
  const { error } = await requireSupabase()
    .from('clothing_items')
    .delete()
    .eq('id', itemId)
    .eq('owner_id', ownerId);

  if (error) {
    throw error;
  }
}

export async function deleteWardrobePhoto(photoPath: string) {
  const { error } = await requireSupabase().storage.from(WARDROBE_BUCKET).remove([photoPath]);

  if (error) {
    throw error;
  }
}
