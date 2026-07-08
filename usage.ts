import { supabase } from './supabase';
import { PLAN_FEATURES, Plan } from './types';

const PLAN_LIMITS = {
  free: { docs: 3, ai: 20, summaries: 3, quizzes: 3 },
  student: { docs: Infinity, ai: Infinity, summaries: Infinity, quizzes: Infinity },
  premium: { docs: Infinity, ai: Infinity, summaries: Infinity, quizzes: Infinity },
};

export async function getCurrentUsage() {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const month = new Date();
  const period = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`;
  const { data } = await supabase
    .from('usage')
    .select('*')
    .eq('user_id', userData.user.id)
    .eq('period_month', period)
    .maybeSingle();
  return data;
}

export async function incrementUsage(field: 'documents_uploaded' | 'ai_messages' | 'summaries' | 'quizzes') {
  await supabase.rpc('increment_usage', { p_field: field });
}

export function canUploadDocument(plan: Plan, current = 0) {
  return current < PLAN_LIMITS[plan].docs;
}
export function canSendMessage(plan: Plan, current = 0) {
  return current < PLAN_LIMITS[plan].ai;
}
export function getPlanLimits(plan: Plan) {
  return PLAN_LIMITS[plan];
}
