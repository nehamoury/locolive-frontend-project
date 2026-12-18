import { useEffect, useState } from 'react';
import { Briefcase } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import adCenterApi from '../../services/adCenterApi';
import toast from 'react-hot-toast';

export default function AccountTypeSection() {
  const queryClient = useQueryClient();
  const { data: account, isPending, isError, refetch } = useQuery({
    queryKey: ['ads-account'],
    queryFn: () => adCenterApi.getAccount(),
  });

  const [selected, setSelected] = useState<'business' | 'creator'>('business');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account?.account_type === 'creator') setSelected('creator');
    if (account?.account_type === 'business') setSelected('business');
  }, [account]);

  const isPersonal = account?.account_type !== 'business' && account?.account_type !== 'creator';
  const changed = selected !== account?.account_type;

  const handleSave = async () => {
    setSaving(true);
    try {
      await adCenterApi.setAccountType(selected);
      await queryClient.invalidateQueries({ queryKey: ['ads-account'] });
      toast.success('Account type updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || 'Could not update account type');
    } finally {
      setSaving(false);
    }
  };

  if (isPending) {
    return <p className="text-text-muted">Loading account type...</p>;
  }

  if (isError || !account) {
    return (
      <div>
        <p className="text-sm text-text-muted mb-3">Unable to load your account type.</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold">Retry</button>
      </div>
    );
  }

  const options: Array<{ type: 'creator' | 'business'; title: string; description: string }> = [
    { type: 'creator', title: 'Creator', description: 'Best for public figures, content producers, artists and influencers.' },
    { type: 'business', title: 'Business', description: 'Best for retailers, local businesses, brands and service providers.' },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-text-base">Account type and tools</h2>
        <p className="text-[14px] text-text-muted font-bold">Choose the account type that fits you</p>
      </div>

      <div className="rounded-xl border border-border-base bg-bg-card p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-text-muted">Current account type</p>
            <p className="text-lg font-bold text-text-base capitalize">{account.account_type || 'personal'}</p>
          </div>
        </div>

        {isPersonal && (
          <div className="mb-4 p-4 rounded-lg bg-primary/10 border border-primary/20 text-sm text-text-base">
            Personal accounts cannot run ads. Switch to Creator or Business first, then set up your advertiser profile in Ad Center.
          </div>
        )}

        <div className="space-y-3">
          {options.map((option) => {
            const active = selected === option.type;
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => setSelected(option.type)}
                className={`w-full text-left rounded-xl border p-4 transition-colors ${
                  active ? 'border-primary bg-primary/5' : 'border-border-base bg-bg-base'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-text-base capitalize">{option.title}</p>
                    <p className="text-sm text-text-muted mt-1">{option.description}</p>
                  </div>
                  <span className={`w-4 h-4 rounded-full border-2 ${active ? 'border-primary bg-primary' : 'border-border-base'}`} />
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !changed}
          className="mt-4 w-full px-6 py-3 rounded-lg bg-primary text-white font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving...' : changed ? `Switch to ${selected}` : 'Current account type'}
        </button>
      </div>
    </div>
  );
}
