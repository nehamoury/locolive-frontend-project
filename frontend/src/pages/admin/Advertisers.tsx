import { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import adminApi from '../../services/adminApi';
import { useAdminPermission } from '../../hooks/useAdmin';

export default function Advertisers() {
  const canManage = useAdminPermission()('ads.manage');
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'ads', 'advertisers', page, search],
    queryFn: () => adminApi.getAdAdvertisers({ q: search || undefined, page, page_size: 20 }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status?: string; eligible?: boolean } }) =>
      adminApi.updateAdAdvertiser(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ads', 'advertisers'] });
    },
  });

  const items = data?.items ?? [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--admin-text)]">Advertisers</h1>
        <p className="text-xs text-[var(--admin-muted)] mt-1">Review advertiser profiles and eligibility.</p>
      </div>

      <form onSubmit={handleSearch} className="relative w-full lg:w-64">
        <Search className="w-3.5 h-3.5 text-[var(--admin-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search advertiser"
          className="w-full bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md pl-8 pr-3 py-2 text-xs text-[var(--admin-text)]"
        />
      </form>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#CB3CFF]" /></div>
        ) : isError ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[var(--admin-text)]">Could not load advertisers.</p>
            <button onClick={() => refetch()} className="mt-3 px-3 py-1.5 rounded-md text-xs bg-[var(--admin-elevated)] border border-[var(--admin-border)] text-[var(--admin-text)]">Retry</button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--admin-muted)]">No advertisers found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                  <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Advertiser</th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Eligible</th>
                  <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((adv: any) => (
                  <tr key={adv.user_id ?? adv.id} className="border-b border-[var(--admin-border)] last:border-0">
                    <td className="px-5 py-4">
                      <p className="text-[13px] font-medium text-[var(--admin-text)]">{adv.display_name || adv.username || '—'}</p>
                      <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">{adv.business_category || '—'}</p>
                    </td>
                    <td className="px-4 py-4 text-[12px] text-[var(--admin-text)]">{adv.status || '—'}</td>
                    <td className="px-4 py-4 text-[12px] text-[var(--admin-text)]">{String(adv.ads_eligible ?? adv.eligible ?? '—')}</td>
                    <td className="px-5 py-4 text-right">
                      {canManage && (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            onClick={() => updateMutation.mutate({ id: adv.user_id ?? adv.id, body: { status: adv.status === 'active' ? 'suspended' : 'active' } })}
                            className="px-2 py-1 rounded-md text-[11px] font-medium border border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                          >
                            {adv.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            onClick={() => updateMutation.mutate({ id: adv.user_id ?? adv.id, body: { eligible: !(adv.ads_eligible ?? adv.eligible) } })}
                            className="px-2 py-1 rounded-md text-[11px] font-medium border border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                          >
                            Toggle eligible
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
