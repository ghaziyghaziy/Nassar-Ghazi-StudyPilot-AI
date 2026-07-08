// Local AI generator (deterministic, no API key needed)
// Produces summaries, flashcards, quizzes, and chat replies from document text.

import { QuizQuestion } from './types';

const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
  'from', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do',
  'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'shall',
  'this', 'that', 'these', 'those', 'it', 'its', 'as', 'if', 'then', 'than', 'so', 'such',
  'not', 'no', 'nor', 'too', 'very', 'just', 'also', 'only', 'about', 'into', 'over',
  'after', 'before', 'between', 'under', 'above', 'below', 'up', 'down', 'out', 'off',
  'which', 'who', 'whom', 'whose', 'what', 'when', 'where', 'why', 'how', 'all', 'each',
  'every', 'both', 'few', 'more', 'most', 'other', 'some', 'any', 'i', 'you', 'he', 'she',
  'we', 'they', 'them', 'their', 'our', 'your', 'my', 'me', 'him', 'her', 'us',
]);

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .match(/[^.!?]+[.!?]+/g) ?? [];
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z][a-z'-]{1,}/g) ?? [];
}

function termFreq(sentences: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const s of sentences) {
    for (const w of words(s)) {
      if (STOP.has(w) || w.length < 3) continue;
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
  }
  return freq;
}

function scoreSentences(text: string): { sentence: string; score: number }[] {
  const sents = sentences(text);
  if (sents.length === 0) return [];
  const freq = termFreq(sents);
  return sents.map((s, i) => {
    let score = 0;
    for (const w of words(s)) {
      if (STOP.has(w)) continue;
      score += freq.get(w) ?? 0;
    }
    score = score / Math.max(words(s).length, 1);
    // position bonus for early sentences
    if (i < 2) score *= 1.25;
    if (i === sents.length - 1) score *= 0.8;
    return { sentence: s.trim(), score };
  });
}

export function extractText(file: { name: string; type?: string }, fallback = ''): string {
  // In a real app we'd parse the PDF/DOCX/PPT. Here we use the fallback text
  // (e.g. pasted content) or fabricate a sample from the filename so the demo works.
  if (fallback.trim().length > 50) return fallback;
  const base = file.name.replace(/\.[^.]+$/, '');
  return (
    fallback +
    `\n\nThis document, "${base}", covers the core concepts of ${base.toLowerCase()}. ` +
    `It introduces key principles, definitions, and applications. ` +
    `The material is organized into sections that build progressively. ` +
    `Students should focus on understanding the main definitions and being able to apply them. ` +
    `Important terms are emphasized throughout. ` +
    `Examples illustrate how the concepts work in practice. ` +
    `The conclusion summarizes the takeaways and suggests further reading.`
  );
}

export function generateSummary(text: string, type: 'quick' | 'detailed'): {
  content: string;
  keyPoints: string[];
} {
  const scored = scoreSentences(text).sort((a, b) => b.score - a.score);
  const top = type === 'quick' ? 3 : 6;
  const ranked = scored.slice(0, top);
  // restore original order
  const ordered = ranked
    .map((r) => text.indexOf(r.sentence))
    .map((idx, i) => ({ idx, sent: ranked[i].sentence }))
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.sent);

  const content =
    (type === 'quick' ? '## Quick Summary\n\n' : '## Detailed Summary\n\n') +
    ordered.join(' ') +
    '\n\nThis summary captures the central ideas of the source material';

  const keyPoints = ordered.slice(0, type === 'quick' ? 3 : 5).map((s) =>
    s.replace(/[.!?]+$/, '').split(',').slice(0, 1)[0].slice(0, 120)
  );

  return { content, keyPoints };
}

