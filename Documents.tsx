import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Course, Document, Plan } from '../../lib/types';
import { Modal, EmptyState, Badge } from '../../components/ui';
import { FileText, Upload, Trash2, Brain, Sparkles, ClipboardList, Download, Loader2 } from 'lucide-react';
import { canUploadDocument, incrementUsage } from '../../lib/usage';
import { callEdgeFunction } from '../../lib/edge';

const ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx';
const TYPE_LABEL: Record<string, string> = {
  pdf: 'PDF', doc: 'DOC', docx: 'DOCX', ppt: 'PPT', pptx: 'PPTX',
};

export default function Documents() {
  const { profile, subscription } = useAuth();
  const plan = (subscription?.plan ?? 'free') as Plan;
  const [docs, setDocs] = useState<Document[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadCourse, setUploadCourse] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [d, c] = await Promise.all([
      supabase.from('documents').select('*').order('created_at', { ascending: false }),
      supabase.from('courses').select('*').order('title'),
    ]);
    setDocs(d.data ?? []);
    setCourses(c.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return;
    if (plan === 'free' && docs.length >= 3) {
      alert('You have reached the Free plan limit of 3 documents. Upgrade to upload more.');
      return;
    }
    setUploading(true);
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('documents').upload(path, file);
      if (upErr) {
        alert(`Upload failed for ${file.name}: ${upErr.message}`);
        continue;
      }
      const { data: inserted, error: insErr } = await supabase.from('documents').insert({
        name: file.name,
        file_type: ext,
        file_size: file.size,
        storage_path: path,
        status: 'uploading',
        course_id: uploadCourse || null,
        page_count: Math.max(1, Math.round(file.size / 5000)),
      }).select().single();
      if (insErr || !inserted) {
        alert(`Failed to record ${file.name}: ${insErr?.message ?? 'unknown error'}`);
        continue;
      }
      await incrementUsage('documents_uploaded');
      // Kick off async processing in the background (chunk + embed). Errors
      // surface in the document's status; we don't block the UI on it.
      callEdgeFunction('process-document', {
        document_id: inserted.id,
        storage_path: path,
        file_name: file.name,
      }).catch((e) => {
        // Best-effort: mark as error so the user can retry.
        supabase.from('documents').update({ status: 'error' }).eq('id', inserted.id);
        console.warn(`process-document failed for ${file.name}:`, e);
      });
    }
    setUploading(false);
    load();
  }

  async function handleDelete(doc: Document) {
    if (!confirm(`Delete "${doc.name}"? This cannot be undone.`)) return;
    await supabase.storage.from('documents').remove([doc.storage_path]);
    await supabase.from('documents').delete().eq('id', doc.id);
    load();
  }

  async function downloadFile(doc: Document) {
    const { data } = await supabase.storage.from('documents').createSignedUrl(doc.storage_path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  }

  async function reprocessDoc(doc: Document) {
    await supabase.from('documents').update({ status: 'uploading' }).eq('id', doc.id);
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, status: 'uploading' } : d)));
    try {
      await callEdgeFunction('process-document', {
        document_id: doc.id,
        storage_path: doc.storage_path,
        file_name: doc.name,
      });
    } catch (e) {
      await supabase.from('documents').update({ status: 'error' }).eq('id', doc.id);
      alert(`Reprocessing failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
    load();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
        <p className="mt-1 text-sm text-slate-500">Upload lecture PDFs, Word docs, and slide decks. The AI works its magic on each one.</p>
      </div>

      {plan === 'free' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You have used {docs.length} of 3 free documents. <Link to="/app/subscription" className="font-medium underline">Upgrade for unlimited uploads</Link>.
        </div>
      )}

      {/* Upload zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        className={`rounded-xl border-2 border-dashed p-8 text-center transition ${dragOver ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-slate-50/50'}`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100">
          <Upload className="h-6 w-6 text-brand-600" />
        </div>
        <p className="mt-4 text-sm font-medium text-slate-700">Drag & drop files here, or</p>
        <label className="mt-3 inline-block">
          <span className="btn-primary cursor-pointer text-sm">
            <Upload className="h-4 w-4" /> Browse files
          </span>
          <input type="file" accept={ACCEPT} multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
        </label>
        <p className="mt-3 text-xs text-slate-400">Supports PDF, DOCX, PPT · Max 25MB per file</p>
        {courses.length > 0 && (
          <div className="mt-4 flex items-center justify-center gap-2 text-xs">
            <span className="text-slate-500">Assign to course:</span>
            <select className="rounded border border-slate-300 bg-white px-2 py-1 text-xs" value={uploadCourse} onChange={(e) => setUploadCourse(e.target.value)}>
              <option value="">No course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        )}
        {uploading && <p className="mt-3 text-sm text-brand-600">Uploading…</p>}
      </div>

      {/* Document list */}
      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : docs.length === 0 ? (
        <EmptyState icon={<FileText className="h-10 w-10" />} title="No documents yet" description="Upload your first lecture file above to get started." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {docs.map((doc) => (
            <div key={doc.id} className="group flex items-center gap-4 p-4" >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50">
                <FileText className="h-5 w-5 text-brand-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{doc.name}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Badge color="brand">{TYPE_LABEL[doc.file_type] ?? doc.file_type.toUpperCase()}</Badge>
                  {doc.page_count && <span>{doc.page_count} chunks</span>}
                  {doc.file_size && <span>{(doc.file_size / 1024).toFixed(0)} KB</span>}
                  <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                  {doc.status === 'uploading' && (
                    <Badge color="amber"><Loader2 className="h-3 w-3 animate-spin" /> Indexing…</Badge>
                  )}
                  {doc.status === 'processed' && <Badge color="green">Ready to chat</Badge>}
                  {doc.status === 'error' && <Badge color="red">Indexing failed</Badge>}
                  {doc.status === 'ready' && <Badge color="slate">Uploaded</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                {(doc.status === 'error' || doc.status === 'ready') && (
                  <button
                    onClick={() => reprocessDoc(doc)}
                    title="Reprocess for AI"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                  >
                    <Loader2 className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => downloadFile(doc)} title="Download" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                  <Download className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(doc)} title="Delete" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {docs.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Link to="/app/tutor" className="card flex items-center gap-3 p-4 transition hover:border-brand-300">
            <Brain className="h-5 w-5 text-brand-600" />
            <div><p className="text-sm font-medium text-slate-900">Chat with docs</p><p className="text-xs text-slate-500">Ask the AI tutor questions</p></div>
          </Link>
          <Link to="/app/summaries" className="card flex items-center gap-3 p-4 transition hover:border-brand-300">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <div><p className="text-sm font-medium text-slate-900">Generate summary</p><p className="text-xs text-slate-500">Condense to key points</p></div>
          </Link>
          <Link to="/app/quizzes" className="card flex items-center gap-3 p-4 transition hover:border-brand-300">
            <ClipboardList className="h-5 w-5 text-amber-600" />
            <div><p className="text-sm font-medium text-slate-900">Create quiz</p><p className="text-xs text-slate-500">Auto-generated questions</p></div>
          </Link>
        </div>
      )}
    </div>
  );
}
