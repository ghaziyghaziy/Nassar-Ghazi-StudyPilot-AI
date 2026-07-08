import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui';

export default function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex min-h-screen">
      {/* Left brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-brand-600 p-10 lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-700 to-brand-500" />
        <div className="absolute -right-16 top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <Link to="/"><Logo dark /></Link>
        </div>
        <div className="relative">
          <h2 className="text-3xl font-bold text-white">Study smarter, not harder.</h2>
          <p className="mt-3 max-w-md text-brand-100">
            Join 50,000+ university students using AI to understand lectures, ace exams, and take
            control of their grades.
          </p>
          <div className="mt-8 flex gap-6 text-brand-100">
            <div><p className="text-2xl font-bold text-white">50K+</p><p className="text-sm">Students</p></div>
            <div><p className="text-2xl font-bold text-white">4.9/5</p><p className="text-sm">Rating</p></div>
            <div><p className="text-2xl font-bold text-white">1.2M+</p><p className="text-sm">Docs analyzed</p></div>
          </div>
        </div>
        <p className="relative text-xs text-brand-200">© {new Date().getFullYear()} StudyPilot AI</p>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-1 items-center justify-center bg-slate-50 px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Link to="/"><Logo /></Link>
          </div>
          <div className="card p-8">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
