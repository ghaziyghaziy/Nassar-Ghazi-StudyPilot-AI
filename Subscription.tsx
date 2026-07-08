import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { PLAN_FEATURES, Plan } from '../../lib/types';
import { Badge, Spinner } from '../../components/ui';
import { Check, Sparkles, TrendingUp, Crown } from 'lucide-react';

const PLAN_ICON: Record<Plan, typeof Check> = {
  free: Check,
  student: Sparkles,
  premium: Crown,
};

export default function Subscription() {
  const { subscription, refreshProfile } = useAuth();
  const currentPlan = subscription?.plan ?? 'free';
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleUpgrade(plan: Plan) {
    if (plan === currentPlan) return;
    setLoadingPlan(plan);
    setMessage(null);
    // In production this would create a Stripe Checkout session and redirect.
    // For demo, update the subscription record directly.
    if (plan === 'free') {
      await supabase.from('subscriptions').update({ plan: 'free', status: 'active' }).eq('user_id', subscription!.user_id);
    } else {
      // simulate checkout
      await new Promise((r) => setTimeout(r, 800));
      await supabase.from('subscriptions').update({
        plan,
        status: 'active',
        current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
      }).eq('user_id', subscription!.user_id);
    }
    await refreshProfile();
    setLoadingPlan(null);
    setMessage(plan === 'free' ? 'You are now on the Free plan.' : `Welcome to ${PLAN_FEATURES[plan].name}! Your plan is active.`);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Subscription</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your plan. Upgrade for unlimited AI features.</p>
      </div>

      {/* current plan */}
      <div className="card flex flex-col items-start justify-between p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500">Current plan</p>
          <div className="mt-1 flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900">{PLAN_FEATURES[currentPlan].name}</h2>
            <Badge color={currentPlan === 'premium' ? 'amber' : currentPlan === 'student' ? 'brand' : 'slate'}>
              {currentPlan === 'free' ? '$0/mo' : `$${PLAN_FEATURES[currentPlan].price}/mo`}
            </Badge>
          </div>
          {subscription?.current_period_end && currentPlan !== 'free' && (
            <p className="mt-1 text-xs text-slate-500">Renews on {new Date(subscription.current_period_end).toLocaleDateString()}</p>
          )}
        </div>
        {currentPlan !== 'free' && (
          <button onClick={() => handleUpgrade('free')} className="btn-secondary mt-4 sm:mt-0 text-sm">Cancel subscription</button>
        )}
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>
      )}

      {/* plans */}
      <div className="grid gap-6 lg:grid-cols-3">
        {(['free', 'student', 'premium'] as Plan[]).map((plan) => {
          const f = PLAN_FEATURES[plan];
          const Icon = PLAN_ICON[plan];
          const isCurrent = currentPlan === plan;
          const featured = plan === 'student';
          return (
            <div
              key={plan}
              className={`relative rounded-2xl border bg-white p-6 ${featured ? 'border-brand-500 shadow-lg ring-1 ring-brand-500' : 'border-slate-200'}`}
            >
              {featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">Most popular</span>
              )}
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${plan === 'premium' ? 'bg-amber-100 text-amber-600' : plan === 'student' ? 'bg-brand-100 text-brand-600' : 'bg-slate-100 text-slate-600'}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{f.name}</h3>
              </div>
              <div className="mt-4 flex items-baseline">
                <span className="text-4xl font-bold text-slate-900">${f.price}</span>
                <span className="text-sm text-slate-500">/month</span>
              </div>
              <ul className="mt-6 space-y-2.5">
                {f.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600" /> {feat}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleUpgrade(plan)}
                disabled={isCurrent || loadingPlan === plan}
                className={`mt-6 w-full ${isCurrent ? 'btn-secondary cursor-default' : featured ? 'btn-primary' : 'btn-secondary'} text-sm`}
              >
                {loadingPlan === plan ? <Spinner className="h-4 w-4" /> : isCurrent ? 'Current plan' : plan === 'free' ? 'Downgrade to Free' : `Upgrade to ${f.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
        <p className="text-xs text-slate-500">
          <TrendingUp className="mr-1 inline h-4 w-4 text-brand-600" />
          Payments are processed securely through Stripe. You can upgrade, downgrade, or cancel your
          subscription at any time. All plans are billed monthly.
        </p>
      </div>
    </div>
  );
}
