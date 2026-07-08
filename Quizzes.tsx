import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Document, Quiz, QuizQuestion, Plan } from '../../lib/types';
import { EmptyState, Spinner, Badge, Modal } from '../../components/ui';
import { ClipboardList, Plus, Trash2, Check, X, Trophy, RotateCw } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { generateQuiz, extractText } from '../../lib/ai';

export default function Quizzes() {
  const { subscription } = useAuth();
  const [docs, setDocs] = useState<Document[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [numQuestions, setNumQuestions] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [d, q] = await Promise.all([
        supabase.from('documents').select('*').order('created_at', { ascending: false }),
        supabase.from('quizzes').select('*').order('created_at', { ascending: false }),
      ]);
      setDocs(d.data ?? []);
      setQuizzes(q.data ?? []);
      setLoading(false);
    })();
  }, []);

  async function generate() {
    if (!selectedDoc) return;
    setGenerating(true);
    const text = extractText({ name: selectedDoc.name, type: selectedDoc.file_type });
    const questions = generateQuiz(text, numQuestions);
    const { data } = await supabase.from('quizzes').insert({
      document_id: selectedDoc.id,
      title: `${selectedDoc.name.replace(/\.[^.]+$/, '')} quiz`,
      questions,
    }).select().single();
    if (data) {
      setQuizzes((prev) => [data, ...prev]);
      startQuiz(data);
    }
    setGenerating(false);
    setSelectedDoc(null);
  }

  function startQuiz(quiz: Quiz) {
    setActiveQuiz(quiz);
    setAnswers({});
    setSubmitted(false);
    setScore(0);
  }

  function submitQuiz() {
    if (!activeQuiz) return;
    let correct = 0;
    activeQuiz.questions.forEach((q, i) => {
      if (q.type === 'mcq' || q.type === 'truefalse') {
        if (answers[i]?.trim().toLowerCase() === q.answer.trim().toLowerCase()) correct++;
      }
    });
    setScore(correct);
    setSubmitted(true);
    // persist score
    supabase.from('quizzes').update({ score: correct, completed: true }).eq('id', activeQuiz.id);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this quiz?')) return;
    await supabase.from('quizzes').delete().eq('id', id);
    setQuizzes((q) => q.filter((x) => x.id !== id));
    if (activeQuiz?.id === id) setActiveQuiz(null);
  }

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quiz Generator</h1>
          <p className="mt-1 text-sm text-slate-500">Auto-generated practice questions with instant grading. MCQ, true/false, and essay.</p>
        </div>
        {docs.length > 0 && (
          <select className="input max-w-xs" value={selectedDoc?.id ?? ''} onChange={(e) => setSelectedDoc(docs.find((d) => d.id === e.target.value) ?? null)}>
            <option value="">+ New quiz from…</option>
            {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      <Modal open={!!selectedDoc} onClose={() => setSelectedDoc(null)} title="Generate quiz">
        {selectedDoc && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-slate-700">Source document</p>
              <p className="text-sm text-slate-500">{selectedDoc.name}</p>
            </div>
            <div>
              <label className="label">Number of questions</label>
              <input type="range" min={3} max={8} value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))} className="w-full" />
              <p className="text-xs text-slate-500">{numQuestions} questions (mix of MCQ, true/false, essay)</p>
            </div>
            <button onClick={generate} disabled={generating} className="btn-primary w-full">
              {generating ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Generate quiz
            </button>
          </div>
        )}
      </Modal>

      {docs.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-10 w-10" />} title="No documents yet" description="Upload a lecture file to generate quizzes from its content." />
      ) : quizzes.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-8 w-8" />} title="No quizzes yet" description="Select a document above to generate your first quiz." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <div key={quiz.id} className="group card p-5">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50"><ClipboardList className="h-5 w-5 text-brand-600" /></div>
                <button onClick={() => handleDelete(quiz.id)} className="opacity-0 transition group-hover:opacity-100">
                  <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-500" />
                </button>
              </div>
              <h3 className="mt-3 truncate font-semibold text-slate-900">{quiz.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{quiz.questions.length} questions</p>
              {quiz.completed ? (
                <div className="mt-3 flex items-center gap-2">
                  <Badge color={quiz.score === quiz.questions.length ? 'green' : 'amber'}>
                    <Trophy className="h-3 w-3" /> {quiz.score}/{quiz.questions.length}
                  </Badge>
                  <span className="text-xs text-slate-500">completed</span>
                </div>
              ) : (
                <Badge color="slate">Not started</Badge>
              )}
              <button onClick={() => startQuiz(quiz)} className="btn-primary mt-4 w-full text-sm">
                {quiz.completed ? <RotateCw className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {quiz.completed ? 'Retake' : 'Start quiz'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Quiz modal */}
      {activeQuiz && !submitted && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setActiveQuiz(null)} />
          <div className="relative z-10 mx-auto my-8 w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{activeQuiz.title}</h3>
              <button onClick={() => setActiveQuiz(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="space-y-5">
              {activeQuiz.questions.map((q, i) => (
                <div key={i} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start gap-2">
                    <Badge color={q.type === 'mcq' ? 'brand' : q.type === 'truefalse' ? 'amber' : 'slate'}>
                      {q.type === 'mcq' ? 'Multiple choice' : q.type === 'truefalse' ? 'True / False' : 'Essay'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-900">{i + 1}. {q.question}</p>
                  {q.type === 'mcq' && q.options ? (
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, oi) => (
                        <label key={oi} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-sm hover:bg-slate-50">
                          <input type="radio" name={`q-${i}`} value={opt} checked={answers[i] === opt} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} />
                          {opt}
                        </label>
                      ))}
                    </div>
                  ) : q.type === 'truefalse' ? (
                    <div className="mt-3 flex gap-2">
                      {['True', 'False'].map((opt) => (
                        <button key={opt} onClick={() => setAnswers((a) => ({ ...a, [i]: opt }))} className={`flex-1 rounded-lg border p-2.5 text-sm ${answers[i] === opt ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <textarea className="input mt-3" rows={4} placeholder="Write your essay answer…" value={answers[i] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [i]: e.target.value }))} />
                  )}
                </div>
              ))}
            </div>
            <button onClick={submitQuiz} className="btn-primary mt-5 w-full">Submit for grading</button>
          </div>
        </div>
      )}

      {/* Results modal */}
      {activeQuiz && submitted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setActiveQuiz(null)} />
          <div className="relative z-10 w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl">
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
                <Trophy className="h-8 w-8 text-amber-600" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">Quiz complete!</h3>
              <p className="mt-1 text-sm text-slate-500">You scored</p>
              <p className="text-4xl font-bold text-brand-600">{score}/{activeQuiz.questions.length}</p>
            </div>
            <div className="mt-6 space-y-3">
              {activeQuiz.questions.map((q, i) => {
                const correct = answers[i]?.trim().toLowerCase() === q.answer.trim().toLowerCase();
                return (
                  <div key={i} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start gap-2">
                      {q.type === 'essay' ? <span className="text-xs text-slate-500">Essay</span> : correct ? <Check className="h-4 w-4 flex-shrink-0 text-green-600" /> : <X className="h-4 w-4 flex-shrink-0 text-red-600" />}
                      <div className="flex-1 text-sm">
                        <p className="font-medium text-slate-900">{q.question}</p>
                        <p className="mt-1 text-xs text-slate-500">Your answer: <span className={correct ? 'text-green-600' : 'text-red-600'}>{answers[i] || '(blank)'}</span></p>
                        {!correct && <p className="mt-0.5 text-xs text-green-600">Correct: {q.answer}</p>}
                        {q.explanation && <p className="mt-1 text-xs text-slate-400">{q.explanation}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button onClick={() => setActiveQuiz(null)} className="btn-primary mt-5 w-full">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
