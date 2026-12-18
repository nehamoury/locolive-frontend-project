import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import adCenterApi from '../../services/adCenterApi';
import type {
  AdCampaign,
  AdCampaignInput,
  AdCampaignStatus,
  AdPlacementName,
} from '../../services/adCenterApi';

const TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'draft', label: 'Drafts' },
  { key: 'pending', label: 'Pending' },
  { key: 'active', label: 'Active' },
  { key: 'paused', label: 'Paused' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'archived', label: 'Archived' },
];

const PLACEMENTS: { key: AdPlacementName; label: string }[] = [
  { key: 'feed', label: 'Feed' },
  { key: 'reels', label: 'Reels' },
  { key: 'stories', label: 'Stories' },
  { key: 'profile_banner', label: 'Profile banner' },
];

const statusStyles: Record<AdCampaignStatus, string> = {
  draft: 'bg-bg-base text-text-muted border-border-base',
  pending: 'bg-purple-500/10 text-purple-500 border-purple-500/30',
  active: 'bg-green-500/10 text-green-500 border-green-500/30',
  paused: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
  rejected: 'bg-red-500/10 text-red-500 border-red-500/30',
  completed: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
  archived: 'bg-bg-base text-text-muted border-border-base',
};

function money(cents: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    (cents || 0) / 100,
  );
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
}

function isPaid(campaign: AdCampaign) {
  return campaign.payment_status === 'paid' || campaign.payment_status === 'partially_refunded';
}

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border-base bg-bg-base text-sm text-text-base focus:outline-none focus:border-primary';
const labelClass = 'block text-xs font-medium text-text-muted mb-1';

