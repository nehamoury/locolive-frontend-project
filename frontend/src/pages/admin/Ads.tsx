import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Archive,
  CheckCircle2,
  Loader2,
  Megaphone,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { StatsCard } from '../../components/admin/StatsCard';
import {
  useAdCampaign,
  useAdCampaignAction,
  useAdCampaigns,
  useAdsOverview,
  useAdminPermission,
  useCreateAdCampaign,
  useUpdateAdCampaign,
} from '../../hooks/useAdmin';
import type {
  AdCampaign,
  AdCampaignDetail,
  AdCampaignInput,
  AdCampaignStatus,
  AdCreativeInput,
  AdPlacementInput,
  AdPlacementName,
} from '../../services/adminApi';

type TabKey = 'all' | AdCampaignStatus;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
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

const PAGE_SIZE = 20;

const statusStyles: Record<AdCampaignStatus, string> = {
  draft: 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border-strong)]',
  pending: 'bg-[#CB3CFF]/15 text-[#CB3CFF] border-[#CB3CFF]/25',
  active: 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25',
  paused: 'bg-[#FDB52A]/15 text-[#FDB52A] border-[#FDB52A]/25',
  rejected: 'bg-[#FF5A65]/15 text-[#FF5A65] border-[#FF5A65]/25',
  completed: 'bg-[#0EA5E9]/15 text-[#0EA5E9] border-[#0EA5E9]/25',
  archived: 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)]',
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

function toLocalInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function StatusBadge({ status }: { status: AdCampaignStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium border uppercase tracking-wider ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}

function GhostButton({
  onClick,
  disabled,
  children,
  danger,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors disabled:opacity-50 ${
        danger
          ? 'border-[#FF5A65]/30 text-[#FF5A65] hover:bg-[#FF5A65]/10'
          : 'border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)]'
      }`}
    >
      {children}
    </button>
  );
}

export function Ads() {
  const [tab, setTab] = useState<TabKey>('all');
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdCampaign | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdCampaign | null>(null);

  const can = useAdminPermission();
  const canManage = can('ads.manage');
  const canApprove = can('ads.approve');

  const { data, isLoading, isError, refetch } = useAdCampaigns(
    tab === 'all' ? '' : tab,
    search,
    page,
    PAGE_SIZE,
  );
  const { data: overview } = useAdsOverview();
  const { data: detail, isLoading: detailLoading } = useAdCampaign(editingId ?? '');

  const createCampaign = useCreateAdCampaign();
  const updateCampaign = useUpdateAdCampaign();
  const runAction = useAdCampaignAction();

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const saving = createCampaign.isPending || updateCampaign.isPending;

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingId(null);
  };

  const openCreate = () => {
    setEditingId(null);
    setEditorOpen(true);
  };

  const openEdit = (campaign: AdCampaign) => {
    setEditingId(campaign.id);
    setEditorOpen(true);
  };

  const handleSave = async (input: AdCampaignInput) => {
    try {
      if (editingId) {
        await updateCampaign.mutateAsync({ id: editingId, input });
        toast.success('Campaign updated');
      } else {
        await createCampaign.mutateAsync(input);
        toast.success('Campaign saved as draft');
      }
      closeEditor();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the campaign');
    }
  };

  const changeStatus = (campaign: AdCampaign, action: 'submit' | 'approve' | 'pause' | 'resume', label: string) => {
    runAction.mutate(
      { id: campaign.id, action },
      {
        onSuccess: () => toast.success(label),
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Action failed'),
      },
    );
  };

  const confirmReject = (reason: string) => {
    if (!rejectTarget) return;
    runAction.mutate(
      { id: rejectTarget.id, action: 'reject', reason },
      {
        onSuccess: () => {
          toast.success('Campaign rejected');
          setRejectTarget(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not reject the campaign'),
      },
    );
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    runAction.mutate(
      { id: archiveTarget.id, action: 'archive' },
      {
        onSuccess: () => {
          toast.success('Campaign archived');
          setArchiveTarget(null);
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not archive the campaign'),
      },
    );
  };

  const quickAction = (campaign: AdCampaign, action: 'pause' | 'resume', label: string) => {
    runAction.mutate(
      { id: campaign.id, action },
      {
        onSuccess: () => toast.success(label),
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Action failed'),
      },
    );
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const runActionBusy = runAction.isPending;

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Sponsored Ads
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Create campaigns, review creatives and control delivery slots.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors shadow-[0_0_20px_rgba(203,60,255,0.28)]"
          >
            <Plus className="w-3.5 h-3.5" />
            New campaign
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard title="Active campaigns" value={overview?.active ?? 0} icon={Megaphone} />
        <StatsCard title="Pending review" value={overview?.pending ?? 0} icon={CheckCircle2} />
        <StatsCard title="All campaigns" value={overview?.total ?? 0} icon={Archive} />
        <StatsCard title="Active budget" value={money(overview?.active_budget_cents ?? 0)} icon={Megaphone} />
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg w-fit">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#CB3CFF] text-[var(--admin-text)] shadow-[0_0_16px_rgba(203,60,255,0.28)]'
                    : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--admin-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search name or advertiser"
            className="w-full bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md pl-8 pr-3 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
          />
        </form>
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        {isError ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[var(--admin-text)]">Could not load the campaigns.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 px-3 py-1.5 rounded-md text-xs bg-[var(--admin-elevated)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#CB3CFF]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <Megaphone className="w-8 h-8 text-[var(--admin-muted)] mx-auto mb-3" />
            <p className="text-sm text-[var(--admin-text)]">No campaigns in this view.</p>
            <p className="text-xs text-[var(--admin-muted)] mt-1">
              Create a draft, add a creative and a placement, then submit it for approval.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Campaign</th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Schedule</th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Budget</th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((campaign) => {
                  const editable = canManage && (campaign.status === 'draft' || campaign.status === 'paused');
                  return (
                    <tr key={campaign.id} className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-elevated)]/40">
                      <td className="px-5 py-4">
                        <p className="text-[13px] font-medium text-[var(--admin-text)]">{campaign.name}</p>
                        <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">
                          {campaign.advertiser_name || 'No advertiser'} · {campaign.objective}
                        </p>
                        {campaign.rejection_reason && (
                          <p className="text-[11px] text-[#FF5A65] mt-1">Rejected: {campaign.rejection_reason}</p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={campaign.status} />
                      </td>
                      <td className="px-4 py-4 text-[12px] text-[var(--admin-muted)]">
                        {formatDate(campaign.start_at)} → {formatDate(campaign.end_at)}
                      </td>
                      <td className="px-4 py-4 text-[12px] text-[var(--admin-text)]">
                        {money(campaign.budget_cents)}
                        <span className="block text-[11px] text-[var(--admin-muted)]">
                          spent {money(campaign.spend_cents)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {editable && (
                            <GhostButton onClick={() => openEdit(campaign)}>
                              <Pencil className="w-3 h-3" /> Edit
                            </GhostButton>
                          )}
                          {canManage && campaign.status === 'draft' && (
                            <GhostButton
                              onClick={() => changeStatus(campaign, 'submit', 'Campaign submitted for approval')}
                              disabled={runActionBusy}
                            >
                              <Send className="w-3 h-3" /> Submit
                            </GhostButton>
                          )}
                          {canApprove && campaign.status === 'pending' && (
                            <>
                              <GhostButton
                                onClick={() => changeStatus(campaign, 'approve', 'Campaign approved')}
                                disabled={runActionBusy}
                              >
                                <CheckCircle2 className="w-3 h-3" /> Approve
                              </GhostButton>
                              <GhostButton onClick={() => setRejectTarget(campaign)} disabled={runActionBusy} danger>
                                <XCircle className="w-3 h-3" /> Reject
                              </GhostButton>
                            </>
                          )}
                          {canManage && campaign.status === 'active' && (
                            <GhostButton onClick={() => quickAction(campaign, 'pause', 'Campaign paused')} disabled={runActionBusy}>
                              <Pause className="w-3 h-3" /> Pause
                            </GhostButton>
                          )}
                          {canManage && campaign.status === 'paused' && (
                            <GhostButton onClick={() => quickAction(campaign, 'resume', 'Campaign resumed')} disabled={runActionBusy}>
                              <Play className="w-3 h-3" /> Resume
                            </GhostButton>
                          )}
                          {canManage && ['active', 'paused', 'rejected'].includes(campaign.status) && (
                            <GhostButton onClick={() => setArchiveTarget(campaign)} disabled={runActionBusy} danger>
                              <Archive className="w-3 h-3" /> Archive
                            </GhostButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {total > 0 && (
        <div className="flex items-center justify-between text-[11px] text-[var(--admin-muted)]">
          <span>
            {total} campaign{total === 1 ? '' : 's'} · page {page} of {pages}
          </span>
          <div className="flex items-center gap-1.5">
            <GhostButton onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
              Previous
            </GhostButton>
            <GhostButton onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={page >= pages}>
              Next
            </GhostButton>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!rejectTarget}
        title="Reject this campaign?"
        description={rejectTarget ? `"${rejectTarget.name}" will stay rejected until it is archived. The reason is stored in the audit log.` : undefined}
        confirmLabel="Reject campaign"
        danger
        requireReason
        reasonLabel="Rejection reason"
        busy={runAction.isPending}
        onCancel={() => setRejectTarget(null)}
        onConfirm={confirmReject}
      />

      <ConfirmDialog
        open={!!archiveTarget}
        title="Archive this campaign?"
        description={archiveTarget ? `"${archiveTarget.name}" will leave the delivery pool.` : undefined}
        confirmLabel="Archive"
        danger
        busy={runAction.isPending}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={confirmArchive}
      />

      {editorOpen && editingId && detailLoading && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
          <Loader2 className="w-6 h-6 animate-spin text-[#C83CFF]" />
        </div>
      )}

      {editorOpen && (!editingId || detail) && (
        <CampaignEditor
          key={editingId ?? 'new'}
          campaign={editingId ? detail : undefined}
          loading={false}
          busy={saving}
          onCancel={closeEditor}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

// --- Campaign editor ---------------------------------------------------------

type PlacementDraft = Record<AdPlacementName, { checked: boolean; weight: number }>;

interface CreativeDraft {
  kind: 'post' | 'reel' | 'image' | 'video';
  post_id: string;
  reel_id: string;
  headline: string;
  caption: string;
  cta_label: string;
  destination_url: string;
  media_url: string;
  placements: PlacementDraft;
}

const inputClass =
  'w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md px-3 py-2 text-[13px] text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]';

const labelClass = 'block text-xs font-medium text-[var(--admin-muted)] mb-1.5';

function emptyPlacements(): PlacementDraft {
  return {
    feed: { checked: true, weight: 1 },
    reels: { checked: false, weight: 1 },
    stories: { checked: false, weight: 1 },
    profile_banner: { checked: false, weight: 1 },
  };
}

function emptyCreative(): CreativeDraft {
  return {
    kind: 'image',
    post_id: '',
    reel_id: '',
    headline: '',
    caption: '',
    cta_label: '',
    destination_url: '',
    media_url: '',
    placements: emptyPlacements(),
  };
}

function creativeDrafts(campaign: AdCampaignDetail): CreativeDraft[] {
  return campaign.creatives.map((creative) => {
    const placements = emptyPlacements();
    for (const slot of creative.placements ?? []) {
      placements[slot.placement] = { checked: slot.enabled, weight: slot.weight };
    }
    return {
      kind: creative.kind,
      post_id: creative.post_id ?? '',
      reel_id: creative.reel_id ?? '',
      headline: creative.headline ?? '',
      caption: creative.caption ?? '',
      cta_label: creative.cta_label ?? '',
      destination_url: creative.destination_url ?? '',
      media_url: creative.media_url ?? '',
      placements,
    };
  });
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-[var(--admin-muted)]">{hint}</p>}
    </div>
  );
}

function CampaignEditor({
  campaign,
  loading,
  busy,
  onCancel,
  onSave,
}: {
  campaign?: AdCampaignDetail;
  loading: boolean;
  busy: boolean;
  onCancel: () => void;
  onSave: (input: AdCampaignInput) => void;
}) {
  const [name, setName] = useState(campaign?.name ?? '');
  const [advertiserName, setAdvertiserName] = useState(campaign?.advertiser_name ?? '');
  const [objective, setObjective] = useState<'awareness' | 'traffic' | 'engagement'>(campaign?.objective ?? 'awareness');
  const [budget, setBudget] = useState(campaign ? String(campaign.budget_cents / 100) : '');
  const [startAt, setStartAt] = useState(toLocalInput(campaign?.start_at ?? null));
  const [endAt, setEndAt] = useState(toLocalInput(campaign?.end_at ?? null));
  const [dailyCap, setDailyCap] = useState(campaign?.daily_impression_cap ? String(campaign.daily_impression_cap) : '');
  const [frequencyCap, setFrequencyCap] = useState(
    campaign?.frequency_cap_per_user ? String(campaign.frequency_cap_per_user) : '',
  );
  const [targeting, setTargeting] = useState(JSON.stringify(campaign?.targeting ?? {}, null, 2));
  const [creatives, setCreatives] = useState<CreativeDraft[]>(
    campaign ? creativeDrafts(campaign) : [emptyCreative()],
  );
  const [error, setError] = useState('');

  const updateCreative = (index: number, patch: Partial<CreativeDraft>) => {
    setCreatives((current) =>
      current.map((creative, position) => (position === index ? { ...creative, ...patch } : creative)),
    );
  };

  const updatePlacement = (index: number, placement: AdPlacementName, patch: Partial<{ checked: boolean; weight: number }>) => {
    setCreatives((current) =>
      current.map((creative, position) => {
        if (position !== index) return creative;
        return {
          ...creative,
          placements: {
            ...creative.placements,
            [placement]: { ...creative.placements[placement], ...patch },
          },
        };
      }),
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Campaign name is required.');
      return;
    }
    if (creatives.length === 0) {
      setError('Add at least one creative.');
      return;
    }

    let parsedTargeting: Record<string, unknown> = {};
    try {
      const value = JSON.parse(targeting || '{}');
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
      parsedTargeting = value as Record<string, unknown>;
    } catch {
      setError('Targeting must be a JSON object, for example {"country":"IN"}.');
      return;
    }

    const inputs: AdCreativeInput[] = [];
    for (let index = 0; index < creatives.length; index += 1) {
      const creative = creatives[index];
      const placements: AdPlacementInput[] = PLACEMENTS.filter((item) => creative.placements[item.key].checked).map(
        (item) => ({
          placement: item.key,
          weight: Math.min(100, Math.max(1, Math.round(creative.placements[item.key].weight || 1))),
          enabled: true,
        }),
      );
      if (placements.length === 0) {
        setError(`Creative ${index + 1}: choose at least one placement.`);
        return;
      }
      if (creative.kind === 'post' && !creative.post_id.trim()) {
        setError(`Creative ${index + 1}: a post id is required.`);
        return;
      }
      if (creative.kind === 'reel' && !creative.reel_id.trim()) {
        setError(`Creative ${index + 1}: a reel id is required.`);
        return;
      }
      if ((creative.kind === 'image' || creative.kind === 'video') && !creative.media_url.trim()) {
        setError(`Creative ${index + 1}: a media URL is required.`);
        return;
      }
      inputs.push({
        kind: creative.kind,
        post_id: creative.kind === 'post' ? creative.post_id.trim() : null,
        reel_id: creative.kind === 'reel' ? creative.reel_id.trim() : null,
        headline: creative.headline.trim(),
        caption: creative.caption.trim(),
        cta_label: creative.cta_label.trim(),
        destination_url: creative.destination_url.trim(),
        media_url: creative.media_url.trim(),
        placements,
      });
    }

    const start = startAt ? new Date(startAt) : null;
    const end = endAt ? new Date(endAt) : null;
    if (start && end && end <= start) {
      setError('The end time must be after the start time.');
      return;
    }

    const budgetNumber = Number(budget || 0);
    if (!Number.isFinite(budgetNumber) || budgetNumber < 0) {
      setError('Budget must be zero or more.');
      return;
    }

    onSave({
      name: name.trim(),
      advertiser_name: advertiserName.trim(),
      objective,
      budget_cents: Math.round(budgetNumber * 100),
      start_at: start ? start.toISOString() : null,
      end_at: end ? end.toISOString() : null,
      daily_impression_cap: dailyCap ? Math.max(1, Number(dailyCap)) : null,
      frequency_cap_per_user: frequencyCap ? Math.max(1, Number(frequencyCap)) : null,
      targeting: parsedTargeting,
      creatives: inputs,
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-black/60" onClick={() => !busy && onCancel()} aria-hidden="true" />

      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={campaign ? 'Edit campaign' : 'New campaign'}
        className="relative w-full max-w-3xl my-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--admin-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--admin-text)]">
              {campaign ? 'Edit campaign' : 'New campaign'}
            </h2>
            <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">
              {campaign ? `Status: ${campaign.status}` : 'Saves as a draft. Submit it for approval when it is ready.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="p-1.5 rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] disabled:opacity-50"
            aria-label="Close editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#CB3CFF]" />
          </div>
        ) : (
          <div className="p-5 space-y-6">
            {error && (
              <div className="rounded-md border border-[#FF5A65]/30 bg-[#FF5A65]/10 px-3 py-2 text-[12px] text-[#FF5A65]">
                {error}
              </div>
            )}

            <section className="space-y-4">
              <h3 className="text-sm font-semibold text-[var(--admin-text)]">Campaign details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Campaign name *">
                  <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} className={inputClass} placeholder="Diwali sale" />
                </Field>
                <Field label="Advertiser name">
                  <input value={advertiserName} onChange={(event) => setAdvertiserName(event.target.value)} maxLength={120} className={inputClass} placeholder="Brand or client name" />
                </Field>
                <Field label="Objective">
                  <select value={objective} onChange={(event) => setObjective(event.target.value as typeof objective)} className={inputClass}>
                    <option value="awareness">Awareness</option>
                    <option value="traffic">Traffic</option>
                    <option value="engagement">Engagement</option>
                  </select>
                </Field>
                <Field label="Budget (₹)" hint="Stored as integer cents on the server.">
                  <input type="number" min={0} step="1" value={budget} onChange={(event) => setBudget(event.target.value)} className={inputClass} placeholder="5000" />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Start time">
                  <input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} className={inputClass} />
                </Field>
                <Field label="End time">
                  <input type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} className={inputClass} />
                </Field>
                <Field label="Daily impression cap" hint="Leave empty for no daily cap.">
                  <input type="number" min={1} value={dailyCap} onChange={(event) => setDailyCap(event.target.value)} className={inputClass} placeholder="1000" />
                </Field>
                <Field label="Frequency cap per user" hint="Leave empty to use the app setting.">
                  <input type="number" min={1} value={frequencyCap} onChange={(event) => setFrequencyCap(event.target.value)} className={inputClass} placeholder="3" />
                </Field>
              </div>

              <Field label="Targeting (JSON)" hint='Optional. Example: {"country":"IN","language":"en"}'>
                <textarea value={targeting} onChange={(event) => setTargeting(event.target.value)} rows={3} className={`${inputClass} font-mono resize-y`} />
              </Field>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--admin-text)]">Creatives</h3>
                <button
                  type="button"
                  onClick={() => setCreatives((current) => [...current, emptyCreative()])}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-elevated)]"
                >
                  <Plus className="w-3 h-3" /> Add creative
                </button>
              </div>

              {creatives.map((creative, index) => (
                <div key={index} className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[var(--admin-text)]">Creative {index + 1}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={creative.kind}
                        onChange={(event) => updateCreative(index, { kind: event.target.value as CreativeDraft['kind'] })}
                        className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md px-2 py-1 text-[11px] text-[var(--admin-text)] focus:outline-none focus:border-[#CB3CFF]"
                      >
                        <option value="post">Existing post</option>
                        <option value="reel">Existing reel</option>
                        <option value="image">Image upload</option>
                        <option value="video">Video upload</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setCreatives((current) => current.filter((_, position) => position !== index))}
                        className="p-1 rounded text-[var(--admin-muted)] hover:text-[#FF5A65] hover:bg-[var(--admin-elevated)]"
                        aria-label={`Remove creative ${index + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {creative.kind === 'post' && (
                    <Field label="Post ID *">
                      <input value={creative.post_id} onChange={(event) => updateCreative(index, { post_id: event.target.value })} className={inputClass} placeholder="uuid of an existing post" />
                    </Field>
                  )}
                  {creative.kind === 'reel' && (
                    <Field label="Reel ID *">
                      <input value={creative.reel_id} onChange={(event) => updateCreative(index, { reel_id: event.target.value })} className={inputClass} placeholder="uuid of an existing reel" />
                    </Field>
                  )}
                  {(creative.kind === 'image' || creative.kind === 'video') && (
                    <Field label="Media URL *" hint="An https URL or a /uploads path.">
                      <input value={creative.media_url} onChange={(event) => updateCreative(index, { media_url: event.target.value })} className={inputClass} placeholder="https://cdn.example.com/ad.jpg" />
                    </Field>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Field label="Headline">
                      <input value={creative.headline} onChange={(event) => updateCreative(index, { headline: event.target.value })} maxLength={120} className={inputClass} placeholder="Try it today" />
                    </Field>
                    <Field label="Button label">
                      <input value={creative.cta_label} onChange={(event) => updateCreative(index, { cta_label: event.target.value })} maxLength={40} className={inputClass} placeholder="Learn more" />
                    </Field>
                    <Field label="Destination URL">
                      <input value={creative.destination_url} onChange={(event) => updateCreative(index, { destination_url: event.target.value })} className={inputClass} placeholder="https://example.com" />
                    </Field>
                  </div>

                  <Field label="Caption">
                    <textarea value={creative.caption} onChange={(event) => updateCreative(index, { caption: event.target.value })} rows={2} maxLength={500} className={`${inputClass} resize-y`} placeholder="Short text shown with the ad" />
                  </Field>

                  <div>
                    <label className={labelClass}>Placements *</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PLACEMENTS.map((item) => {
                        const slot = creative.placements[item.key];
                        return (
                          <div key={item.key} className="flex items-center justify-between gap-2 rounded-md border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 py-2">
                            <label className="inline-flex items-center gap-2 text-[12px] text-[var(--admin-text)]">
                              <input
                                type="checkbox"
                                checked={slot.checked}
                                onChange={(event) => updatePlacement(index, item.key, { checked: event.target.checked })}
                                className="accent-[#CB3CFF]"
                              />
                              {item.label}
                            </label>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-[var(--admin-muted)]">weight</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={slot.weight}
                                disabled={!slot.checked}
                                onChange={(event) => updatePlacement(index, item.key, { weight: Number(event.target.value) || 1 })}
                                className="w-14 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded px-1.5 py-1 text-[11px] text-[var(--admin-text)] disabled:opacity-50"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="px-3.5 py-2 rounded-md text-[13px] font-medium text-[var(--admin-muted)] bg-[var(--admin-elevated)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-border)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-3.5 py-2 rounded-md text-[13px] font-semibold text-[var(--admin-text)] bg-[#CB3CFF] hover:bg-[#B42CE8] disabled:opacity-50"
              >
                {busy ? 'Saving…' : campaign ? 'Save changes' : 'Save draft'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default Ads;
