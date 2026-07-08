import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Document, ChatMessage, Plan } from '../../lib/types';
import { EmptyState, Spinner, Badge } from '../../components/ui';
import { Brain, Send, MessageSquare, Sparkles } from 'lucide-react';
import { chatReply, extractText } from '../../lib/ai';
import { callEdgeFunction, AiTutorResult } from '../../lib/edge';
import { getCurrentUsage, canSendMessage, incrementUsage } from '../../lib/usage';

const SUGGESTIONS = [
  'Explain the main concept in simple terms',
  'Summarize this document',
  'What are the key points I should study?',
  'Create a quiz from this material',
];

export default function Tutor() {
  const { subscription } = useAuth();
  const plan = (subscription?.plan ?? 'free') as Plan;
  const [docs, setDocs] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [usageCount, setUsageCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
      setDocs(data ?? []);
      const u = await getCurrentUsage();
      setUsageCount(u?.ai_messages ?? 0);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function loadMessages(docId: string | null) {
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('document_id', docId)
      .order('created_at', { ascending: true });
    setMessages(data ?? []);
  }

  async function selectDoc(doc: Document) {
    setSelectedDoc(doc);
    await loadMessages(doc.id);
  }

  async function send(text: string) {
    if (!selectedDoc || !text.trim() || sending) return;
    if (!canSendMessage(plan, usageCount)) {
      alert('You have reached your free AI chat limit. Upgrade for unlimited messages.');
      return;
    }
    setInput('');
    setSending(true);

    const userMsg: Partial<ChatMessage> = { document_id: selectedDoc.id, role: 'user', content: text };
    const { data: saved } = await supabase.from('chat_messages').insert(userMsg).select().single();
    if (saved) setMessages((m) => [...m, saved]);

    // Build conversation history for the model (excluding the just-sent user msg,
    // which is passed separately as `question`).
    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    let reply: string;
    try {
      const result = await callEdgeFunction<AiTutorResult>('ai-tutor', {
        document_id: selectedDoc.id,
        question: text,
        history,
      });
      reply = result.answer;
    } catch (e) {
      // Graceful fallback to the local generator if the edge function fails
      // (e.g. OpenAI key missing or network error) so the chat still works.
      const docText = extractText({ name: selectedDoc.name, type: selectedDoc.file_type });
      reply =
        chatReply(text, docText) +
        `\n\n*Note: AI tutor is running in offline mode${
          e instanceof Error ? ` — ${e.message}` : ''
        }.*`;
    }

    const aiMsg: Partial<ChatMessage> = { document_id: selectedDoc.id, role: 'assistant', content: reply };
    const { data: savedAi } = await supabase.from('chat_messages').insert(aiMsg).select().single();
    if (savedAi) setMessages((m) => [...m, savedAi]);

    await incrementUsage('ai_messages');
    setUsageCount((c) => c + 1);
    setSending(false);
  }

  const limit = plan === 'free' ? 20 : Infinity;
  const remaining = plan === 'free' ? limit - usageCount : Infinity;

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">AI Tutor</h1>
        <p className="mt-1 text-sm text-slate-500">Chat with your documents. Ask anything — the tutor explains, simplifies, and quizzes you.</p>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          icon={<Brain className="h-10 w-10" />}
          title="Upload a document to start chatting"
          description="The AI tutor uses your lecture notes as context. Upload one in the Documents page first."
        />
      ) : !selectedDoc ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700">Select a document to chat with:</p>
          {docs.map((doc) => (
            <button key={doc.id} onClick={() => selectDoc(doc)} className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/40">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                <MessageSquare className="h-5 w-5 text-brand-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-900">{doc.name}</p>
                <p className="text-xs text-slate-500">
                  {doc.file_type.toUpperCase()} · {doc.page_count ?? '?'} chunks
                  {doc.status === 'uploading' && ' · indexing…'}
                  {doc.status === 'processed' && ' · ready to chat'}
                  {doc.status === 'error' && ' · indexing failed'}
                </p>
              </div>
              <Sparkles className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      ) : (
        <div className="grid h-[calc(100vh-13rem)] grid-rows-[auto_1fr_auto] gap-4">
          {/* doc bar */}
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-brand-600" />
              <span className="text-sm font-medium text-slate-900">{selectedDoc.name}</span>
              <Badge color="brand">Chatting</Badge>
            </div>
            <div className="flex items-center gap-3">
              {plan === 'free' && <span className="text-xs text-slate-500">{remaining} messages left</span>}
              <select className="rounded border border-slate-300 bg-white px-2 py-1 text-xs" value="" onChange={(e) => e.target.value && selectDoc(docs.find((d) => d.id === e.target.value)!)}>
                <option value="">Switch document…</option>
                {docs.filter((d) => d.id !== selectedDoc.id).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          {/* messages */}
          <div className="overflow-y-auto rounded-lg border border-slate-200 bg-white p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Brain className="h-10 w-10 text-brand-400" />
                <p className="mt-3 text-sm font-medium text-slate-700">Ask me anything about this document</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 transition hover:border-brand-300 hover:bg-brand-50">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((m) => (
                  <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {m.role === 'user' ? 'U' : <Brain className="h-4 w-4" />}
                    </div>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                      <div className="prose-chat whitespace-pre-wrap">{m.content}</div>
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                      <Brain className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-1 rounded-2xl bg-slate-100 px-4 py-3">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="flex items-end gap-2 rounded-lg border border-slate-200 bg-white p-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
              rows={1}
              placeholder="Ask the AI tutor anything…"
              className="max-h-32 flex-1 resize-none bg-transparent px-3 py-2 text-sm focus:outline-none"
            />
            <button type="submit" disabled={!input.trim() || sending} className="btn-primary">
              {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
