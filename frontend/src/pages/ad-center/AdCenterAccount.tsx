import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import adCenterApi from '../../services/adCenterApi';
import type { AdvertiserInput } from '../../services/adCenterApi';

export default function AdCenterAccount() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: account, isPending, isError, refetch } = useQuery({
    queryKey: ['ads-account'],
    queryFn: () => adCenterApi.getAccount(),
  });

  const [accountType, setAccountType] = useState<'business' | 'creator'>('business');
  const [displayName, setDisplayName] = useState('');
  const [category, setCategory] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [billingName, setBillingName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    if (account.account_type === 'creator') setAccountType('creator');
    const profile = account.advertiser;
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setCategory(profile.business_category ?? '');
      setContactEmail(profile.contact_email ?? '');
      setContactPhone(profile.contact_phone ?? '');
      setBillingName(profile.billing_name ?? '');
      setBillingAddress(profile.billing_address ?? '');
    }
  }, [account]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    const payload: AdvertiserInput = {
      account_type: accountType,
      display_name: displayName.trim(),
      business_category: category.trim(),
      contact_email: contactEmail.trim(),
      contact_phone: contactPhone.trim(),
      billing_name: billingName.trim(),
      billing_address: billingAddress.trim(),
    };
    setIsSaving(true);
    try {
      await adCenterApi.saveAdvertiser(payload);
      await queryClient.invalidateQueries({ queryKey: ['ads-account'] });
      toast.success('Advertiser profile saved');
      navigate('/ad-center');
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Failed to save advertiser profile';
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isPending) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <p className="text-text-muted">Loading Ad Center account...</p>
      </div>
    );
  }

  if (isError || !account) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <p className="text-sm text-text-muted mb-3">Unable to load account data.</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold">
          Retry
        </button>
      </div>
    );
  }

  const inputClass =
    'w-full px-3 py-2 rounded-lg border border-border-base bg-bg-base text-sm text-text-base focus:outline-none focus:border-primary';
  const labelClass = 'block text-sm font-medium text-text-base mb-1.5';

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-base">Advertiser Account Setup</h1>
          <p className="text-sm text-text-muted mt-1">
            Saving this upgrades your account to {accountType === 'business' ? 'a business' : 'a creator'} account and
            enables advertising.
          </p>
        </div>
        <button
          onClick={() => navigate('/ad-center')}
          className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
        >
          Back
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-500">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border-base bg-bg-card p-5">
        <div>
          <label className={labelClass}>Account type</label>
          <select
            value={accountType}
            onChange={(e) => setAccountType(e.target.value as 'business' | 'creator')}
            className={inputClass}
          >
            <option value="business">Business</option>
            <option value="creator">Creator</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Display name *</label>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={120}
            required
            placeholder="Your brand or display name"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Business category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
            <option value="">Select category</option>
            <option value="social">Social Media</option>
            <option value="ecommerce">E-commerce</option>
            <option value="local">Local Business</option>
            <option value="content">Content Creation</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Contact email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="business@example.com"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Contact phone</label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className={inputClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Billing name</label>
          <input value={billingName} onChange={(e) => setBillingName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Billing address</label>
          <textarea
            value={billingAddress}
            onChange={(e) => setBillingAddress(e.target.value)}
            rows={2}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="w-full px-6 py-3 rounded-lg bg-primary text-white font-semibold disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Save advertiser profile'}
        </button>
      </form>
    </div>
  );
}