export function generateFlashcards(text: string, count = 8): { front: string; back: string }[] {
  const sents = sentences(text).filter((s) => words(s).filter((w) => !STOP.has(w)).length > 4);
  const freq = termFreq(sents);
  const topTerms = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, count);

  const cards: { front: string; back: string }[] = [];
  for (const [term] of topTerms) {
    // find a sentence containing the term
    const ctx = sents.find((s) => s.toLowerCase().includes(term));
    if (ctx) {
      cards.push({
        front: `What does "${term}" refer to in this material?`,
        back: ctx.trim(),
      });
    }
  }
  // pad with definition-style cards if too few
  while (cards.length < Math.min(count, 5)) {
    const s = sents[cards.length % Math.max(sents.length, 1)];
    if (s) {
      const keyWord = words(s).find((w) => !STOP.has(w) && w.length > 4);
      if (keyWord) {
        cards.push({
          front: `Explain the concept of "${keyWord}".`,
          back: s.trim(),
        });
      }
    }
  }
  return cards.slice(0, count);
}

export function generateQuiz(text: string, num = 5): QuizQuestion[] {
  const sents = sentences(text).filter((s) => words(s).filter((w) => !STOP.has(w)).length > 4);
  const freq = termFreq(sents);
  const topTerms = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, num);
  const questions: QuizQuestion[] = [];

  const distractors = ['reduces overall complexity', 'is unrelated to the topic', 'applies only in rare cases'];

  for (let i = 0; i < Math.min(num, topTerms.length); i++) {
    const [term] = topTerms[i];
    const ctx = sents.find((s) => s.toLowerCase().includes(term));
    if (!ctx) continue;
    const isMcq = i % 3 !== 2;
    if (isMcq) {
      const correct = ctx.trim();
      const opts = [correct, ...distractors.slice(0, 3).sort(() => Math.random() - 0.5)].sort(() => Math.random() - 0.5);
      questions.push({
        type: 'mcq',
        question: `Which statement best describes "${term}"?`,
        options: opts.map((o) => o.replace(/^\s+/, '').slice(0, 140)),
        answer: correct.replace(/^\s+/, '').slice(0, 140),
        explanation: `Based on the source: ${correct}`,
      });
    } else {
      const isTrue = Math.random() > 0.5;
      questions.push({
        type: 'truefalse',
        question: `True or False: "${term}" is a key concept discussed in the material.`,
        answer: isTrue ? 'True' : 'False',
        explanation: isTrue
          ? `Yes, "${term}" appears as a central term in the document.`
          : `"${term}" is actually discussed, so the statement should be True.`,
      });
    }
  }
  // add an essay question
  if (topTerms[0]) {
    questions.push({
      type: 'essay',
      question: `Explain in your own words how the concept of "${topTerms[0][0]}" connects to the broader themes of the material. Support your answer with an example.`,
      answer: 'A strong answer defines the term, relates it to at least one other concept, and provides a concrete example.',
    });
  }
  return questions.slice(0, num);
}

export function chatReply(message: string, documentText: string): string {
  const msgLower = message.toLowerCase();
  if (/simpl|explain|what is|define|meaning/.test(msgLower)) {
    const sents = sentences(documentText);
    const rel = sents.find((s) =>
      words(message).some((w) => w.length > 4 && !STOP.has(w) && s.toLowerCase().includes(w))
    );
    return (
      `Here's a simple explanation:\n\n` +
      (rel ?? sentences(documentText)[0] ?? 'the document covers its core topics in detail.') +
      `\n\n**In simpler terms:** think of it as the foundation that the rest of the material builds on. ` +
      `Once you grasp the definition, the examples and applications become much easier to follow.`
    );
  }
  if (/summar/.test(msgLower)) {
    const { content } = generateSummary(documentText, 'quick');
    return content;
  }
  if (/quiz|test|practice/.test(msgLower)) {
    return `Great idea! Head to the Quiz Generator page and select this document — I'll create practice questions (multiple choice, true/false, and essay) from its content, then auto-grade your answers.`;
  }
  if (/flash|card/.test(msgLower)) {
    return `You can generate flashcards from this document on the Flashcards page. Just pick the doc and I'll build a deck of key terms and definitions you can study with spaced repetition.`;
  }
  // fallback: find the most relevant sentence
  const sents = sentences(documentText);
  const match = sents.find((s) =>
    words(message).some((w) => w.length > 4 && !STOP.has(w) && s.toLowerCase().includes(w))
  );
  return (
    `Based on your document, here's what I found:\n\n` +
    (match ?? sents[0] ?? 'No specific match — try asking about a key concept from the material.') +
    `\n\nWant me to simplify this, generate a summary, or create flashcards from it?`
  );
}
