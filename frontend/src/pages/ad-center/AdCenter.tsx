import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import adCenterApi from '../../services/adCenterApi';

function money(cents: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    (cents || 0) / 100,
  );
}

export default function AdCenter() {
  const navigate = useNavigate();

  const { data: account, isPending, isError, refetch } = useQuery({
    queryKey: ['ads-account'],
    queryFn: () => adCenterApi.getAccount(),
  });

  const eligible = !!account?.ads_eligible;

  const [personalizedAds, setPersonalizedAds] = useState(() => localStorage.getItem('ad_pref_personalized') !== 'false');
  const [locationAds, setLocationAds] = useState(() => localStorage.getItem('ad_pref_location') !== 'false');

  useEffect(() => {
    localStorage.setItem('ad_pref_personalized', String(personalizedAds));
  }, [personalizedAds]);
  useEffect(() => {
    localStorage.setItem('ad_pref_location', String(locationAds));
  }, [locationAds]);

  const { data: summary } = useQuery({
    queryKey: ['ads-summary'],
    queryFn: () => adCenterApi.getSummary(),
    enabled: eligible,
  });

  if (isPending) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-text-muted">Loading Ad Center...</p>
      </div>
    );
  }

  if (isError || !account) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <h2 className="text-xl font-bold text-text-base mb-2">Ad Center</h2>
        <p className="text-sm text-text-muted mb-4">Unable to load your ad account.</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-base">Ad Center</h1>
          <p className="text-sm text-text-muted mt-1">
            Create campaigns, track performance and manage your advertising account.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/home')}
          className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
        >
          Back to app
        </button>
      </div>

      {!eligible ? (
        <div className="rounded-xl border border-border-base bg-bg-card p-6">
          <h2 className="text-lg font-semibold text-text-base">Business or Creator account required</h2>
          <p className="text-sm text-text-muted mt-1">
            Upgrade your account to a business or creator profile to start advertising on LocoLive.
          </p>
          <button
            onClick={() => navigate('/ad-center/account')}
            className="mt-4 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
          >
            Set up advertiser account
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="Active campaigns" value={summary?.active ?? 0} />
            <Stat label="Total campaigns" value={summary?.total ?? 0} />
            <Stat label="Total budget" value={money(summary?.budget_cents ?? 0)} />
            <Stat label="Total impressions" value={summary?.impressions ?? 0} />
          </div>

          <div className="rounded-xl border border-border-base bg-bg-card p-5 space-y-4">
            <div>
              <h3 className="font-semibold text-text-base">Ad preferences</h3>
              <p className="text-sm text-text-muted mt-1">Control how ads are personalized for you.</p>
            </div>
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm text-text-base">Personalized ads</span>
              <input
                type="checkbox"
                checked={personalizedAds}
                onChange={(e) => setPersonalizedAds(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm text-text-base">Use location for ads</span>
              <input
                type="checkbox"
                checked={locationAds}
                onChange={(e) => setLocationAds(e.target.checked)}
                className="h-4 w-4"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/ad-center/campaigns')}
              className="text-left rounded-xl border border-border-base bg-bg-card p-5 hover:border-primary transition-colors"
            >
              <h3 className="font-semibold text-text-base">Campaigns</h3>
              <p className="text-sm text-text-muted mt-1">
                Create campaigns, submit them for review, and pause or resume delivery.
              </p>
            </button>
            <button
              onClick={() => navigate('/ad-center/account')}
              className="text-left rounded-xl border border-border-base bg-bg-card p-5 hover:border-primary transition-colors"
            >
              <h3 className="font-semibold text-text-base">Account setup</h3>
              <p className="text-sm text-text-muted mt-1">
                {account.advertiser
                  ? `Advertiser: ${account.advertiser.display_name} (${account.advertiser.status})`
                  : 'Add your business details and billing information.'}
              </p>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border-base bg-bg-card p-4">
      <p className="text-[11px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className="text-xl font-bold text-text-base mt-1">{value}</p>
    </div>
  );
}
