import { supabase } from './supabase';
import { decode } from 'base64-arraybuffer';

export async function getDiarySessions() {
  const { data, error } = await supabase
    .from('diary_sessions')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getDiarySession(sessionId) {
  const { data, error } = await supabase
    .from('diary_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();
  if (error) throw error;
  return data;
}

export async function createDiarySession(startDate) {
  const { data, error } = await supabase
    .from('diary_sessions')
    .insert({ start_date: startDate })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getDiaryDays(sessionId) {
  const { data, error } = await supabase
    .from('diary_days')
    .select('*')
    .eq('session_id', sessionId)
    .order('day_number', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getDiaryDay(dayId) {
  const { data, error } = await supabase
    .from('diary_days')
    .select('*')
    .eq('id', dayId)
    .single();

  if (error) throw error;
  return data;
}

export async function getFoodEntries(diaryDayId) {
  const { data, error } = await supabase
    .from('food_entries')
    .select('*')
    .eq('diary_day_id', diaryDayId)
    .order('meal_time', { ascending: true, nullsFirst: true });
  if (error) throw error;
  return data;
}

export async function createFoodEntry(entry) {
  const { data, error } = await supabase
    .from('food_entries')
    .insert(entry)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateFoodEntry(entryId, updates) {
  const { data, error } = await supabase
    .from('food_entries')
    .update(updates)
    .eq('id', entryId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteFoodEntry(entryId) {
  const { error } = await supabase.from('food_entries').delete().eq('id', entryId);
  if (error) throw error;
}

export async function submitDiarySession(sessionId) {
  const { data, error } = await supabase
    .from('diary_sessions')
    .update({ status: 'submitted' })
    .eq('id', sessionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}


export async function uploadMealPhoto(diaryDayId, imageAsset) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;

  if (!user) {
    throw new Error('You must be logged in to upload a meal photo.');
  }

  if (!imageAsset?.base64) {
    throw new Error('Image data is missing. Please select the photo again.');
  }

  const mimeType = imageAsset.mimeType || 'image/jpeg';

  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };

  const extension = extensions[mimeType];

  if (!extension) {
    throw new Error('Only JPEG, PNG and WebP images are supported.');
  }

  const filePath = `${user.id}/${diaryDayId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.${extension}`;

  const imageData = decode(imageAsset.base64);

  const { data, error } = await supabase.storage
    .from('meal-photos')
    .upload(filePath, imageData, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) throw error;

  return data.path;
}

export async function getMealPhotoUrl(photoPath) {
  if (!photoPath) return null;

  const { data, error } = await supabase.storage
    .from('meal-photos')
    .createSignedUrl(photoPath, 3600);

  if (error) throw error;

  return data.signedUrl;
}

export async function deleteMealPhoto(photoPath) {
  if (!photoPath) return;

  const { error } = await supabase.storage
    .from('meal-photos')
    .remove([photoPath]);

  if (error) throw error;
}

