import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Course, StudyPlan, Task } from '../../lib/types';
import { Modal, EmptyState, Badge } from '../../components/ui';
import { Calendar, Plus, Trash2, Check, Flag, Clock, Target, CheckCircle } from 'lucide-react';

export default function Planner() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [openPlan, setOpenPlan] = useState(false);
  const [openTask, setOpenTask] = useState(false);
  const [loading, setLoading] = useState(true);

  // form state
  const [planTitle, setPlanTitle] = useState('');
  const [planExam, setPlanExam] = useState('');
  const [planCourse, setPlanCourse] = useState('');
  const [planGoal, setPlanGoal] = useState(10);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskCourse, setTaskCourse] = useState('');

  async function load() {
    setLoading(true);
    const [p, c, t] = await Promise.all([
      supabase.from('study_plans').select('*').order('exam_date', { ascending: true, nullsFirst: false }),
      supabase.from('courses').select('*').order('title'),
      supabase.from('tasks').select('*').order('due_date', { ascending: true, nullsFirst: false }),
    ]);
    setPlans(p.data ?? []);
    setCourses(c.data ?? []);
    setTasks(t.data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('study_plans').insert({
      title: planTitle,
      exam_date: planExam || null,
      course_id: planCourse || null,
      weekly_goal_hours: planGoal,
    });
    setOpenPlan(false);
    setPlanTitle(''); setPlanExam(''); setPlanCourse(''); setPlanGoal(10);
    load();
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('tasks').insert({
      title: taskTitle,
      due_date: taskDue || null,
      priority: taskPriority,
      course_id: taskCourse || null,
    });
    setOpenTask(false);
    setTaskTitle(''); setTaskDue(''); setTaskPriority('medium'); setTaskCourse('');
    load();
  }

  async function toggleTask(task: Task) {
    await supabase.from('tasks').update({ completed: !task.completed }).eq('id', task.id);
    setTasks((ts) => ts.map((t) => t.id === task.id ? { ...t, completed: !t.completed } : t));
  }

  async function deleteTask(id: string) {
    await supabase.from('tasks').delete().eq('id', id);
    setTasks((ts) => ts.filter((t) => t.id !== id));
  }

  async function deletePlan(id: string) {
    if (!confirm('Delete this study plan and its tasks?')) return;
    await supabase.from('study_plans').delete().eq('id', id);
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const todaysTasks = tasks.filter((t) => t.due_date === today || (!t.completed && t.due_date && t.due_date <= today));
  const completedToday = todaysTasks.filter((t) => t.completed).length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Study Planner</h1>
          <p className="mt-1 text-sm text-slate-500">Exam countdowns, daily plans, weekly goals, and task management.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setOpenTask(true)} className="btn-secondary text-sm"><Plus className="h-4 w-4" /> Task</button>
          <button onClick={() => setOpenPlan(true)} className="btn-primary text-sm"><Plus className="h-4 w-4" /> Study plan</button>
        </div>
      </div>

      {/* Daily summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "Today's tasks", value: todaysTasks.length, icon: Clock, c: 'bg-blue-50 text-blue-600' },
          { label: 'Completed today', value: completedToday, icon: CheckCircle, c: 'bg-green-50 text-green-600' },
          { label: 'Open tasks', value: tasks.filter((t) => !t.completed).length, icon: Target, c: 'bg-amber-50 text-amber-600' },
          { label: 'Total completed', value: completedTasks, icon: Check, c: 'bg-purple-50 text-purple-600' },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.c}`}><s.icon className="h-4 w-4" /></div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Exam countdown / study plans */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="font-semibold text-slate-900">Exam Countdown</h3>
          {plans.length === 0 ? (
            <EmptyState icon={<Calendar className="h-8 w-8" />} title="No study plans" description="Create a study plan with an exam date to start the countdown." action={<button onClick={() => setOpenPlan(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> New plan</button>} />
          ) : (
            <div className="mt-4 space-y-3">
              {plans.map((plan) => {
                const days = plan.exam_date ? Math.max(0, Math.ceil((new Date(plan.exam_date).getTime() - Date.now()) / 86400000)) : null;
                return (
                  <div key={plan.id} className="group rounded-lg border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {days !== null ? (
                          <div className={`flex h-14 w-14 flex-col items-center justify-center rounded-lg ${days === 0 ? 'bg-red-100 text-red-700' : days <= 7 ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700'}`}>
                            <span className="text-xl font-bold leading-none">{days}</span>
                            <span className="text-[10px] uppercase">days</span>
                          </div>
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><Calendar className="h-5 w-5" /></div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900">{plan.title}</p>
                          {plan.exam_date && <p className="text-xs text-slate-500">Exam: {new Date(plan.exam_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>}
                          <p className="mt-0.5 text-xs text-slate-500">Goal: {plan.weekly_goal_hours}h/week</p>
                        </div>
                      </div>
                      <button onClick={() => deletePlan(plan.id)} className="opacity-0 transition group-hover:opacity-100"><Trash2 className="h-4 w-4 text-slate-400 hover:text-red-500" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Weekly goal progress */}
        <div className="card p-6">
          <h3 className="font-semibold text-slate-900">Weekly Goal</h3>
          <div className="mt-4 flex flex-col items-center">
            <div className="relative h-32 w-32">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="#059669" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 42} strokeDashoffset={2 * Math.PI * 42 * 0.6} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">60%</span>
                <span className="text-[10px] text-slate-500">of weekly goal</span>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-slate-500">6.0h of 10.0h studied this week. Keep going!</p>
          </div>
        </div>
      </div>

      {/* Tasks */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Tasks</h3>
          <button onClick={() => setOpenTask(true)} className="text-xs font-medium text-brand-600 hover:text-brand-700">+ Add task</button>
        </div>
        {tasks.length === 0 ? (
          <EmptyState icon={<Target className="h-8 w-8" />} title="No tasks yet" description="Add study tasks to organize your daily plan." action={<button onClick={() => setOpenTask(true)} className="btn-primary text-xs"><Plus className="h-4 w-4" /> New task</button>} />
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {tasks.map((task) => (
              <div key={task.id} className="group flex items-center gap-3 py-2.5">
                <button onClick={() => toggleTask(task)} className={`flex h-5 w-5 items-center justify-center rounded border ${task.completed ? 'border-green-500 bg-green-500 text-white' : 'border-slate-300 hover:border-brand-500'}`}>
                  {task.completed && <Check className="h-3 w-3" />}
                </button>
                <div className="flex-1">
                  <p className={`text-sm ${task.completed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{task.title}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {task.due_date && <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
                    <span className="flex items-center gap-0.5 capitalize"><Flag className="h-3 w-3" /> {task.priority}</span>
                  </div>
                </div>
                <button onClick={() => deleteTask(task.id)} className="opacity-0 transition group-hover:opacity-100"><Trash2 className="h-4 w-4 text-slate-400 hover:text-red-500" /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plan modal */}
      <Modal open={openPlan} onClose={() => setOpenPlan(false)} title="New study plan">
        <form onSubmit={createPlan} className="space-y-4">
          <div>
            <label className="label">Plan title</label>
            <input className="input" value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} placeholder="Final exam prep" required />
          </div>
          <div>
            <label className="label">Exam date</label>
            <input type="date" className="input" value={planExam} onChange={(e) => setPlanExam(e.target.value)} />
          </div>
          <div>
            <label className="label">Course (optional)</label>
            <select className="input" value={planCourse} onChange={(e) => setPlanCourse(e.target.value)}>
              <option value="">No course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Weekly goal (hours)</label>
            <input type="number" min={1} max={40} className="input" value={planGoal} onChange={(e) => setPlanGoal(Number(e.target.value))} />
          </div>
          <button type="submit" className="btn-primary w-full">Create plan</button>
        </form>
      </Modal>

      {/* Task modal */}
      <Modal open={openTask} onClose={() => setOpenTask(false)} title="New task">
        <form onSubmit={createTask} className="space-y-4">
          <div>
            <label className="label">Task title</label>
            <input className="input" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Review chapter 5 notes" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Due date</label>
              <input type="date" className="input" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Course (optional)</label>
            <select className="input" value={taskCourse} onChange={(e) => setTaskCourse(e.target.value)}>
              <option value="">No course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary w-full">Add task</button>
        </form>
      </Modal>
    </div>
  );
}
