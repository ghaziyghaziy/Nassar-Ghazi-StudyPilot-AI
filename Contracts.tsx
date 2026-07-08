import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Contract } from '../../lib/types';
import { EmptyState, Spinner, Badge } from '../../components/ui';
import { FileSignature, Sparkles, Download, Trash2, Clock, Loader2 } from 'lucide-react';
import { callEdgeFunction } from '../../lib/edge';
import jsPDF from 'jspdf';

interface GenerateResult {
  ok: boolean;
  contract: Contract;
}

const SERVICE_PRESETS = [
  'Web Development',
  'Graphic Design',
  'Consulting',
  'Marketing Services',
  'Content Writing',
  'Software Development',
  'Photography',
  'Tutoring',
];

const DURATION_PRESETS = ['1 month', '3 months', '6 months', '1 year', 'Ongoing / indefinite'];

export default function Contracts() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [active, setActive] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const [clientName, setClientName] = useState('');
  const [serviceType, setServiceType] = useState(SERVICE_PRESETS[0]);
  const [duration, setDuration] = useState(DURATION_PRESETS[1]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('contracts').select('*').order('created_at', { ascending: false });
      setContracts(data ?? []);
      setLoading(false);
    })();
  }, []);

  async function generate() {
    if (!clientName.trim() || !serviceType.trim() || !duration.trim()) {
      setError('All three fields are required.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const result = await callEdgeFunction<GenerateResult>('generate-contract', {
        client_name: clientName.trim(),
        service_type: serviceType.trim(),
        duration: duration.trim(),
      });
      if (result.contract) {
        setContracts((prev) => [result.contract, ...prev]);
        setActive(result.contract);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate contract.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this contract?')) return;
    await supabase.from('contracts').delete().eq('id', id);
    setContracts((c) => c.filter((x) => x.id !== id));
    if (active?.id === id) setActive(null);
  }

  async function finalize(c: Contract) {
    const { data } = await supabase
      .from('contracts')
      .update({ status: 'finalized' })
      .eq('id', c.id)
      .select()
      .single();
    if (data) {
      setContracts((prev) => prev.map((x) => (x.id === data.id ? data : x)));
      setActive(data);
    }
  }

  function exportPdf(c: Contract) {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Service Agreement', 14, 22);
    doc.setFontSize(10);
    doc.text(`Client: ${c.client_name}   |   Service: ${c.service_type}   |   Duration: ${c.duration}`, 14, 30);
    doc.setFontSize(11);
    // Strip markdown markers for a cleaner PDF.
    const body = c.content.replace(/[#*_>`]/g, '');
    const lines = doc.splitTextToSize(body, 180);
    let y = 42;
    const pageHeight = doc.internal.pageSize.getHeight();
    for (const line of lines) {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 14, y);
      y += 6;
    }
    doc.save(`${c.client_name.replace(/\s+/g, '_')}-contract.pdf`);
  }

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Contract Generator</h1>
        <p className="mt-1 text-sm text-slate-500">
          Generate a professional service contract from a client name, service type, and duration. Saved automatically.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: form */}
        <div className="space-y-4 lg:col-span-1">
          <div className="card space-y-4 p-5">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Client Name</label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Acme Inc."
                className="input"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Service Type</label>
              <input
                list="service-presets"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                placeholder="e.g. Web Development"
                className="input"
              />
              <datalist id="service-presets">
                {SERVICE_PRESETS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Contract Duration</label>
              <input
                list="duration-presets"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 6 months"
                className="input"
              />
              <datalist id="duration-presets">
                {DURATION_PRESETS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <button onClick={generate} disabled={generating} className="btn-primary w-full text-sm">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? 'Generating…' : 'Generate Contract'}
            </button>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <p className="text-xs text-slate-400">
              Contracts are templates, not legal advice. Review with a lawyer before signing.
            </p>
          </div>
        </div>

        {/* Right: preview / saved list */}
        <div className="lg:col-span-2">
          {active ? (
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{active.client_name}</h3>
                  <Badge color="brand">{active.service_type}</Badge>
                  <Badge color="slate">{active.duration}</Badge>
                  <Badge color={active.status === 'finalized' ? 'green' : 'amber'}>{active.status}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  {active.status === 'draft' && (
                    <button
                      onClick={() => finalize(active)}
                      title="Mark as finalized"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-green-50 hover:text-green-600"
                    >
                      <FileSignature className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => exportPdf(active)}
                    title="Export PDF"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(active.id)}
                    title="Delete"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="prose-chat mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-wrap text-sm text-slate-700">
                {active.content}
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-sm font-medium text-slate-700">Saved contracts</p>
              {contracts.length === 0 ? (
                <EmptyState
                  icon={<FileSignature className="h-8 w-8" />}
                  title="No contracts yet"
                  description="Fill in the form on the left and click Generate Contract."
                />
              ) : (
                <div className="space-y-2">
                  {contracts.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setActive(c)}
                      className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50">
                        <FileSignature className="h-4 w-4 text-brand-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">{c.client_name}</p>
                        <p className="text-xs text-slate-500">
                          {c.service_type} · {c.duration}
                        </p>
                      </div>
                      <Badge color={c.status === 'finalized' ? 'green' : 'amber'}>{c.status}</Badge>
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
