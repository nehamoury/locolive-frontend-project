import { useState } from 'react';
import { Search, MapPin, Loader2 } from 'lucide-react';
import { useAdminCrossings } from '../../hooks/useAdmin';
import { nullString } from '../../utils/string';

function formatTime(timestamp: string) {
  const now = new Date();
  const time = new Date(timestamp);
  const diff = Math.floor((now.getTime() - time.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function Crossings() {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, isLoading } = useAdminCrossings(1, 100);

  const crossings = data?.items || [];

  const filteredCrossings = crossings.filter((crossing: any) => {
    const q = searchQuery.toLowerCase();
    const aName = (nullString(crossing.userA?.full_name) || '').toLowerCase();
    const bName = (nullString(crossing.userB?.full_name) || '').toLowerCase();
    const aUser = (nullString(crossing.userA?.username) || '').toLowerCase();
    const bUser = (nullString(crossing.userB?.username) || '').toLowerCase();
    return aName.includes(q) || bName.includes(q) || aUser.includes(q) || bUser.includes(q);
  });

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-semibold text-[var(--admin-text)] tracking-tight leading-tight">
            Crossings Management
          </h1>
          <p className="text-xs text-[var(--admin-muted)] mt-1">
            Inspect recent proximity path crossings across users.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1.5 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-xs font-medium text-[var(--admin-muted)]">
          {filteredCrossings.length} crossings
        </span>
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl p-3">
        <div className="max-w-sm relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
          <input
            type="text"
            placeholder="Search by user..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF]"
          />
        </div>
      </div>

      <div className="bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr className="bg-[var(--admin-bg)] border-b border-[var(--admin-border)]">
                <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  User A
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  User B
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Time
                </th>
                <th className="text-left px-4 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Location
                </th>
                <th className="text-right px-5 py-3.5 text-[11px] font-semibold text-[var(--admin-muted)] uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-[var(--admin-muted)]">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#CB3CFF]" />
                    Loading crossings...
                  </td>
                </tr>
              ) : filteredCrossings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-[var(--admin-muted)]">
                    No crossings found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredCrossings.map((crossing: any) => {
                  const userAName =
                    nullString(crossing.userA?.full_name) ||
                    nullString(crossing.userA?.username) ||
                    'User A';
                  const userBName =
                    nullString(crossing.userB?.full_name) ||
                    nullString(crossing.userB?.username) ||
                    'User B';

                  return (
                    <tr key={crossing.id} className="hover:bg-[var(--admin-elevated)]/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-[var(--admin-text)]">
                              {userAName[0]?.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-[var(--admin-text)]">{userAName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00C2FF] to-[#CB3CFF] flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-[var(--admin-text)]">
                              {userBName[0]?.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-[var(--admin-text)]">{userBName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--admin-muted)]">
                        {formatTime(crossing.time)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-[var(--admin-muted)]">
                          <MapPin className="w-3.5 h-3.5 text-[#00C2FF]" />
                          <span>
                            {crossing.location
                              ? `${crossing.location.lat.toFixed(4)}, ${crossing.location.lng.toFixed(4)}`
                              : 'Unknown'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <a
                          href={
                            crossing.location
                              ? `https://www.openstreetmap.org/?mlat=${crossing.location.lat}&mlon=${crossing.location.lng}#map=17/${crossing.location.lat}/${crossing.location.lng}`
                              : undefined
                          }
                          target="_blank"
                          rel="noreferrer"
                          aria-disabled={!crossing.location}
                          className="inline-block px-3 py-1.5 bg-[#CB3CFF] hover:bg-[#B42CE8] text-[var(--admin-text)] rounded-md text-xs font-medium transition-colors aria-disabled:opacity-40 aria-disabled:pointer-events-none"
                        >
                          View on Map
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Crossings;
