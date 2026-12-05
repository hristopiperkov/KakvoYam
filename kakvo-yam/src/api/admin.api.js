import { supabase } from './supabase';

async function getCount(query) {
  const { count, error } = await query;

  if (error) {
    throw error;
  }

  return count ?? 0;
}

export async function getAdminDashboardStats() {
  const [
    totalClients,
    totalDiaries,
    pendingReviews,
    reviewedDiaries,
  ] = await Promise.all([
    getCount(
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'client')
    ),

    getCount(
      supabase
        .from('diary_sessions')
        .select('id', { count: 'exact', head: true })
    ),

    getCount(
      supabase
        .from('diary_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'submitted')
    ),

    getCount(
      supabase
        .from('diary_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'reviewed')
    ),
  ]);

  return {
    totalClients,
    totalDiaries,
    pendingReviews,
    reviewedDiaries,
  };
}