export default function AdCenterCampaigns() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: account, isPending: accountLoading } = useQuery({
    queryKey: ['ads-account'],
    queryFn: () => adCenterApi.getAccount(),
  });

  const eligible = !!account?.ads_eligible;

  const { data: page, isPending, isError, refetch } = useQuery({
    queryKey: ['ads-campaigns', tab],
    queryFn: () => adCenterApi.listCampaigns({ status: tab || undefined, page_size: 50 }),
    enabled: eligible,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['ads-campaigns'] });
    await queryClient.invalidateQueries({ queryKey: ['ads-summary'] });
  };

  const runAction = async (campaign: AdCampaign, action: 'submit' | 'pause' | 'resume' | 'archive') => {
    setBusyId(campaign.id);
    try {
      await adCenterApi.campaignAction(campaign.id, action);
      toast.success(`Campaign ${action} succeeded`);
      await refresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || `Failed to ${action} campaign`);
    } finally {
      setBusyId(null);
    }
  };

  if (accountLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <p className="text-text-muted">Loading...</p>
      </div>
    );
  }

  if (!eligible) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-4">
        <h1 className="text-2xl font-bold text-text-base">Campaigns</h1>
        <div className="rounded-xl border border-border-base bg-bg-card p-6">
          <p className="text-sm text-text-muted">
            A business or creator account is required to create and run ad campaigns.
          </p>
          <button
            onClick={() => navigate('/ad-center/account')}
            className="mt-4 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
          >
            Set up advertiser account
          </button>
        </div>
      </div>
    );
  }

  const campaigns = page?.items ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-text-base">Campaigns</h1>
          <p className="text-sm text-text-muted mt-1">Create campaigns and manage their delivery.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/ad-center')}
            className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
          >
            Back
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
          >
            New campaign
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              tab === item.key
                ? 'bg-primary/10 text-primary border-primary/40'
                : 'bg-bg-card text-text-muted border-border-base hover:text-text-base'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <p className="text-sm text-text-muted">Loading campaigns...</p>
      ) : isError ? (
        <div className="rounded-xl border border-border-base bg-bg-card p-6">
          <p className="text-sm text-text-muted mb-3">Unable to load campaigns.</p>
          <button onClick={() => refetch()} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold">
            Retry
          </button>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-border-base bg-bg-card p-8 text-center">
          <p className="text-sm text-text-muted">No campaigns yet. Create your first campaign.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <div key={campaign.id} className="rounded-xl border border-border-base bg-bg-card p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-text-base">{campaign.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border uppercase ${
                        statusStyles[campaign.status] ?? statusStyles.draft
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    {campaign.advertiser_name || 'No advertiser'} · {campaign.objective}
                  </p>
                  {campaign.rejection_reason && (
                    <p className="text-xs text-red-500 mt-1">Rejected: {campaign.rejection_reason}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <ActionButton label="Details" onClick={() => navigate(`/ad-center/campaigns/${campaign.id}`)} />
                  <ActionButton
                    label="Duplicate"
                    onClick={async () => {
                      try {
                        const detail = await adCenterApi.getCampaign(campaign.id);
                        const created = await adCenterApi.createCampaign({
                          name: `${detail.name} (copy)`,
                          advertiser_name: detail.advertiser_name,
                          objective: detail.objective,
                          budget_cents: detail.budget_cents,
                          daily_budget_cents: detail.daily_budget_cents,
                          start_at: detail.start_at,
                          end_at: detail.end_at,
                          daily_impression_cap: detail.daily_impression_cap,
                          frequency_cap_per_user: detail.frequency_cap_per_user,
                          targeting: detail.targeting,
                          creatives: detail.creatives.map((creative) => ({
                            kind: creative.kind,
                            post_id: creative.post_id,
                            reel_id: creative.reel_id,
                            headline: creative.headline,
                            caption: creative.caption,
                            cta_label: creative.cta_label,
                            destination_url: creative.destination_url,
                            media_url: creative.media_url,
                            placements: creative.placements.map((slot) => ({
                              placement: slot.placement,
                              weight: slot.weight,
                              enabled: slot.enabled,
                            })),
                          })),
                        });
                        navigate(`/ad-center/campaigns/${created.id}`);
                      } catch (err: any) {
                        alert(err?.response?.data?.error || err?.message || 'Could not duplicate campaign');
                      }
                    }}
                  />
                  {campaign.status === 'draft' && isPaid(campaign) && (
                    <ActionButton label="Submit" disabled={busyId === campaign.id} onClick={() => runAction(campaign, 'submit')} />
                  )}
                  {campaign.status === 'active' && (
                    <ActionButton label="Pause" disabled={busyId === campaign.id} onClick={() => runAction(campaign, 'pause')} />
                  )}
                  {campaign.status === 'paused' && (
                    <ActionButton label="Resume" disabled={busyId === campaign.id} onClick={() => runAction(campaign, 'resume')} />
                  )}
                  {['active', 'paused', 'rejected'].includes(campaign.status) && (
                    <ActionButton label="Archive" disabled={busyId === campaign.id} onClick={() => runAction(campaign, 'archive')} />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-xs">
                <Info label="Budget" value={money(campaign.budget_cents)} />
                <Info label="Spend" value={money(campaign.spend_cents)} />
                <Info label="Dates" value={`${formatDate(campaign.start_at)} → ${formatDate(campaign.end_at)}`} />
                <Info label="Payment" value={campaign.payment_status || 'unpaid'} />
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <CampaignFormModal
          onClose={() => setShowForm(false)}
          onCreated={async () => {
            setShowForm(false);
            await refresh();
          }}
        />
      )}
    </div>
  );
}

function ActionButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-border-base text-text-muted hover:text-text-base hover:bg-bg-base disabled:opacity-50"
    >
      {label}
    </button>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-text-muted">{label}</p>
      <p className="text-text-base font-medium mt-0.5">{value}</p>
    </div>
  );
}

function CampaignFormModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [advertiserName, setAdvertiserName] = useState('');
  const [objective, setObjective] = useState<'awareness' | 'traffic' | 'engagement'>('awareness');
  const [budget, setBudget] = useState('');
  const [dailyBudget, setDailyBudget] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [dailyCap, setDailyCap] = useState('');
  const [frequencyCap, setFrequencyCap] = useState('');
  const [targeting, setTargeting] = useState('{}');
  const [kind, setKind] = useState<'post' | 'reel' | 'image' | 'video'>('image');
  const [postId, setPostId] = useState('');
  const [reelId, setReelId] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [headline, setHeadline] = useState('');
  const [caption, setCaption] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Learn more');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [placements, setPlacements] = useState<Record<AdPlacementName, boolean>>({
    feed: true,
    reels: false,
    stories: false,
    profile_banner: false,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const togglePlacement = (key: AdPlacementName) => {
    setPlacements((current) => ({ ...current, [key]: !current[key] }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Campaign name is required.');
      return;
    }
    let parsedTargeting: Record<string, unknown> = {};
    try {
      const value = JSON.parse(targeting || '{}');
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('bad');
      parsedTargeting = value as Record<string, unknown>;
    } catch {
      setError('Targeting must be a JSON object, for example {"country":"IN"}.');
      return;
    }
    const selectedPlacements = PLACEMENTS.filter((item) => placements[item.key]).map((item) => ({
      placement: item.key,
      weight: 1,
      enabled: true,
    }));
    if (selectedPlacements.length === 0) {
      setError('Choose at least one placement.');
      return;
    }
    if (kind === 'post' && !postId.trim()) {
      setError('Post id is required for a post creative.');
      return;
    }
    if (kind === 'reel' && !reelId.trim()) {
      setError('Reel id is required for a reel creative.');
      return;
    }
    if ((kind === 'image' || kind === 'video') && !mediaUrl.trim()) {
      setError('Media URL is required for an image or video creative.');
      return;
    }

    const budgetNumber = Number(budget || 0);
    const dailyBudgetNumber = Number(dailyBudget || 0);
    const start = startAt ? new Date(startAt) : null;
    const end = endAt ? new Date(endAt) : null;

    const input: AdCampaignInput = {
      name: name.trim(),
      advertiser_name: advertiserName.trim(),
      objective,
      budget_cents: Math.round((Number.isFinite(budgetNumber) ? budgetNumber : 0) * 100),
      daily_budget_cents: Math.round((Number.isFinite(dailyBudgetNumber) ? dailyBudgetNumber : 0) * 100),
      start_at: start ? start.toISOString() : null,
      end_at: end ? end.toISOString() : null,
      daily_impression_cap: dailyCap ? Math.max(1, Number(dailyCap)) : null,
      frequency_cap_per_user: frequencyCap ? Math.max(1, Number(frequencyCap)) : null,
      targeting: parsedTargeting,
      creatives: [
        {
          kind,
          post_id: kind === 'post' ? postId.trim() : null,
          reel_id: kind === 'reel' ? reelId.trim() : null,
          headline: headline.trim(),
          caption: caption.trim(),
          cta_label: ctaLabel.trim(),
          destination_url: destinationUrl.trim(),
          media_url: mediaUrl.trim(),
          placements: selectedPlacements,
        },
      ],
    };

    setSaving(true);
    try {
      await adCenterApi.createCampaign(input);
      toast.success('Campaign created as draft');
      onCreated();
    } catch (err: any) {
      const message = err?.response?.data?.error || err?.message || 'Failed to create campaign';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-black/60" onClick={() => !saving && onClose()} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-2xl my-6 rounded-xl border border-border-base bg-bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-base">
          <div>
            <h2 className="text-base font-semibold text-text-base">New campaign</h2>
            <p className="text-[11px] text-text-muted mt-0.5">
              Saves as a draft. Submit it for approval when it is ready.
            </p>
          </div>
          <button type="button" onClick={() => !saving && onClose()} className="text-text-muted hover:text-text-base">
            ✕
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-500">{error}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Campaign name *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className={inputClass} placeholder="Diwali sale" />
            </div>
            <div>
              <label className={labelClass}>Advertiser name</label>
              <input value={advertiserName} onChange={(e) => setAdvertiserName(e.target.value)} maxLength={120} className={inputClass} placeholder="Brand name" />
            </div>
            <div>
              <label className={labelClass}>Objective</label>
              <select value={objective} onChange={(e) => setObjective(e.target.value as typeof objective)} className={inputClass}>
                <option value="awareness">Awareness</option>
                <option value="traffic">Traffic</option>
                <option value="engagement">Engagement</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Total budget (INR)</label>
              <input type="number" min="0" step="1" value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass} placeholder="1000" />
            </div>
            <div>
              <label className={labelClass}>Daily budget (INR)</label>
              <input type="number" min="0" step="1" value={dailyBudget} onChange={(e) => setDailyBudget(e.target.value)} className={inputClass} placeholder="200" />
            </div>
            <div>
              <label className={labelClass}>Start</label>
              <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>End</label>
              <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Daily impression cap</label>
              <input type="number" min="1" value={dailyCap} onChange={(e) => setDailyCap(e.target.value)} className={inputClass} placeholder="Optional" />
            </div>
            <div>
              <label className={labelClass}>Frequency cap per user</label>
              <input type="number" min="1" value={frequencyCap} onChange={(e) => setFrequencyCap(e.target.value)} className={inputClass} placeholder="Optional" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Targeting (JSON object)</label>
            <textarea value={targeting} onChange={(e) => setTargeting(e.target.value)} rows={2} className={inputClass} placeholder='{"country":"IN"}' />
          </div>

          <div className="pt-3 border-t border-border-base">
            <h3 className="text-sm font-semibold text-text-base mb-3">Creative</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Creative type</label>
                <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputClass}>
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                  <option value="post">Post</option>
                  <option value="reel">Reel</option>
                </select>
              </div>
              {kind === 'post' && (
                <div>
                  <label className={labelClass}>Post id *</label>
                  <input value={postId} onChange={(e) => setPostId(e.target.value)} className={inputClass} />
                </div>
              )}
              {kind === 'reel' && (
                <div>
                  <label className={labelClass}>Reel id *</label>
                  <input value={reelId} onChange={(e) => setReelId(e.target.value)} className={inputClass} />
                </div>
              )}
              <div>
                <label className={labelClass}>Headline</label>
                <input value={headline} onChange={(e) => setHeadline(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>CTA label</label>
                <input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Destination URL</label>
                <input value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} className={inputClass} placeholder="https://example.com" />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Media URL</label>
                <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className={inputClass} placeholder="https://... or /uploads/..." />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Caption</label>
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} className={inputClass} />
              </div>
            </div>
            <div className="mt-3">
              <label className={labelClass}>Placements *</label>
              <div className="flex flex-wrap gap-3">
                {PLACEMENTS.map((item) => (
                  <label key={item.key} className="inline-flex items-center gap-2 text-sm text-text-base">
                    <input
                      type="checkbox"
                      checked={placements[item.key]}
                      onChange={() => togglePlacement(item.key)}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-border-base">
          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
          >
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-60">
            {saving ? 'Saving...' : 'Save draft'}
          </button>
        </div>
      </form>
    </div>
  );
}
