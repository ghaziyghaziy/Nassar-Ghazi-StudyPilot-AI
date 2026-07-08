import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { Logo, Avatar } from './ui';

const links = [
  { to: '/app', label: 'Dashboard' },
  { to: '/app/courses', label: 'Courses' },
  { to: '/app/documents', label: 'Documents' },
  { to: '/app/tutor', label: 'AI Tutor' },
  { to: '/app/summaries', label: 'Summaries' },
  { to: '/app/flashcards', label: 'Flashcards' },
  { to: '/app/quizzes', label: 'Quizzes' },
  { to: '/app/planner', label: 'Planner' },
  { to: '/app/contracts', label: 'Contracts' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, subscription, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const isAdmin = profile?.role === 'admin';

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const planLabel = subscription?.plan ?? 'free';

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <Link to="/app"><Logo size="sm" /></Link>
        </div>
        <nav className="flex flex-col gap-0.5 p-3">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/app'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          <div className="my-2 border-t border-slate-200" />
          <NavLink
            to="/app/subscription"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            Subscription
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              Admin Dashboard
            </NavLink>
          )}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <Avatar name={profile?.full_name ?? profile?.email ?? ''} url={profile?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {profile?.full_name ?? 'Student'}
              </p>
              <p className="truncate text-xs capitalize text-slate-500">{planLabel} plan</p>
            </div>
            <button onClick={handleSignOut} title="Sign out" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur lg:px-8">
          <button
            onClick={() => setOpen(true)}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="hidden flex-1 lg:block" />
          <div className="flex items-center gap-3">
            {planLabel === 'free' && (
              <Link to="/app/subscription" className="btn-primary text-xs">
                Upgrade Plan
              </Link>
            )}
          </div>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
