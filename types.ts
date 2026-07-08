export type Plan = 'free' | 'student' | 'premium';
export type Role = 'student' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: Role;
  plan: Plan;
  university: string | null;
  major: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  user_id: string;
  title: string;
  code: string | null;
  semester: string | null;
  color: string;
  description: string | null;
  created_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  course_id: string | null;
  name: string;
  file_type: string;
  file_size: number | null;
  storage_path: string;
  status: 'uploading' | 'ready' | 'processed' | 'error';
  page_count: number | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  document_id: string | null;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Summary {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  type: 'quick' | 'detailed';
  content: string;
  key_points: string[] | null;
  created_at: string;
}

export interface FlashcardDeck {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  created_at: string;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  reviewed: boolean;
  known: boolean;
  created_at: string;
}

export interface QuizQuestion {
  type: 'mcq' | 'truefalse' | 'essay';
  question: string;
  options?: string[];
  answer: string;
  explanation?: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  questions: QuizQuestion[];
  score: number | null;
  completed: boolean;
  created_at: string;
}

export interface StudyPlan {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  exam_date: string | null;
  weekly_goal_hours: number;
  notes: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  study_plan_id: string | null;
  course_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: Plan;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
}

export interface Usage {
  id: string;
  user_id: string;
  period_month: string;
  documents_uploaded: number;
  ai_messages: number;
  summaries: number;
  quizzes: number;
}

export interface Contract {
  id: string;
  user_id: string;
  client_name: string;
  service_type: string;
  duration: string;
  content: string;
  status: 'draft' | 'finalized' | 'archived';
  created_at: string;
  updated_at: string;
}

export const PLAN_FEATURES: Record<
  Plan,
  {
    name: string;
    price: number;
    docsLimit: number;
    aiMessagesLimit: number;
    features: string[];
  }
> = {
  free: {
    name: 'Free',
    price: 0,
    docsLimit: 3,
    aiMessagesLimit: 20,
    features: [
      '3 documents per month',
      'Limited AI chat (20 messages)',
      'Basic summaries',
      'Community support',
    ],
  },
  student: {
    name: 'Student',
    price: 19,
    docsLimit: Infinity,
    aiMessagesLimit: Infinity,
    features: [
      'Unlimited document uploads',
      'Unlimited AI tutor chat',
      'Unlimited smart summaries',
      'Unlimited quizzes & flashcards',
      'Priority support',
    ],
  },
  premium: {
    name: 'Premium',
    price: 39,
    docsLimit: Infinity,
    aiMessagesLimit: Infinity,
    features: [
      'Everything in Student plan',
      'AI research assistant',
      'Career coach',
      'Advanced analytics dashboard',
      'Early access to new features',
    ],
  },
};
