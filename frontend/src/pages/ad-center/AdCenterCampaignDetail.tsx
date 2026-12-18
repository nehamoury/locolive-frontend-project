import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import adCenterApi from '../../services/adCenterApi';
import type { AdCampaignInput, AdCampaignStatus, AdPlacementName } from '../../services/adCenterApi';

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

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border-base bg-bg-base text-sm text-text-base focus:outline-none focus:border-primary';
const labelClass = 'block text-xs font-medium text-text-muted mb-1';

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

export default function AdCenterCampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [advertiserName, setAdvertiserName] = useState('');
  const [objective, setObjective] = useState<'awareness' | 'traffic' | 'engagement'>('awareness');
  const [budget, setBudget] = useState('');
  const [dailyBudget, setDailyBudget] = useState('');
  const [headline, setHeadline] = useState('');
  const [caption, setCaption] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [placements, setPlacements] = useState<Record<AdPlacementName, boolean>>({
    feed: true,
    reels: false,
    stories: false,
    profile_banner: false,
  });

  const detailQuery = useQuery({
    queryKey: ['ads-campaign', id],
    queryFn: () => adCenterApi.getCampaign(id as string),
    enabled: !!id,
  });
  const insightsQuery = useQuery({
    queryKey: ['ads-insights', id],
    queryFn: () => adCenterApi.getInsights(id as string, 30),
    enabled: !!id,
  });

  const campaign = detailQuery.data;
  const insights = insightsQuery.data;

  useEffect(() => {
    if (!campaign) return;
    const creative = campaign.creatives[0];
    setName(campaign.name);
    setAdvertiserName(campaign.advertiser_name || '');
    setObjective(campaign.objective || 'awareness');
    setBudget(String((campaign.budget_cents || 0) / 100));
    setDailyBudget(String((campaign.daily_budget_cents || 0) / 100));
    setHeadline(creative?.headline || '');
    setCaption(creative?.caption || '');
    setCtaLabel(creative?.cta_label || '');
    setDestinationUrl(creative?.destination_url || '');
    setMediaUrl(creative?.media_url || '');
    const nextPlacements: Record<AdPlacementName, boolean> = {
      feed: false,
      reels: false,
      stories: false,
      profile_banner: false,
    };
    creative?.placements?.forEach((slot) => {
      nextPlacements[slot.placement] = slot.enabled;
    });
    setPlacements(nextPlacements);
  }, [campaign]);

  if (detailQuery.isPending) {
    return <div className="p-6 max-w-5xl mx-auto text-sm text-text-muted">Loading campaign...</div>;
  }
  if (detailQuery.isError || !campaign) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-3">
        <p className="text-sm text-text-muted">Unable to load this campaign.</p>
        <button
          onClick={() => detailQuery.refetch()}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const paid = campaign.paid_cents > 0 || ['paid', 'partially_refunded'].includes(campaign.payment_status);
  const canEdit = ['draft', 'paused'].includes(campaign.status);
  const canDelete = campaign.status === 'draft' && !paid && campaign.payment_status !== 'refunded';
  const creativeLocked = paid;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['ads-campaign', id] });
    await queryClient.invalidateQueries({ queryKey: ['ads-insights', id] });
    await queryClient.invalidateQueries({ queryKey: ['ads-campaigns'] });
    await queryClient.invalidateQueries({ queryKey: ['ads-summary'] });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Campaign name is required');
      return;
    }
    const budgetValue = Number(budget || 0);
    const dailyValue = Number(dailyBudget || 0);
    if (!Number.isFinite(budgetValue) || budgetValue < 0 || !Number.isFinite(dailyValue) || dailyValue < 0) {
      toast.error('Budget must be a valid positive number');
      return;
    }
    if (!Object.values(placements).some(Boolean)) {
      toast.error('Choose at least one placement');
      return;
    }
    const input: AdCampaignInput = {
      name: name.trim(),
      advertiser_name: advertiserName.trim(),
      objective,
      budget_cents: Math.round(budgetValue * 100),
      daily_budget_cents: Math.round(dailyValue * 100),
      start_at: campaign.start_at,
      end_at: campaign.end_at,
      daily_impression_cap: campaign.daily_impression_cap,
      frequency_cap_per_user: campaign.frequency_cap_per_user,
      targeting: campaign.targeting || {},
      creatives: campaign.creatives.map((creative, index) => ({
        kind: creative.kind,
        post_id: creative.post_id,
        reel_id: creative.reel_id,
        headline: index === 0 ? headline.trim() : creative.headline,
        caption: index === 0 ? caption.trim() : creative.caption,
        cta_label: index === 0 ? ctaLabel.trim() : creative.cta_label,
        destination_url: index === 0 ? destinationUrl.trim() : creative.destination_url,
        media_url: index === 0 ? mediaUrl.trim() : creative.media_url,
        placements: creative.placements.map((slot) => ({
          placement: slot.placement,
          weight: slot.weight || 1,
          enabled: index === 0 ? placements[slot.placement] : slot.enabled,
        })),
      })),
    };

    setSaving(true);
    try {
      await adCenterApi.updateCampaign(campaign.id, input);
      await refresh();
      toast.success('Campaign updated');
      setEditing(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not update campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete draft "${campaign.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await adCenterApi.deleteCampaign(campaign.id);
      await queryClient.invalidateQueries({ queryKey: ['ads-campaigns'] });
      await queryClient.invalidateQueries({ queryKey: ['ads-summary'] });
      toast.success('Draft deleted');
      navigate('/ad-center/campaigns');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not delete campaign');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-text-base">{campaign.name}</h1>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium border uppercase ${
                statusStyles[campaign.status] ?? statusStyles.draft
              }`}
            >
              {campaign.status}
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            {campaign.advertiser_name || 'No advertiser'} · {campaign.objective} · Payment: {campaign.payment_status}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => navigate('/ad-center/campaigns')}
            className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
          >
            Back
          </button>
          {canEdit && !editing && (
            <button
              onClick={() => setEditing(true)}
              className="px-4 py-2 rounded-lg border border-primary/40 text-primary text-sm font-semibold"
            >
              Edit campaign
            </button>
          )}
          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded-lg border border-red-500/40 text-red-500 text-sm font-semibold disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete draft'}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border-base bg-bg-card p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <Info label="Budget" value={money(campaign.budget_cents)} />
          <Info label="Daily budget" value={money(campaign.daily_budget_cents)} />
          <Info label="Spend" value={money(campaign.spend_cents)} />
          <Info label="Dates" value={`${formatDate(campaign.start_at)} → ${formatDate(campaign.end_at)}`} />
        </div>
      </div>

      {editing && (
        <div className="rounded-xl border border-border-base bg-bg-card p-4 space-y-4">
          <h2 className="font-semibold text-text-base">Edit campaign</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Campaign name *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Advertiser name</label>
              <input value={advertiserName} onChange={(e) => setAdvertiserName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Objective</label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as 'awareness' | 'traffic' | 'engagement')}
                className={inputClass}
              >
                <option value="awareness">Awareness</option>
                <option value="traffic">Traffic</option>
                <option value="engagement">Engagement</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Total budget (INR)</label>
              <input
                type="number"
                min="0"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                disabled={paid}
                className={`${inputClass} disabled:opacity-50`}
              />
              {paid && <p className="text-[11px] text-text-muted mt-1">Budget cannot change after payment.</p>}
            </div>
            <div>
              <label className={labelClass}>Daily budget (INR)</label>
              <input
                type="number"
                min="0"
                value={dailyBudget}
                onChange={(e) => setDailyBudget(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {creativeLocked ? (
            <p className="text-xs text-text-muted">
              Creatives are locked after payment to protect campaign history. Name and schedule can still be edited.
            </p>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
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
                <input value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Media URL</label>
                <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className={inputClass} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Caption</label>
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} className={inputClass} />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Placements *</label>
                <div className="flex flex-wrap gap-3">
                  {PLACEMENTS.map((item) => (
                    <label key={item.key} className="inline-flex items-center gap-2 text-sm text-text-base">
                      <input
                        type="checkbox"
                        checked={placements[item.key]}
                        onChange={() => setPlacements((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={saving}
              className="px-4 py-2 rounded-lg border border-border-base text-sm font-medium text-text-muted hover:text-text-base"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border-base bg-bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-text-base">Campaign performance</h2>
          <span className="text-xs text-text-muted">Last 30 days</span>
        </div>
        {insightsQuery.isPending ? (
          <p className="text-sm text-text-muted">Loading insights...</p>
        ) : insightsQuery.isError || !insights ? (
          <p className="text-sm text-text-muted">Insights could not be loaded.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <Info label="Spend" value={money(insights.spend_cents)} />
              <Info label="Impressions" value={String(insights.impressions)} />
              <Info label="Reach" value={String(insights.reach ?? 0)} />
              <Info label="Clicks" value={String(insights.clicks)} />
              <Info label="CTR" value={`${((insights.ctr || 0) * 100).toFixed(2)}%`} />
              <Info label="CPM" value={money(insights.cpm_cents)} />
              <Info label="Remaining budget" value={money(insights.remaining_budget_cents)} />
              <Info label="Paid" value={money(insights.paid_cents)} />
            </div>
            {insights.daily.length === 0 ? (
              <p className="text-xs text-text-muted pt-2">No daily performance data yet.</p>
            ) : (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left">
                  <thead className="text-text-muted">
                    <tr>
                      <th className="py-2 pr-4">Day</th>
                      <th className="py-2 pr-4">Placement</th>
                      <th className="py-2 pr-4">Impressions</th>
                      <th className="py-2 pr-4">Clicks</th>
                      <th className="py-2">Spend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {insights.daily.map((row, index) => (
                      <tr key={`${row.day}-${row.placement}-${index}`} className="border-t border-border-base">
                        <td className="py-2 pr-4 text-text-base">{row.day}</td>
                        <td className="py-2 pr-4 text-text-base">{row.placement}</td>
                        <td className="py-2 pr-4 text-text-base">{row.impressions}</td>
                        <td className="py-2 pr-4 text-text-base">{row.clicks}</td>
                        <td className="py-2 text-text-base">{money(row.spend_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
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
