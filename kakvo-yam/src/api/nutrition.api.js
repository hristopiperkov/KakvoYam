import { supabase } from './supabase';

export async function getNutritionReview(sessionId) {
  const { data, error } = await supabase
    .from('nutrition_reviews')
    .select('*')
    .eq('session_id', sessionId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function saveNutritionReview(review) {
  const { session_id, summary, recommendations, is_published } = review || {};

  if (!session_id) {
    throw new Error('Diary session ID is required for a nutrition review.');
  }

  const existingReview = await getNutritionReview(session_id);

  const updates = {
    summary: summary || null,
    recommendations: recommendations || '',
    is_published: Boolean(is_published),
  };

  const query = existingReview
    ? supabase
      .from('nutrition_reviews')
      .update(updates)
      .eq('session_id', session_id)
    : supabase
      .from('nutrition_reviews')
      .insert({ session_id, ...updates });

  const { data, error } = await query.select().single();

  if (error) throw error;

  return data;
}

export async function getPublishedNutritionReview(sessionId) {
  if (!sessionId) {
    throw new Error('Diary session ID is required.');
  }

  const { data, error } = await supabase
    .from('nutrition_reviews')
    .select('summary, recommendations, is_published')
    .eq('session_id', sessionId)
    .eq('is_published', true)
    .maybeSingle();

  if (error) throw error;

  return data;
}