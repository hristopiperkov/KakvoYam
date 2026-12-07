import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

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
  const { error } = await supabase
    .from('food_entries')
    .delete()
    .eq('id', entryId);

  if (error) throw error;
}

export async function submitDiarySession(sessionId) {
  if (!sessionId) {
    throw new Error('Diary session ID is missing.');
  }

  const days = await getDiaryDays(sessionId);
  const expectedDayNumbers = [1, 2, 3];
  const actualDayNumbers = new Set((days || []).map((day) => Number(day.day_number)));

  if (
    days?.length !== 3 ||
    expectedDayNumbers.some((dayNumber) => !actualDayNumbers.has(dayNumber))
  ) {
    throw new Error('This diary does not contain all three days. Please refresh and try again.');
  }

  const dayEntryCounts = await Promise.all(
    days.map(async (day) => ({
      dayNumber: Number(day.day_number),
      count: (await getFoodEntries(day.id)).length,
    }))
  );

  const incompleteDays = dayEntryCounts
    .filter((day) => day.count === 0)
    .map((day) => day.dayNumber)
    .sort((a, b) => a - b);

  if (incompleteDays.length > 0) {
    throw new Error(
      `Add at least one food entry to Day${incompleteDays.length > 1 ? 's' : ''} ${incompleteDays.join(', ')} before submitting.`
    );
  }

  const { data, error } = await supabase
    .from('diary_sessions')
    .update({ status: 'submitted' })
    .eq('id', sessionId)
    .eq('status', 'draft')
    .select()
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error('This diary is no longer a draft. Refresh your diary list and try again.');
  }

  return data;
}

export async function markDiarySessionReviewed(sessionId) {
  if (!sessionId) {
    throw new Error('Diary session ID is missing.');
  }

  const { data, error } = await supabase
    .from('diary_sessions')
    .update({ status: 'reviewed' })
    .eq('id', sessionId)
    .eq('status', 'submitted')
    .select()
    .maybeSingle();

  if (error) throw error;

  if (data) return data;

  const currentSession = await getDiarySession(sessionId);
  if (currentSession.status === 'reviewed') return currentSession;

  throw new Error('Only submitted diaries can be marked as reviewed.');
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

  const filePath = `${user.id}/${diaryDayId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.jpg`;

  const imageData = decode(imageAsset.base64);

  const { data, error } = await supabase.storage
    .from('meal-photos')
    .upload(filePath, imageData, {
      contentType: 'image/jpeg',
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