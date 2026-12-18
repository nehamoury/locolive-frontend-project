import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { Users, MapPin, Crosshair, Clock, Radio } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { useAdminMapUsers, useAdminCrossings } from '../../hooks/useAdmin';
import { useAdminStore } from '../../stores/adminStore';
import type { MapUser, MapUserStatus } from '../../services/adminApi';
import type { AdminCrossing } from '../../types/admin';
import { nullString } from '../../utils/string';

type StatusFilter = 'all' | MapUserStatus;

const ONLINE_WINDOW_MS = 5 * 60 * 1000;  // 5 minutes (matches backend definition)
const RECENT_WINDOW_MS = 60 * 60 * 1000; // 60 minutes (still offline unless online === true)
const NEUTRAL_WORLD_VIEW: [number, number] = [20, 0];

function makeMarkerIcon(color: string) {
  return new L.Icon({
    iconUrl:
      'data:image/svg+xml;base64,' +
      btoa(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="32" height="32"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`
      ),
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -28],
  });
}

const statusIcons: Record<MapUserStatus, L.Icon> = {
  online: makeMarkerIcon('#14CA74'),
  recent: makeMarkerIcon('#00C2FF'),
  offline: makeMarkerIcon('var(--admin-muted)'),
};

const crossingIcon = makeMarkerIcon('#CB3CFF');

function isValidCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(Math.abs(lat) < 1e-4 && Math.abs(lng) < 1e-4)
  );
}

/**
 * Strictly preserves the backend 5-minute `online` definition.
 * Never classifies an offline user as online merely because a location exists.
 */
function resolveUserStatus(user: MapUser, nowMs: number): MapUserStatus {
  if (user.last_updated) {
    const ts = Date.parse(user.last_updated);
    if (!Number.isNaN(ts)) {
      const age = nowMs - ts;
      if (user.online === true && age < ONLINE_WINDOW_MS) return 'online';
      if (age < RECENT_WINDOW_MS) return 'recent';
      return 'offline';
    }
  }
  if (user.online === true) return 'online';
  if (user.status === 'recent') return 'recent';
  return 'offline';
}

function formatLastSeen(timestamp: string | null | undefined, nowMs: number): string {
  if (!timestamp) return 'Time unavailable';
  const ts = Date.parse(timestamp);
  if (Number.isNaN(ts)) return 'Time unavailable';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function statusBadgeClasses(status: MapUserStatus) {
  switch (status) {
    case 'online':
      return 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/30';
    case 'recent':
      return 'bg-[#00C2FF]/15 text-[#00C2FF] border-[#00C2FF]/30';
    default:
      return 'bg-[var(--admin-elevated)] text-[var(--admin-muted)] border-[var(--admin-border)]';
  }
}

function statusLabel(status: MapUserStatus) {
  switch (status) {
    case 'online':
      return 'Online';
    case 'recent':
      return 'Recent';
    default:
      return 'Offline';
  }
}

interface ViewportPoint {
  id: string;
  lat: number;
  lng: number;
}

interface MapViewportControllerProps {
  points: ViewportPoint[];
  focusPoint: { lat: number; lng: number; seq: number } | null;
  recenterSignal: number;
  filterKey: string;
}

function MapViewportController({
  points,
  focusPoint,
  recenterSignal,
  filterKey,
}: MapViewportControllerProps) {
  const map = useMap();
  const userInteractedRef = useRef(false);
  const lastFilterKeyRef = useRef(filterKey);
  const lastRecenterSignalRef = useRef(recenterSignal);
  const lastPointsSigRef = useRef('');
  const lastPointsCountRef = useRef(0);
  const lastFocusSeqRef = useRef(0);

  useMapEvents({
    dragstart: () => {
      userInteractedRef.current = true;
    },
    zoomstart: (e) => {
      // Only treat user-initiated zoom gestures as manual overrides; ignore programmatic fits
      if ((e as unknown as { originalEvent?: unknown }).originalEvent) {
        userInteractedRef.current = true;
      }
    },
  });

  // Explicit focus when admin clicks a user card in the sidebar
  useEffect(() => {
    if (!focusPoint || focusPoint.seq === lastFocusSeqRef.current) return;
    lastFocusSeqRef.current = focusPoint.seq;
    userInteractedRef.current = true;
    map.setView([focusPoint.lat, focusPoint.lng], Math.max(map.getZoom(), 14), {
      animate: true,
    });
  }, [focusPoint, map]);

  // Fit bounds on filter change, recenter button, initial load, or meaningful point changes
  useEffect(() => {
    const filterChanged = filterKey !== lastFilterKeyRef.current;
    const recenterClicked = recenterSignal !== lastRecenterSignalRef.current;
    // Signature rounds to ~110m so tiny jitter does not override manual pan,
    // while added/removed markers or meaningful movement (>~110m) updates bounds.
    const pointsSig = points
      .map((p) => `${p.id}:${p.lat.toFixed(3)},${p.lng.toFixed(3)}`)
      .sort()
      .join('|');
    const pointsChanged = pointsSig !== lastPointsSigRef.current;

    if (filterChanged || recenterClicked) {
      userInteractedRef.current = false;
      lastFilterKeyRef.current = filterKey;
      lastRecenterSignalRef.current = recenterSignal;
    }

    if (!pointsChanged && !filterChanged && !recenterClicked) {
      return;
    }

    const hadEmptyPoints = lastPointsCountRef.current === 0 && points.length > 0;
    lastPointsSigRef.current = pointsSig;
    lastPointsCountRef.current = points.length;

    if (userInteractedRef.current && !filterChanged && !recenterClicked && !hadEmptyPoints) {
      return;
    }

    if (points.length === 0) {
      map.setView(NEUTRAL_WORLD_VIEW, 2, { animate: false });
      return;
    }

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 14,
      animate: true,
    });
  }, [points, recenterSignal, filterKey, map]);

  return null;
}

export function LiveMap() {
  const { data, isLoading, isError, refetch } = useAdminMapUsers();
  const wsStatus = useAdminStore((s) => s.wsStatus);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [view, setView] = useState<'users' | 'crossings'>('users');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [distance, setDistance] = useState<1 | 5 | 10>(5);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [focusPoint, setFocusPoint] = useState<{ lat: number; lng: number; seq: number } | null>(
    null
  );

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const { data: crossingsData } = useAdminCrossings(1, 100);

  // Deduplicate users by ID and filter out any invalid coordinates
  const trackedUsers = useMemo(() => {
    const raw = data?.users || [];
    const seen = new Map<string, MapUser & { resolvedStatus: MapUserStatus }>();
    for (const u of raw) {
      if (!u?.id || !isValidCoord(u.lat, u.lng)) continue;
      seen.set(u.id, {
        ...u,
        resolvedStatus: resolveUserStatus(u, nowMs),
      });
    }
    const order: Record<MapUserStatus, number> = { online: 0, recent: 1, offline: 2 };
    return Array.from(seen.values()).sort(
      (a, b) => order[a.resolvedStatus] - order[b.resolvedStatus]
    );
  }, [data?.users, nowMs]);

  const counts = useMemo(() => {
    let online = 0;
    let recent = 0;
    let offline = 0;
    for (const u of trackedUsers) {
      if (u.resolvedStatus === 'online') online++;
      else if (u.resolvedStatus === 'recent') recent++;
      else offline++;
    }
    return {
      all: trackedUsers.length,
      online,
      recent,
      offline,
    };
  }, [trackedUsers]);

  const visibleUsers = useMemo(() => {
    if (statusFilter === 'all') return trackedUsers;
    return trackedUsers.filter((u) => u.resolvedStatus === statusFilter);
  }, [trackedUsers, statusFilter]);

  const crossings = useMemo(
    () =>
      ((crossingsData?.items || []) as AdminCrossing[]).filter(
        (c) => c?.location && isValidCoord(c.location.lat, c.location.lng)
      ),
    [crossingsData]
  );

  const viewportPoints: ViewportPoint[] = useMemo(() => {
    if (view === 'users') {
      return visibleUsers.map((u) => ({ id: u.id, lat: u.lat, lng: u.lng }));
    }
    return crossings
      .filter((c): c is AdminCrossing & { location: { lat: number; lng: number } } => Boolean(c.location))
      .map((c) => ({
        id: String(c.id),
        lat: c.location.lat,
        lng: c.location.lng,
      }));
  }, [view, visibleUsers, crossings]);

  const handleRecenter = useCallback(() => {
    setRecenterSignal((s) => s + 1);
  }, []);

  const handleSelectUser = useCallback((u: MapUser) => {
    setFocusPoint((prev) => ({
      lat: u.lat,
      lng: u.lng,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col md:flex-row bg-[var(--admin-bg)]">
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-[var(--admin-card)] border-b md:border-r border-[var(--admin-border)] p-4 md:overflow-y-auto z-10 shrink-0 no-scrollbar flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-[var(--admin-text)]">Live Map</h1>
          <button
            type="button"
            onClick={handleRecenter}
            disabled={viewportPoints.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md text-[11px] font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors disabled:opacity-40"
            title="Fit all visible markers in viewport"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#CB3CFF]" />
            <span>Recenter</span>
          </button>
        </div>

        {/* View Toggle */}
        <div>
          <label className="text-[11px] font-medium text-[var(--admin-muted)] uppercase tracking-wider mb-1.5 block">
            View Mode
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setView('users')}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                view === 'users'
                  ? 'bg-[#CB3CFF] border-[#CB3CFF] text-[var(--admin-text)]'
                  : 'bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Users ({counts.all})</span>
            </button>
            <button
              type="button"
              onClick={() => setView('crossings')}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                view === 'crossings'
                  ? 'bg-[#CB3CFF] border-[#CB3CFF] text-[var(--admin-text)]'
                  : 'bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Crossings ({crossings.length})</span>
            </button>
          </div>
        </div>

        {view === 'crossings' && (
          <div>
            <label className="text-[11px] font-medium text-[var(--admin-muted)] uppercase tracking-wider mb-1.5 block">
              Crossing Radius
            </label>
            <div className="flex gap-2">
              {[1, 5, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDistance(d as 1 | 5 | 10)}
                  className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    distance === d
                      ? 'bg-[#00C2FF]/20 border-[#00C2FF]/40 text-[#00C2FF]'
                      : 'bg-[var(--admin-bg)] border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  {d}km
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Separate Status Counts */}
        {view === 'users' && (
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#14CA74]" />
                <span className="text-[10px] font-medium text-[var(--admin-muted)]">Online</span>
              </div>
              <p className="text-base font-bold text-[var(--admin-text)] leading-none">{counts.online}</p>
            </div>
            <div className="p-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-[#00C2FF]" />
                <span className="text-[10px] font-medium text-[var(--admin-muted)]">Recent</span>
              </div>
              <p className="text-base font-bold text-[var(--admin-text)] leading-none">{counts.recent}</p>
            </div>
            <div className="p-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2 h-2 rounded-full bg-[var(--admin-muted)]" />
                <span className="text-[10px] font-medium text-[var(--admin-muted)]">Offline</span>
              </div>
              <p className="text-base font-bold text-[var(--admin-text)] leading-none">{counts.offline}</p>
            </div>
          </div>
        )}

        {/* Status Filters */}
        {view === 'users' && (
          <div>
            <label className="text-[11px] font-medium text-[var(--admin-muted)] uppercase tracking-wider mb-1.5 block">
              Filter Users
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'online', label: 'Online' },
                  { key: 'recent', label: 'Recent' },
                  { key: 'offline', label: 'Offline' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`py-1.5 rounded text-[11px] font-medium transition-colors ${
                    statusFilter === tab.key
                      ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)] border border-[var(--admin-border-strong)]'
                      : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tracked Users List */}
        {view === 'users' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-medium text-[var(--admin-muted)] uppercase tracking-wider">
                Tracked Users ({visibleUsers.length})
              </label>
              <span
                className={`inline-flex items-center gap-1 text-[10px] ${
                  wsStatus === 'connected' ? 'text-[#14CA74]' : 'text-[var(--admin-muted)]'
                }`}
              >
                <Radio className="w-3 h-3" />
                {wsStatus === 'connected' ? 'Live WS' : '5s Poll'}
              </span>
            </div>

            <div className="space-y-2 max-h-[320px] md:max-h-none md:flex-1 overflow-y-auto pr-1 no-scrollbar">
              {isLoading ? (
                Array(3)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 p-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-lg animate-pulse"
                    >
                      <div className="w-8 h-8 rounded-full bg-[var(--admin-border)]" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 bg-[var(--admin-border)] rounded w-24" />
                        <div className="h-2.5 bg-[var(--admin-elevated)] rounded w-16" />
                      </div>
                    </div>
                  ))
              ) : isError ? (
                <div className="text-center py-6 px-3 border border-[#FF5A65]/30 bg-[#FF5A65]/10 rounded-lg">
                  <p className="text-xs text-[#FF5A65] mb-2">Failed to load location data</p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="px-3 py-1 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded text-[11px] text-[var(--admin-text)] hover:border-[#CB3CFF]"
                  >
                    Retry
                  </button>
                </div>
              ) : visibleUsers.length === 0 ? (
                <div className="text-center py-6 px-3 border border-dashed border-[var(--admin-border)] rounded-lg">
                  <MapPin className="w-5 h-5 text-[var(--admin-muted)] mx-auto mb-1.5 opacity-60" />
                  <p className="text-xs font-medium text-[var(--admin-muted)]">
                    {trackedUsers.length === 0
                      ? 'No tracked locations available'
                      : `No ${statusFilter} users found`}
                  </p>
                  <p className="text-[11px] text-[var(--admin-muted)] mt-1">
                    {trackedUsers.length === 0
                      ? 'Valid user coordinates will appear here once location sharing sends a ping.'
                      : 'Try switching the status filter above.'}
                  </p>
                </div>
              ) : (
                visibleUsers.map((user) => {
                  const fullName = nullString(user.full_name) || nullString(user.username);
                  const username = nullString(user.username);
                  const lastSeenText = formatLastSeen(user.last_updated, nowMs);

                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleSelectUser(user)}
                      className="w-full text-left flex items-center gap-2.5 p-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] hover:border-[#CB3CFF]/60 rounded-lg transition-colors"
                    >
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center overflow-hidden">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs font-semibold text-[var(--admin-text)]">
                              {(fullName || '?')[0]?.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--admin-bg)] ${
                            user.resolvedStatus === 'online'
                              ? 'bg-[#14CA74]'
                              : user.resolvedStatus === 'recent'
                              ? 'bg-[#00C2FF]'
                              : 'bg-[var(--admin-muted)]'
                          }`}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-semibold text-[var(--admin-text)] truncate">{fullName}</p>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium border shrink-0 ${statusBadgeClasses(
                              user.resolvedStatus
                            )}`}
                          >
                            {statusLabel(user.resolvedStatus)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1.5 mt-0.5">
                          <p className="text-[11px] text-[var(--admin-muted)] truncate">@{username}</p>
                          <span
                            className="inline-flex items-center gap-1 text-[10px] text-[var(--admin-muted)] shrink-0"
                            title={user.last_updated || undefined}
                          >
                            <Clock className="w-2.5 h-2.5" />
                            {lastSeenText}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Map */}
      <div className="flex-1 relative min-h-[400px]">
        <MapContainer
          center={NEUTRAL_WORLD_VIEW}
          zoom={2}
          className="h-full w-full z-0"
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapViewportController
            points={viewportPoints}
            focusPoint={focusPoint}
            recenterSignal={recenterSignal}
            filterKey={`${view}:${statusFilter}`}
          />

          {view === 'users' && (
            <MarkerClusterGroup chunkedLoading>
              {visibleUsers.map((user) => {
                const fullName = nullString(user.full_name) || nullString(user.username);
                const username = nullString(user.username);
                return (
                  <Marker
                    key={user.id}
                    position={[user.lat, user.lng]}
                    icon={statusIcons[user.resolvedStatus]}
                  >
                    <Popup>
                      <div className="text-center p-1 min-w-[140px]">
                        <p className="font-semibold text-gray-900">{fullName}</p>
                        <p className="text-xs text-gray-500 mb-1.5">@{username}</p>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            user.resolvedStatus === 'online'
                              ? 'bg-green-100 text-green-700'
                              : user.resolvedStatus === 'recent'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {statusLabel(user.resolvedStatus)}
                        </span>
                        <p className="text-[11px] text-gray-500 mt-1.5">
                          Last update: {formatLastSeen(user.last_updated, nowMs)}
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MarkerClusterGroup>
          )}

          {view === 'crossings' && (
            <>
              {crossings.map((crossing) =>
                crossing.location ? (
                  <Circle
                    key={`circle-${crossing.id}`}
                    center={[crossing.location.lat, crossing.location.lng]}
                    radius={distance * 1000}
                    pathOptions={{
                      color: '#CB3CFF',
                      fillColor: '#CB3CFF',
                      fillOpacity: 0.12,
                      weight: 1,
                    }}
                  />
                ) : null
              )}
              <MarkerClusterGroup chunkedLoading>
                {crossings.map((crossing) =>
                  crossing.location ? (
                    <Marker
                      key={`crossing-${crossing.id}`}
                      position={[crossing.location.lat, crossing.location.lng]}
                      icon={crossingIcon}
                    >
                      <Popup>
                        <div className="text-center p-1">
                          <p className="font-semibold text-gray-900">
                            @{nullString(crossing.userA?.username)} ↔ @{nullString(crossing.userB?.username)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(crossing.time).toLocaleString()}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  ) : null
                )}
              </MarkerClusterGroup>
            </>
          )}
        </MapContainer>

        {/* Floating Map Controls & Empty Overlay */}
        {viewportPoints.length > 0 && (
          <button
            type="button"
            onClick={handleRecenter}
            className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-2 bg-[var(--admin-card)]/95 border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-lg text-xs font-medium text-[var(--admin-text)] shadow-lg backdrop-blur-sm transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#CB3CFF]" />
            <span>Recenter Map</span>
          </button>
        )}

        {!isLoading && viewportPoints.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center p-4">
            <div className="bg-[var(--admin-card)]/90 border border-[var(--admin-border)] backdrop-blur-md rounded-xl px-5 py-4 text-center max-w-xs shadow-2xl">
              <MapPin className="w-6 h-6 text-[#CB3CFF] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[var(--admin-text)]">
                {view === 'users'
                  ? 'No location markers to display'
                  : 'No crossing markers to display'}
              </p>
              <p className="text-xs text-[var(--admin-muted)] mt-1">
                {view === 'users'
                  ? 'Valid user coordinates will automatically center here when available.'
                  : 'Recorded crossings with coordinates will appear here.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveMap;
