import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Course, Document } from '../../lib/types';
import { Modal, EmptyState, Badge } from '../../components/ui';
import { BookOpen, Plus, FolderOpen, FileText, Trash2 } from 'lucide-react';

export default function Courses() {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [docCounts, setDocCounts] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [semester, setSemester] = useState('');
  const [color, setColor] = useState('#2563eb');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    const courseList = data ?? [];
    setCourses(courseList);
    // load doc counts
    if (courseList.length) {
      const counts: Record<string, number> = {};
      const { data: docs } = await supabase.from('documents').select('course_id');
      (docs ?? []).forEach((d: { course_id: string }) => {
        if (d.course_id) counts[d.course_id] = (counts[d.course_id] ?? 0) + 1;
      });
      setDocCounts(counts);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await supabase.from('courses').insert({ title, code, semester, color, description });
    setSaving(false);
    setOpen(false);
    setTitle(''); setCode(''); setSemester(''); setDescription(''); setColor('#2563eb');
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this course? Documents will be unlinked, not deleted.')) return;
    await supabase.from('courses').delete().eq('id', id);
    load();
  }

  const palette = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
          <p className="mt-1 text-sm text-slate-500">Organize your subjects and lecture files by semester.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary text-sm">
          <Plus className="h-4 w-4" /> New course
        </button>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-10 w-10" />}
          title="No courses yet"
          description="Create your first course to organize documents, quizzes, and study plans by subject."
          action={<button onClick={() => setOpen(true)} className="btn-primary text-sm"><Plus className="h-4 w-4" /> Create course</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="group card overflow-hidden">
              <div className="h-2" style={{ backgroundColor: course.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: `${course.color}15` }}>
                    <FolderOpen className="h-5 w-5" style={{ color: course.color }} />
                  </div>
                  <button onClick={() => handleDelete(course.id)} className="opacity-0 transition group-hover:opacity-100">
                    <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-500" />
                  </button>
                </div>
                <h3 className="mt-3 font-semibold text-slate-900">{course.title}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {course.code && <Badge color="slate">{course.code}</Badge>}
                  {course.semester && <span className="text-xs text-slate-500">{course.semester}</span>}
                </div>
                {course.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{course.description}</p>}
                <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
                  <FileText className="h-3.5 w-3.5" />
                  {docCounts[course.id] ?? 0} document{(docCounts[course.id] ?? 0) === 1 ? '' : 's'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create course">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Course title</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Organic Chemistry II" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Course code</label>
              <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CHEM 302" />
            </div>
            <div>
              <label className="label">Semester</label>
              <input className="input" value={semester} onChange={(e) => setSemester(e.target.value)} placeholder="Fall 2025" />
            </div>
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief course overview" />
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2">
              {palette.map((c) => (
                <button type="button" key={c} onClick={() => setColor(c)} className={`h-8 w-8 rounded-full border-2 ${color === c ? 'border-slate-900' : 'border-transparent'}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
