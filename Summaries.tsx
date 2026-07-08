import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Document, Summary, Plan } from '../../lib/types';
import { EmptyState, Spinner, Badge } from '../../components/ui';
import { Sparkles, FileText, Download, Trash2, Clock } from 'lucide-react';
import { generateSummary, extractText } from '../../lib/ai';
import { getCurrentUsage, incrementUsage } from '../../lib/usage';
import jsPDF from 'jspdf';
import { useAuth } from '../../lib/auth';

export default function Summaries() {
  const { subscription } = useAuth();
  const plan = (subscription?.plan ?? 'free') as Plan;
  const [docs, setDocs] = useState<Document[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [generating, setGenerating] = useState(false);
  const [active, setActive] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [d, s] = await Promise.all([
        supabase.from('documents').select('*').order('created_at', { ascending: false }),
        supabase.from('summaries').select('*').order('created_at', { ascending: false }),
      ]);
      setDocs(d.data ?? []);
      setSummaries(s.data ?? []);
      setLoading(false);
    })();
  }, []);

  async function generate(type: 'quick' | 'detailed') {
    if (!selectedDoc) return;
    setGenerating(true);
    const text = extractText({ name: selectedDoc.name, type: selectedDoc.file_type });
    const { content, keyPoints } = generateSummary(text, type);
    const { data } = await supabase.from('summaries').insert({
      document_id: selectedDoc.id,
      title: selectedDoc.name,
      type,
      content,
      key_points: keyPoints,
    }).select().single();
    if (data) {
      setActive(data);
      setSummaries((prev) => [data, ...prev]);
    }
    await incrementUsage('summaries');
    setGenerating(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this summary?')) return;
    await supabase.from('summaries').delete().eq('id', id);
    setSummaries((s) => s.filter((x) => x.id !== id));
    if (active?.id === id) setActive(null);
  }

  function exportPdf(summary: Summary) {
    const doc = new jsPDF();
    const lines = doc.splitTextToSize(summary.content, 180);
    doc.setFontSize(16);
    doc.text(summary.title, 14, 20);
    doc.setFontSize(10);
    doc.text(`Type: ${summary.type} summary`, 14, 28);
    doc.setFontSize(11);
    doc.text(lines, 14, 38);
    if (summary.key_points && summary.key_points.length) {
      const y = doc.getNumberOfPages() === 1 ? 38 + lines.length * 5 + 10 : 20;
      doc.addPage();
      doc.setFontSize(14);
      doc.text('Key Points', 14, 20);
      doc.setFontSize(11);
      summary.key_points.forEach((kp, i) => {
        doc.text(`${i + 1}. ${doc.splitTextToSize(kp, 180)}`, 14, 30 + i * 10);
      });
    }
    doc.save(`${summary.title.replace(/\.[^.]+$/, '')}-${summary.type}-summary.pdf`);
  }

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Smart Summaries</h1>
        <p className="mt-1 text-sm text-slate-500">Condense any document into key points. Quick or detailed — your choice.</p>
      </div>

      {docs.length === 0 ? (
        <EmptyState icon={<Sparkles className="h-10 w-10" />} title="No documents to summarize" description="Upload a lecture file first, then come back here to generate summaries." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left: doc picker + generate */}
          <div className="space-y-3 lg:col-span-1">
            <p className="text-sm font-medium text-slate-700">Choose a document</p>
            {docs.map((doc) => (
              <button key={doc.id} onClick={() => setSelectedDoc(doc)} className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${selectedDoc?.id === doc.id ? 'border-brand-500 bg-brand-50/50' : 'border-slate-200 hover:border-brand-300'}`}>
                <FileText className="h-4 w-4 text-brand-600" />
                <span className="flex-1 truncate text-sm">{doc.name}</span>
              </button>
            ))}
            {selectedDoc && (
              <div className="space-y-2 pt-2">
                <button onClick={() => generate('quick')} disabled={generating} className="btn-primary w-full text-sm">
                  <Sparkles className="h-4 w-4" /> Quick summary
                </button>
                <button onClick={() => generate('detailed')} disabled={generating} className="btn-secondary w-full text-sm">
                  <FileText className="h-4 w-4" /> Detailed summary
                </button>
                {generating && <p className="text-center text-xs text-brand-600"><Spinner className="mr-1 inline h-3 w-3" /> Generating…</p>}
              </div>
            )}
          </div>

          {/* Right: preview / saved */}
          <div className="lg:col-span-2">
            {active ? (
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{active.title}</h3>
                    <Badge color={active.type === 'quick' ? 'brand' : 'amber'}>{active.type}</Badge>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => exportPdf(active)} title="Export PDF" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                      <Download className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(active.id)} title="Delete" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="prose-chat mt-4 whitespace-pre-wrap text-sm text-slate-700">{active.content}</div>
                {active.key_points && active.key_points.length > 0 && (
                  <div className="mt-5 rounded-lg bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Key points</p>
                    <ul className="mt-2 space-y-1.5">
                      {active.key_points.map((kp, i) => (
                        <li key={i} className="flex gap-2 text-sm text-slate-700"><span className="text-brand-600">•</span>{kp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <p className="mb-3 text-sm font-medium text-slate-700">Saved summaries</p>
                {summaries.length === 0 ? (
                  <EmptyState icon={<Sparkles className="h-8 w-8" />} title="No summaries yet" description={selectedDoc ? 'Generate one using the buttons on the left.' : 'Select a document to get started.'} />
                ) : (
                  <div className="space-y-2">
                    {summaries.map((s) => (
                      <button key={s.id} onClick={() => setActive(s)} className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/40">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50"><Sparkles className="h-4 w-4 text-brand-600" /></div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-900">{s.title}</p>
                          <p className="text-xs text-slate-500"><Badge color={s.type === 'quick' ? 'brand' : 'amber'}>{s.type}</Badge></p>
                        </div>
                        <Download onClick={(e) => { e.stopPropagation(); exportPdf(s); }} className="h-4 w-4 text-slate-400 hover:text-slate-600" />
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
