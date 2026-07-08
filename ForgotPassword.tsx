import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import AuthShell from './AuthShell';
import { Spinner } from '../../components/ui';
import { CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a secure link to set a new password.">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
      {sent ? (
        <div className="flex flex-col items-center text-center">
          <CheckCircle className="h-12 w-12 text-green-500" />
          <h3 className="mt-4 text-lg font-semibold text-slate-900">Check your email</h3>
          <p className="mt-1 text-sm text-slate-500">
            If an account exists for <span className="font-medium text-slate-700">{email}</span>, you'll
            receive a password reset link shortly.
          </p>
          <Link to="/login" className="btn-secondary mt-6 w-full">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Email address</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading && <Spinner className="h-4 w-4" />}
            Send reset link
          </button>
          <p className="mt-4 text-center text-sm text-slate-500">
            Remembered it? <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">Back to login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
