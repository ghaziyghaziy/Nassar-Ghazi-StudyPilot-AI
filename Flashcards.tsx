import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Document, FlashcardDeck, Flashcard, Plan } from '../../lib/types';
import { EmptyState, Spinner, Badge, Modal } from '../../components/ui';
import { Layers, Plus, Trash2, ChevronLeft, ChevronRight, RotateCw, Check, X, Brain } from 'lucide-react';
import { generateFlashcards, extractText } from '../../lib/ai';

export default function Flashcards() {
  const { subscription } = useAuth();
  const [docs, setDocs] = useState<Document[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [cardsByDeck, setCardsByDeck] = useState<Record<string, Flashcard[]>>({});
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [cardCount, setCardCount] = useState(8);
  const [generating, setGenerating] = useState(false);
  const [studyDeck, setStudyDeck] = useState<FlashcardDeck | null>(null);
  const [studyIdx, setStudyIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [unknown, setUnknown] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [d, deckData] = await Promise.all([
        supabase.from('documents').select('*').order('created_at', { ascending: false }),
        supabase.from('flashcard_decks').select('*').order('created_at', { ascending: false }),
      ]);
      setDocs(d.data ?? []);
      const deckList = deckData.data ?? [];
      setDecks(deckList);
      // load cards for each deck
      const map: Record<string, Flashcard[]> = {};
      for (const dk of deckList) {
        const { data: cards } = await supabase.from('flashcards').select('*').eq('deck_id', dk.id).order('created_at');
        map[dk.id] = cards ?? [];
      }
      setCardsByDeck(map);
      setLoading(false);
    })();
  }, []);

  async function generate() {
    if (!selectedDoc) return;
    setGenerating(true);
    const text = extractText({ name: selectedDoc.name, type: selectedDoc.file_type });
    const cards = generateFlashcards(text, cardCount);
    const { data: deck } = await supabase.from('flashcard_decks').insert({
      document_id: selectedDoc.id,
      title: `${selectedDoc.name.replace(/\.[^.]+$/, '')} deck`,
    }).select().single();
    if (deck && cards.length) {
      const rows = cards.map((c) => ({ deck_id: deck.id, front: c.front, back: c.back }));
      const { data: inserted } = await supabase.from('flashcards').insert(rows).select();
      setDecks((prev) => [deck, ...prev]);
      setCardsByDeck((prev) => ({ ...prev, [deck.id]: inserted ?? [] }));
    }
    setGenerating(false);
    setSelectedDoc(null);
  }

  async function handleDeleteDeck(id: string) {
    if (!confirm('Delete this deck and all its cards?')) return;
    await supabase.from('flashcard_decks').delete().eq('id', id);
    setDecks((d) => d.filter((x) => x.id !== id));
    setCardsByDeck((prev) => { const c = { ...prev }; delete c[id]; return c; });
  }

  function startStudy(deck: FlashcardDeck) {
    const cards = cardsByDeck[deck.id] ?? [];
    if (cards.length === 0) return;
    setStudyDeck(deck);
    setStudyIdx(0);
    setFlipped(false);
    setKnown(0);
    setUnknown(0);
  }

  function markCard(isKnown: boolean) {
    if (isKnown) setKnown((k) => k + 1); else setUnknown((u) => u + 1);
    const cards = studyDeck ? cardsByDeck[studyDeck.id] ?? [] : [];
    if (studyIdx < cards.length - 1) {
      setStudyIdx((i) => i + 1);
      setFlipped(false);
    } else {
      // finished
      setStudyDeck(null);
      alert(`Study session complete! ${isKnown ? known + 1 : known} known, ${isKnown ? unknown : unknown + 1} to review.`);
    }
  }

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-400">Loading…</div>;

  const studyCards = studyDeck ? cardsByDeck[studyDeck.id] ?? [] : [];
  const currentCard = studyCards[studyIdx];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Flashcards</h1>
          <p className="mt-1 text-sm text-slate-500">Auto-generate flashcards from your documents and study with spaced repetition.</p>
        </div>
        {docs.length > 0 && (
          <Modal open={!!selectedDoc} onClose={() => setSelectedDoc(null)} title="Generate flashcards">
            {selectedDoc && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-700">Source document</p>
                  <p className="text-sm text-slate-500">{selectedDoc.name}</p>
                </div>
                <div>
                  <label className="label">Number of cards</label>
                  <input type="range" min={4} max={12} value={cardCount} onChange={(e) => setCardCount(Number(e.target.value))} className="w-full" />
                  <p className="text-xs text-slate-500">{cardCount} cards</p>
                </div>
                <button onClick={generate} disabled={generating} className="btn-primary w-full">
                  {generating ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Generate deck
                </button>
              </div>
            )}
          </Modal>
        )}
      </div>

      {docs.length === 0 ? (
        <EmptyState icon={<Layers className="h-10 w-10" />} title="No documents yet" description="Upload a lecture file to generate flashcards from its content." />
      ) : (
        <div className="flex justify-end">
          <select className="input max-w-xs" value={selectedDoc?.id ?? ''} onChange={(e) => setSelectedDoc(docs.find((d) => d.id === e.target.value) ?? null)}>
            <option value="">+ New deck from…</option>
            {docs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      )}

      {decks.length === 0 ? (
        <EmptyState icon={<Brain className="h-8 w-8" />} title="No flashcard decks yet" description="Select a document above to auto-generate a deck." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const cards = cardsByDeck[deck.id] ?? [];
            const mastered = cards.filter((c) => c.known).length;
            return (
              <div key={deck.id} className="group card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50"><Layers className="h-5 w-5 text-brand-600" /></div>
                  <button onClick={() => handleDeleteDeck(deck.id)} className="opacity-0 transition group-hover:opacity-100">
                    <Trash2 className="h-4 w-4 text-slate-400 hover:text-red-500" />
                  </button>
                </div>
                <h3 className="mt-3 truncate font-semibold text-slate-900">{deck.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{cards.length} cards</p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Mastered</span><span>{mastered}/{cards.length}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${cards.length ? (mastered / cards.length) * 100 : 0}%` }} />
                  </div>
                </div>
                <button onClick={() => startStudy(deck)} disabled={cards.length === 0} className="btn-primary mt-4 w-full text-sm">
                  <Brain className="h-4 w-4" /> Study
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Study modal */}
      {studyDeck && currentCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setStudyDeck(null)} />
          <div className="relative z-10 w-full max-w-lg">
            <div className="mb-3 flex items-center justify-between text-sm text-white">
              <span>{studyDeck.title}</span>
              <Badge color="slate">{studyIdx + 1} / {studyCards.length}</Badge>
            </div>
            <div
              onClick={() => setFlipped((f) => !f)}
              className="flex min-h-[16rem] cursor-pointer flex-col items-center justify-center rounded-2xl bg-white p-8 text-center shadow-2xl"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{flipped ? 'Answer' : 'Question'}</p>
              <p className="mt-4 text-lg font-medium text-slate-900">{flipped ? currentCard.back : currentCard.front}</p>
              {!flipped && <p className="mt-4 text-xs text-slate-400"><RotateCw className="mr-1 inline h-3 w-3" /> Click to flip</p>}
            </div>
            <div className="mt-4 flex gap-3">
              <button onClick={() => markCard(false)} className="btn flex-1 bg-white text-red-600 hover:bg-red-50">
                <X className="h-4 w-4" /> Need review
              </button>
              <button onClick={() => markCard(true)} className="btn flex-1 bg-white text-green-600 hover:bg-green-50">
                <Check className="h-4 w-4" /> Got it
              </button>
            </div>
            <div className="mt-3 flex justify-center gap-4 text-xs text-white/80">
              <span><Check className="mr-1 inline h-3 w-3" /> {known} known</span>
              <span><X className="mr-1 inline h-3 w-3" /> {unknown} review</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
