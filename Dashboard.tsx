import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { Course, Document, StudyPlan, Task } from '../../lib/types';
import { Badge, EmptyState } from '../../components/ui';
import {
  FileText,
  BookOpen,
  Brain,
  ClipboardCheck,
  Calendar,
  TrendingUp,
  Clock,
  ArrowRight,
} from 'lucide-react';

export default function Dashboard() {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [exams, setExams] = useState<StudyPlan[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [c, d, e, t] = await Promise.all([
        supabase.from('courses').select('*').order('created_at', { ascending: false }).limit(5),
        supabase.from('documents').select('*').order('created_at', { ascending: false }).limit(5),
        supabase
          .from('study_plans')
          .select('*')
          .not('exam_date', 'is', null)
          .gte('exam_date', new Date().toISOString().slice(0, 10))
          .order('exam_date', { ascending: true })
          .limit(3),
        supabase
          .from('tasks')
          .select('*')
          .eq('completed', false)
          .order('due_date', { ascending: true })
          .limit(5),
      ]);
      setCourses(c.data ?? []);
      setDocuments(d.data ?? []);
      setExams(e.data ?? []);
      setTasks(t.data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const firstName = (profile?.full_name ?? 'Student').split(' ')[0];
  const completedTasks = tasks.filter((t) => t.completed).length;
  const studyProgress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const stats = [
    { label: 'Courses', value: courses.length, icon: BookOpen, color: 'bg-blue-50 text-blue-600' },
    { label: 'Documents', value: documents.length, icon: FileText, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Upcoming exams', value: exams.length, icon: Brain, color: 'bg-amber-50 text-amber-600' },
    { label: 'Open tasks', value: tasks.length, icon: ClipboardCheck, color: 'bg-purple-50 text-purple-600' },
  ];

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-slate-400">Loading your dashboard…</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-500">Here's what's happening with your studies today.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-sm text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Study progress */}
        <div className="card p-6 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Study Progress</h3>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-6 flex flex-col items-center">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="42" fill="none" stroke="#2563eb" strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 42}
                  strokeDashoffset={2 * Math.PI * 42 * (1 - studyProgress / 100)}
                  style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-900">{studyProgress}%</span>
                <span className="text-xs text-slate-500">tasks done</span>
              </div>
            </div>
            <p className="mt-4 text-center text-sm text-slate-500">
              {tasks.length === 0 ? 'No tasks yet. Add some in the Planner to track progress.' : `${completedTasks} of ${tasks.length} tasks completed this period.`}
            </p>
          </div>
        </div>

        {/* Upcoming exams */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Upcoming Exams</h3>
            <Link to="/app/planner" className="text-xs font-medium text-brand-600 hover:text-brand-700">View planner →</Link>
          </div>
          <div className="mt-4">
            {exams.length === 0 ? (
              <EmptyState icon={<Calendar className="h-8 w-8" />} title="No upcoming exams" description="Add exam dates in the Study Planner to see countdowns here." />
            ) : (
              <div className="space-y-3">
                {exams.map((exam) => {
                  const days = Math.ceil((new Date(exam.exam_date!).getTime() - Date.now()) / 86400000);
                  return (
                    <div key={exam.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-12 w-12 flex-col items-center justify-center rounded-lg ${days <= 7 ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'}`}>
                          <span className="text-lg font-bold leading-none">{days}</span>
                          <span className="text-[10px] uppercase">days</span>
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{exam.title}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(exam.exam_date!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      {days <= 7 ? <Badge color="red">Coming up</Badge> : <Badge color="brand">Scheduled</Badge>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent documents */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Recent Documents</h3>
            <Link to="/app/documents" className="text-xs font-medium text-brand-600 hover:text-brand-700">View all →</Link>
          </div>
          <div className="mt-4">
            {documents.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-8 w-8" />}
                title="No documents yet"
                description="Upload your first lecture note to unlock summaries, flashcards, and quizzes."
                action={<Link to="/app/documents" className="btn-primary text-xs">Upload document</Link>}
              />
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-slate-50">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{doc.name}</p>
                      <p className="text-xs text-slate-500">{doc.file_type.toUpperCase()} · {timeAgo(doc.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent courses + tasks */}
        <div className="card p-6">
          <h3 className="font-semibold text-slate-900">Open Tasks</h3>
          <div className="mt-4">
            {tasks.length === 0 ? (
              <EmptyState icon={<ClipboardCheck className="h-8 w-8" />} title="All caught up" description="No open tasks. Add a study task in the Planner." />
            ) : (
              <div className="space-y-2">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-slate-50">
                    <div className={`h-2 w-2 rounded-full ${task.priority === 'high' ? 'bg-red-500' : task.priority === 'medium' ? 'bg-amber-500' : 'bg-slate-300'}`} />
                    <p className="flex-1 text-sm text-slate-700">{task.title}</p>
                    {task.due_date && (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" />
                        {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h3 className="font-semibold text-slate-900">Quick actions</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { to: '/app/tutor', label: 'Ask AI Tutor', icon: Brain },
            { to: '/app/summaries', label: 'New Summary', icon: FileText },
            { to: '/app/flashcards', label: 'Study Flashcards', icon: BookOpen },
            { to: '/app/quizzes', label: 'Take a Quiz', icon: ClipboardCheck },
          ].map((a) => (
            <Link key={a.to} to={a.to} className="group flex items-center justify-between rounded-lg border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/40">
              <div className="flex items-center gap-3">
                <a.icon className="h-5 w-5 text-brand-600" />
                <span className="text-sm font-medium text-slate-700">{a.label}</span>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
