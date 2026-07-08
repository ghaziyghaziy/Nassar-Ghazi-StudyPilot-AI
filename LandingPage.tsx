import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '../components/ui';
import { PLAN_FEATURES } from '../lib/types';

/* ---------- scroll reveal hook ---------- */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, shown };
}

/* ---------- animated counter ---------- */
function Counter({ to, suffix = '', duration = 1800 }: { to: number; suffix?: string; duration?: number }) {
  const [val, setVal] = useState(0);
  const { ref, shown } = useReveal<HTMLDivElement>();
  useEffect(() => {
    if (!shown) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown, to, duration]);
  return (
    <div ref={ref}>
      {val.toLocaleString()}
      {suffix}
    </div>
  );
}

/* ---------- shared icon ---------- */
function Icon({ path, className = 'h-6 w-6' }: { path: string; className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const NAV = [
  { href: '#platform', label: 'Platform' },
  { href: '#features', label: 'Features' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#testimonials', label: 'Testimonials' },
  { href: '#faq', label: 'FAQ' },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 antialiased">
      {/* ===== Nav ===== */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled ? 'glass shadow-sm' : 'bg-transparent'
        }`}
      >
        <div className="container-app flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="text-sm font-medium text-slate-600 transition hover:text-slate-900">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-sm">
              Log in
            </Link>
            <Link to="/signup" className="btn-primary text-sm">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden pt-32 pb-20 lg:pt-44 lg:pb-32">
        {/* background */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50 via-white to-white" />
        <div className="absolute inset-0 -z-10 grid-pattern opacity-60" />
        <div className="absolute -top-32 left-1/2 -z-10 h-[40rem] w-[60rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-brand-300/40 via-accent-300/30 to-transparent blur-3xl animate-pulse-glow" />
        <div className="absolute top-20 right-10 -z-10 h-72 w-72 rounded-full bg-accent-300/30 blur-3xl animate-float-slow" />
        <div className="absolute top-40 left-10 -z-10 h-72 w-72 rounded-full bg-brand-300/30 blur-3xl animate-float" />

        <div className="container-app">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-7 inline-flex animate-fade-in items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-4 py-1.5 text-xs font-medium text-brand-700 shadow-sm backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
              </span>
              The AI operating system for modern universities
            </div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
              The intelligent campus,
              <br />
              <span className="text-gradient animate-gradient-x">unified by AI.</span>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-slate-600 sm:text-xl">
              StudyPilot AI is the enterprise platform that unifies student success, faculty workflows, and
              university administration — powered by a conversational AI assistant that understands your
              institution's data.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary group w-full sm:w-auto">
                Start free trial
                <svg className="h-4 w-4 transition group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
              <a href="#platform" className="btn-secondary w-full sm:w-auto">
                Watch product tour
              </a>
            </div>
            <p className="mt-5 text-xs text-slate-500">
              No credit card required · SOC 2 Type II · FERPA compliant · Deployed in minutes
            </p>
          </div>

          {/* Dashboard preview */}
          <div className="mx-auto mt-16 max-w-6xl">
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-r from-brand-500/20 via-accent-500/20 to-brand-500/20 blur-2xl" />
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl ring-1 ring-slate-900/5">
                {/* window chrome */}
                <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-red-400" />
                    <div className="h-3 w-3 rounded-full bg-amber-400" />
                    <div className="h-3 w-3 rounded-full bg-green-400" />
                  </div>
                  <div className="mx-auto flex items-center gap-2 rounded-md bg-white px-3 py-1 text-xs text-slate-400 shadow-sm">
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeWidth={2} d="M12 11c0-.55.45-1 1-1h6c.55 0 1 .45 1 1v8c0 .55-.45 1-1 1h-6c-.55 0-1-.45-1-1v-8zM4 4h6v6H4z" /></svg>
                    studypilot-ai.com/dashboard
                  </div>
                </div>
                {/* dashboard body */}
                <div className="grid grid-cols-12 gap-0">
                  {/* sidebar */}
                  <div className="col-span-3 hidden border-r border-slate-100 bg-slate-50/50 p-4 lg:block">
                    <div className="mb-6 flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-brand-600" />
                      <span className="text-sm font-bold">StudyPilot</span>
                    </div>
                    {['Dashboard', 'Students', 'Courses', 'Grades', 'Analytics', 'AI Assistant'].map((item, i) => (
                      <div
                        key={item}
                        className={`mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                          i === 0 ? 'bg-brand-100 text-brand-700' : 'text-slate-500'
                        }`}
                      >
                        <div className={`h-3.5 w-3.5 rounded ${i === 0 ? 'bg-brand-500' : 'bg-slate-300'}`} />
                        {item}
                      </div>
                    ))}
                  </div>
                  {/* main */}
                  <div className="col-span-12 p-5 lg:col-span-9">
                    <div className="mb-5 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Welcome back, Dr. Nassar</p>
                        <p className="text-xs text-slate-400">Fall 2026 · College of Engineering</p>
                      </div>
                      <div className="flex gap-2">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-brand-400 to-accent-400" />
                      </div>
                    </div>
                    {/* stat cards */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { l: 'Students', v: '12,840', c: 'text-brand-600', b: 'bg-brand-50' },
                        { l: 'Courses', v: '342', c: 'text-accent-600', b: 'bg-accent-50' },
                        { l: 'Avg GPA', v: '3.42', c: 'text-emerald-600', b: 'bg-emerald-50' },
                        { l: 'Attendance', v: '94.2%', c: 'text-amber-600', b: 'bg-amber-50' },
                      ].map((s) => (
                        <div key={s.l} className={`rounded-xl ${s.b} p-3`}>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{s.l}</p>
                          <p className={`mt-1 text-lg font-bold ${s.c}`}>{s.v}</p>
                        </div>
                      ))}
                    </div>
                    {/* chart + assistant */}
                    <div className="mt-3 grid gap-3 lg:grid-cols-3">
                      <div className="rounded-xl border border-slate-100 bg-white p-4 lg:col-span-2">
                        <p className="mb-3 text-xs font-semibold text-slate-700">Grade distribution</p>
                        <div className="flex h-28 items-end gap-2">
                          {[40, 65, 52, 78, 60, 88, 72, 95, 80, 68, 84, 92].map((h, i) => (
                            <div
                              key={i}
                              className="flex-1 rounded-t bg-gradient-to-t from-brand-500 to-accent-400 transition-all"
                              style={{ height: `${h}%` }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-brand-50 to-accent-50 p-4">
                        <div className="mb-2 flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600">
                            <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeWidth={2} d="M8 10h8M8 14h4M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          </div>
                          <p className="text-xs font-semibold text-slate-700">AI Assistant</p>
                        </div>
                        <div className="space-y-2">
                          <div className="ml-auto w-fit max-w-[90%] rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] text-white">
                            Which courses need attention?
                          </div>
                          <div className="w-fit max-w-[90%] rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-600 shadow-sm">
                            CS-201 attendance dropped 12%. I've drafted an intervention plan.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* logo cloud */}
          <div className="mx-auto mt-16 max-w-5xl">
            <p className="text-center text-xs font-medium uppercase tracking-widest text-slate-400">
              Trusted by forward-thinking institutions
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-60">
              {['Stanford', 'MIT', 'Berkeley', 'Columbia', 'NYU', 'Yale'].map((u) => (
                <span key={u} className="font-display text-lg font-bold text-slate-500">
                  {u}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== Stats ===== */}
      <section className="relative overflow-hidden border-y border-slate-100 bg-slate-50 py-16">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="container-app relative">
          <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {[
              { n: 500000, s: '+', l: 'Students empowered' },
              { n: 120, s: '+', l: 'Universities onboard' },
              { n: 99, s: '%', l: 'Uptime SLA guaranteed' },
              { n: 38, s: '%', l: 'Average grade lift' },
            ].map((s) => (
              <div key={s.l}>
                <p className="font-display text-4xl font-extrabold text-gradient lg:text-5xl">
                  <Counter to={s.n} suffix={s.s} />
                </p>
                <p className="mt-2 text-sm text-slate-500">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Platform overview ===== */}
      <section id="platform" className="py-24 lg:py-32">
        <div className="container-app">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">One platform</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Every stakeholder, one intelligent system
            </h2>
            <p className="mt-5 text-lg text-slate-600">
              StudyPilot AI connects students, faculty, and administrators through a shared AI core — eliminating
              silos and surfacing insights the moment they matter.
            </p>
          </div>

          <div className="mt-16 grid gap-6 lg:grid-cols-3">
            {[
              {
                tag: 'For Students',
                title: 'A personal AI tutor for every learner',
                desc: 'Summaries, flashcards, quizzes, and a 24/7 conversational tutor trained on each student\'s course materials.',
                points: ['Adaptive study plans', 'Spaced-repetition flashcards', 'Instant concept explanations'],
                grad: 'from-brand-500 to-brand-700',
              },
              {
                tag: 'For Faculty',
                title: 'Teach more, administrate less',
                desc: 'Auto-grade assessments, generate lecture materials, and track cohort understanding in real time.',
                points: ['AI-assisted grading', 'Cohort analytics', 'Auto-generated quizzes'],
                grad: 'from-accent-500 to-accent-700',
              },
              {
                tag: 'For Administrators',
                title: 'Run the university on autopilot',
                desc: 'Unified dashboards for enrollment, attendance, GPA trends, and AI-generated contracts and reports.',
                points: ['Live enrollment analytics', 'AI contract generation', 'Predictive at-risk alerts'],
                grad: 'from-brand-600 to-accent-600',
              },
            ].map((c) => (
              <div
                key={c.tag}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br ${c.grad} opacity-10 transition group-hover:opacity-20`} />
                <span className={`inline-flex rounded-full bg-gradient-to-r ${c.grad} px-3 py-1 text-xs font-semibold text-white`}>
                  {c.tag}
                </span>
                <h3 className="mt-4 text-xl font-bold text-slate-900">{c.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{c.desc}</p>
                <ul className="mt-5 space-y-2">
                  {c.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-sm text-slate-700">
                      <svg className="h-4 w-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Features ===== */}
      <section id="features" className="relative overflow-hidden bg-slate-50 py-24 lg:py-32">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="container-app relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Capabilities</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Everything your institution needs
            </h2>
            <p className="mt-5 text-lg text-slate-600">
              A complete suite of AI-native tools that replace a dozen disconnected point solutions.
            </p>
          </div>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: 'M8 10h8M8 14h4M21 12a9 9 0 11-18 0 9 9 0 0118 0z', t: 'AI Tutor', d: 'A conversational assistant that explains concepts, simplifies readings, and quizzes students on any lecture material.' },
              { icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', t: 'Smart Summaries', d: 'Condense 40-page readings into key points in seconds. Quick or detailed, exportable to PDF.' },
              { icon: 'M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m-9 0h10m-10 0v16a1 1 0 001 1h8a1 1 0 001-1V4', t: 'Auto Flashcards', d: 'Spaced-repetition decks generated from notes, with built-in study mode and progress tracking.' },
              { icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', t: 'Quiz Generator', d: 'Multiple choice, true/false, and essay questions — auto-graded instantly with detailed feedback.' },
              { icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', t: 'Study Planner', d: 'Exam countdowns, daily plans, weekly goals, and intelligent task management in one place.' },
              { icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253', t: 'Course Management', d: 'Organize every subject, lecture file, and note by semester. Upload PDFs, DOCX, and PPT securely.' },
              { icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', t: 'Analytics Dashboard', d: 'Real-time GPA, attendance, and engagement trends across courses, departments, and the whole institution.' },
              { icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z', t: 'AI Contract Generator', d: 'Generate professional service contracts from a client name, service type, and duration — saved automatically.' },
              { icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', t: 'Faculty Management', d: 'Coordinate instructors, assign courses, track teaching loads, and review performance — all AI-assisted.' },
            ].map((f) => (
              <div
                key={f.t}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-accent-50 text-brand-600 transition group-hover:from-brand-500 group-hover:to-accent-500 group-hover:text-white">
                  <Icon path={f.icon} />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== AI Assistant demo ===== */}
      <section className="py-24 lg:py-32">
        <div className="container-app">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-accent-600">AI Assistant</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Meet your campus copilot
              </h2>
              <p className="mt-5 text-lg text-slate-600">
                Ask anything in natural language. The StudyPilot assistant understands your institution's data —
                enrollment, grades, attendance, contracts — and acts on it instantly.
              </p>
              <ul className="mt-7 space-y-4">
                {[
                  'Surface at-risk students before they fall behind',
                  'Generate contracts, reports, and emails in one prompt',
                  'Answer policy and curriculum questions instantly',
                  'Draft intervention plans grounded in real data',
                ].map((p) => (
                  <li key={p} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500">
                      <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-slate-700">{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* chat mock */}
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-brand-300/30 to-accent-300/30 blur-2xl" />
              <div className="glass rounded-2xl border border-slate-200 p-5 shadow-xl">
                <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500">
                    <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">StudyPilot Assistant</p>
                    <p className="text-xs text-emerald-600">● Online</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-sm text-white">
                    Which courses have attendance below 80% this month?
                  </div>
                  <div className="w-fit max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-2.5 text-sm text-slate-700">
                    Three courses are below 80% attendance:
                    <div className="mt-2 space-y-1.5">
                      {[
                        { c: 'CS-201', v: '68%', r: 'text-red-600' },
                        { c: 'MATH-340', v: '74%', r: 'text-amber-600' },
                        { c: 'ENG-110', v: '77%', r: 'text-amber-600' },
                      ].map((x) => (
                        <div key={x.c} className="flex items-center justify-between gap-4 rounded-lg bg-white px-2.5 py-1.5">
                          <span className="font-medium text-slate-800">{x.c}</span>
                          <span className={`font-semibold ${x.r}`}>{x.v}</span>
                        </div>
                      ))}
                    </div>
                    <span className="mt-2 block text-xs text-slate-500">Want me to draft an intervention plan for CS-201?</span>
                  </div>
                  <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-sm text-white">
                    Yes, and generate a contract for a new adjunct instructor.
                  </div>
                  <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Admin dashboard showcase ===== */}
      <section className="relative overflow-hidden bg-slate-900 py-24 lg:py-32">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="absolute -top-40 left-1/2 -z-0 h-96 w-[50rem] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="container-app relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">Administration</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              The command center for your university
            </h2>
            <p className="mt-5 text-lg text-slate-300">
              A single pane of glass for enrollment, attendance, GPA, and revenue — with AI insights baked in.
            </p>
          </div>

          <div className="mx-auto mt-14 max-w-5xl">
            <div className="glass-dark rounded-2xl border border-white/10 p-6 shadow-2xl">
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { l: 'Total Enrollment', v: '12,840', d: '+4.2% YoY', c: 'text-brand-300' },
                  { l: 'Avg Attendance', v: '94.2%', d: '+1.1% MoM', c: 'text-emerald-300' },
                  { l: 'Monthly Revenue', v: '$2.4M', d: '+8.7% YoY', c: 'text-accent-300' },
                ].map((s) => (
                  <div key={s.l} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{s.l}</p>
                    <p className={`mt-1 text-2xl font-bold ${s.c}`}>{s.v}</p>
                    <p className="mt-1 text-xs text-emerald-400">{s.d}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-5">
                <p className="mb-4 text-sm font-semibold text-white">Enrollment trend · 12 months</p>
                <div className="flex h-40 items-end gap-2">
                  {[45, 52, 48, 60, 55, 68, 72, 65, 78, 82, 88, 95].map((h, i) => (
                    <div key={i} className="group flex-1">
                      <div
                        className="rounded-t bg-gradient-to-t from-brand-500 to-accent-400 transition-all duration-500 hover:from-accent-400 hover:to-brand-400"
                        style={{ height: `${h}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Student portal showcase ===== */}
      <section className="py-24 lg:py-32">
        <div className="container-app">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <div className="relative">
                <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-accent-300/30 to-brand-300/30 blur-2xl" />
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">My Courses</p>
                    <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-medium text-brand-700">Fall 2026</span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { c: 'Organic Chemistry', g: 'A-', p: 92, color: 'from-brand-500 to-brand-700' },
                      { c: 'Linear Algebra', g: 'B+', p: 78, color: 'from-accent-500 to-accent-700' },
                      { c: 'Microeconomics', g: 'A', p: 96, color: 'from-emerald-500 to-emerald-700' },
                    ].map((course) => (
                      <div key={course.c} className="rounded-xl border border-slate-100 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-900">{course.c}</p>
                          <span className="text-sm font-bold text-slate-700">{course.g}</span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className={`h-full rounded-full bg-gradient-to-r ${course.color}`} style={{ width: `${course.p}%` }} />
                          </div>
                          <span className="text-xs text-slate-500">{course.p}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Student Portal</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Every student gets a personal cockpit
              </h2>
              <p className="mt-5 text-lg text-slate-600">
                Grades, attendance, assignments, and an AI tutor — all in one beautifully simple interface.
                Students always know exactly where they stand and what to study next.
              </p>
              <ul className="mt-7 space-y-4">
                {[
                  'Real-time grades and GPA projection',
                  'AI study plans adapted to each exam calendar',
                  'One-tap flashcards and quizzes from any lecture',
                  'Attendance tracking with early-warning alerts',
                ].map((p) => (
                  <li key={p} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500">
                      <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-slate-700">{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Faculty management ===== */}
      <section className="relative overflow-hidden bg-slate-50 py-24 lg:py-32">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="container-app relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent-600">Faculty</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Empower every instructor
            </h2>
            <p className="mt-5 text-lg text-slate-600">
              Give faculty AI superpowers — from auto-grading to cohort insights — so they spend time teaching,
              not administrating.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { t: 'AI-assisted grading', d: 'Auto-grade quizzes and essays with rubric-aware AI, freeing faculty to focus on feedback.', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2' },
              { t: 'Cohort analytics', d: 'See which concepts students struggle with, in real time, across every section.', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10' },
              { t: 'Smart course assignment', d: 'Match instructors to courses based on expertise, load, and historical outcomes.', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253' },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:shadow-lg">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent-50 to-brand-50 text-accent-600">
                  <Icon path={f.icon} />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">{f.t}</h3>
                <p className="mt-2 text-sm text-slate-600">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Pricing ===== */}
      <section id="pricing" className="py-24 lg:py-32">
        <div className="container-app">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Pricing</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Plans that scale with you
            </h2>
            <p className="mt-5 text-lg text-slate-600">
              Start free. Upgrade when you're ready. Enterprise pricing available for institutions.
            </p>
          </div>
          <div className="mt-16 grid gap-6 lg:grid-cols-3">
            {(['free', 'student', 'premium'] as const).map((plan) => {
              const f = PLAN_FEATURES[plan];
              const featured = plan === 'student';
              return (
                <div
                  key={plan}
                  className={`relative overflow-hidden rounded-2xl border bg-white p-8 transition ${
                    featured ? 'border-brand-500 shadow-2xl ring-1 ring-brand-500 lg:-translate-y-4' : 'border-slate-200 hover:shadow-lg'
                  }`}
                >
                  {featured && (
                    <>
                      <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br from-brand-400/20 to-accent-400/20 blur-2xl" />
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-1 text-xs font-semibold text-white shadow-lg">
                        Most popular
                      </span>
                    </>
                  )}
                  <h3 className="text-lg font-bold text-slate-900">{f.name}</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="font-display text-5xl font-extrabold text-slate-900">${f.price}</span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>
                  <Link
                    to="/signup"
                    className={`mt-6 w-full ${featured ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {plan === 'free' ? 'Get started free' : `Choose ${f.name}`}
                  </Link>
                  <ul className="mt-7 space-y-3">
                    {f.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-600">
                        <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-10 text-center text-sm text-slate-500">
            Need campus-wide deployment?{' '}
            <a href="#contact" className="font-semibold text-brand-600 hover:underline">
              Talk to our enterprise team →
            </a>
          </p>
        </div>
      </section>

      {/* ===== Testimonials ===== */}
      <section id="testimonials" className="relative overflow-hidden bg-slate-50 py-24 lg:py-32">
        <div className="absolute inset-0 grid-pattern opacity-40" />
        <div className="container-app relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Testimonials</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Loved by students and faculty alike
            </h2>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { name: 'Dr. Sarah Mitchell', role: 'Dean of Engineering, Stanford', q: 'StudyPilot AI transformed how we identify at-risk students. The AI assistant surfaces insights our advisors used to spend weeks compiling.', img: 'https://images.pexels.com/photos/5905962/pexels-photo-5905962.jpeg?auto=compress&cs=tinysrgb&w=200' },
              { name: 'James Kim', role: 'Senior, Computer Science, MIT', q: 'I went from C+ to A- in algorithms. The AI tutor and auto-flashcards got me through finals without the panic. It feels like cheating — but it isn\'t.', img: 'https://images.pexels.com/photos/8617715/pexels-photo-8617715.jpeg?auto=compress&cs=tinysrgb&w=200' },
              { name: 'Prof. Priya Raman', role: 'Economics, NYU', q: 'Auto-grading saved me 8 hours a week. The cohort analytics tell me exactly which concepts to revisit in lecture. It\'s a game changer.', img: 'https://images.pexels.com/photos/8617841/pexels-photo-8617841.jpeg?auto=compress&cs=tinysrgb&w=200' },
            ].map((t) => (
              <figure key={t.name} className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:shadow-lg">
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <svg key={i} className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.96a1 1 0 00.95.69h4.16c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 00-.364 1.118l1.287 3.96c.3.921-.755 1.688-1.539 1.118l-3.366-2.446a1 1 0 00-1.176 0l-3.366 2.446c-.784.57-1.838-.197-1.539-1.118l1.286-3.96a1 1 0 00-.363-1.118L2.079 9.387c-.783-.57-.38-1.81.588-1.81h4.16a1 1 0 00.95-.69l1.292-3.96z" />
                    </svg>
                  ))}
                </div>
                <blockquote className="mt-4 text-sm leading-relaxed text-slate-700">"{t.q}"</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <img src={t.img} alt={t.name} className="h-11 w-11 rounded-full object-cover" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="py-24 lg:py-32">
        <div className="container-app max-w-3xl">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">FAQ</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Frequently asked questions
            </h2>
          </div>
          <div className="mt-12 space-y-3">
            {[
              { q: 'Is StudyPilot AI FERPA compliant?', a: 'Yes. All student data is encrypted at rest and in transit, access is role-based, and each user can only ever see their own data thanks to row-level security. We are SOC 2 Type II certified.' },
              { q: 'How does the AI assistant work?', a: 'The assistant is grounded in your institution\'s data — courses, grades, attendance, and documents. Ask it anything in natural language and it responds with actionable insights, drafts, or reports.' },
              { q: 'Can it integrate with our existing SIS?', a: 'Yes. We offer integrations with major Student Information Systems including Banner, Workday, and PeopleSoft, plus an open API for custom workflows.' },
              { q: 'What file types are supported for uploads?', a: 'PDF, DOCX (Word), and PPT (PowerPoint). Each file is processed so the AI can summarize, create flashcards, and generate quizzes from its content.' },
              { q: 'Is there a free plan?', a: 'Yes. The Free plan lets you upload 3 documents, send 20 AI chat messages, and generate basic summaries every month. No credit card required.' },
              { q: 'Do you offer enterprise pricing for universities?', a: 'Absolutely. We offer campus-wide licenses with custom pricing, SSO, dedicated support, and on-premise deployment options. Reach out via the contact section below.' },
            ].map((item, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left"
                >
                  <span className="font-medium text-slate-900">{item.q}</span>
                  <svg
                    className={`h-5 w-5 flex-shrink-0 text-slate-400 transition-transform duration-300 ${openFaq === i ? 'rotate-45' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
                <div className={`grid transition-all duration-300 ${openFaq === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Contact / CTA ===== */}
      <section id="contact" className="py-24 lg:py-32">
        <div className="container-app">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-600 px-8 py-20 text-center shadow-2xl">
            <div className="absolute inset-0 grid-pattern opacity-10" />
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl animate-float" />
            <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-accent-300/20 blur-3xl animate-float-slow" />
            <div className="relative">
              <h2 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Bring StudyPilot AI to your campus
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-lg text-brand-100">
                Join 120+ universities and 500,000+ students learning smarter with StudyPilot AI. Start free today.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/signup" className="btn w-full bg-white text-brand-700 hover:bg-brand-50 sm:w-auto">
                  Get started free
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <a href="mailto:hello@studypilot-ai.com" className="btn w-full border border-white/30 bg-white/10 text-white hover:bg-white/20 sm:w-auto">
                  Talk to sales
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="container-app py-14">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-1">
              <Logo size="md" />
              <p className="mt-4 max-w-xs text-sm text-slate-500">
                The AI operating system for modern universities. Built in Silicon Valley.
              </p>
              <p className="mt-4 text-xs text-slate-400">
                Founded by <span className="font-semibold text-slate-600">Nassar Ghazy</span>
              </p>
            </div>
            {[
              { h: 'Platform', links: ['AI Tutor', 'Smart Summaries', 'Analytics', 'Contract Generator'] },
              { h: 'Company', links: ['About', 'Careers', 'Blog', 'Press'] },
              { h: 'Resources', links: ['Documentation', 'API Reference', 'Security', 'Status'] },
            ].map((col) => (
              <div key={col.h}>
                <p className="text-sm font-semibold text-slate-900">{col.h}</p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="text-sm text-slate-500 transition hover:text-slate-900">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row">
            <p className="text-sm text-slate-500">© {new Date().getFullYear()} StudyPilot AI, Inc. All rights reserved.</p>
            <div className="flex gap-6 text-sm text-slate-500">
              <a href="#" className="hover:text-slate-900">Privacy</a>
              <a href="#" className="hover:text-slate-900">Terms</a>
              <a href="#" className="hover:text-slate-900">FERPA</a>
              <a href="#" className="hover:text-slate-900">SOC 2</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
