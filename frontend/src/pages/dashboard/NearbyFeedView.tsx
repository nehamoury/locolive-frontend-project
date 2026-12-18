import { useState, useEffect, useCallback, useRef, type FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Loader2, Play } from 'lucide-react';
import { useInView } from 'react-intersection-observer';
import api from '../../services/api';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAuth } from '../../context/AuthContext';
import PostCard from '../../components/post/PostCard';
import { getMediaUrl } from '../../utils/media';

const RADIUS_OPTIONS = [1, 5, 25, 50] as const;
const PAGE_LIMIT = 20;

interface NearbyFeedData {
  posts?: any[];
  reels?: any[];
  posts_next_cursor?: string | null;
  reels_next_cursor?: string | null;
}

const NearbyFeedView: FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { position, error: geoError } = useGeolocation(true);
  const { ref: loadMoreRef, inView } = useInView();

  const [radiusKm, setRadiusKm] = useState<number>(RADIUS_OPTIONS[1]);
  const [posts, setPosts] = useState<any[]>([]);
  const [reels, setReels] = useState<any[]>([]);
  const [postsCursor, setPostsCursor] = useState<string | null>(null);
  const [reelsCursor, setReelsCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lat = position?.lat;
  const lng = position?.lng;
  // Refetch only when the coarse location cell or radius changes, not on every GPS tick.
  const locationKey = lat !== undefined && lng !== undefined ? `${lat.toFixed(2)},${lng.toFixed(2)}` : null;
  const feedKey = locationKey !== null ? `${locationKey}:${radiusKm}` : null;
  const requestKeyRef = useRef(feedKey);
  requestKeyRef.current = feedKey;

  const fetchPage = useCallback(
    async (isLoadMore: boolean) => {
      if (lat === undefined || lng === undefined) return;
      if (isLoadMore && (!hasMore || loadingMore)) return;

      const key = feedKey;
      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params: Record<string, string | number> = {
          lat,
          lng,
          radius_km: radiusKm,
          type: 'all',
          limit: PAGE_LIMIT,
        };
        if (isLoadMore) {
          if (postsCursor) params.cursor = postsCursor;
          if (reelsCursor) params.reels_cursor = reelsCursor;
        }

        const res = await api.get<NearbyFeedData>('/feed/nearby', { params });
        if (requestKeyRef.current !== key) return;

        const data = res.data || {};
        const newPosts = data.posts ?? [];
        const newReels = data.reels ?? [];

        setPosts((prev) => {
          if (!isLoadMore) return newPosts;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...newPosts.filter((p) => !seen.has(p.id))];
        });
        setReels((prev) => {
          if (!isLoadMore) return newReels;
          const seen = new Set(prev.map((r) => r.id));
          return [...prev, ...newReels.filter((r) => !seen.has(r.id))];
        });

        const nextPostsCursor = data.posts_next_cursor || null;
        const nextReelsCursor = data.reels_next_cursor || null;
        setPostsCursor(nextPostsCursor);
        setReelsCursor(nextReelsCursor);
        setHasMore(!!(nextPostsCursor || nextReelsCursor));
      } catch (err: any) {
        if (requestKeyRef.current !== key) return;
        setError(err?.response?.data?.error || err?.message || 'Failed to load nearby feed');
      } finally {
        if (requestKeyRef.current === key) {
          if (isLoadMore) setLoadingMore(false);
          else setLoading(false);
        }
      }
    },
    [lat, lng, feedKey, radiusKm, hasMore, loadingMore, postsCursor, reelsCursor]
  );

  useEffect(() => {
    if (feedKey === null) return;
    setPosts([]);
    setReels([]);
    setPostsCursor(null);
    setReelsCursor(null);
    setHasMore(false);
    setLoadingMore(false);
    void fetchPage(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedKey]);

  useEffect(() => {
    if (inView && hasMore && !loading && !loadingMore) {
      void fetchPage(true);
    }
  }, [inView, hasMore, loading, loadingMore, fetchPage]);

  const locating = !position && !geoError;

  return (
    <div className="flex flex-col w-full bg-transparent">
      <div className="w-full px-4 py-6 flex flex-col items-center">
        <div className="w-full max-w-xl flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-black text-text-base">Nearby Feed</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-text-muted uppercase tracking-widest">Radius</span>
            <div className="flex gap-1">
              {RADIUS_OPTIONS.map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setRadiusKm(km)}
                  disabled={km === radiusKm}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    km === radiusKm
                      ? 'bg-primary text-white'
                      : 'bg-bg-card text-text-muted hover:text-text-base'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
          </div>

          {geoError && !position && (
            <p className="text-sm text-red-500">{geoError}</p>
          )}

          {(loading || locating) && (
            <div className="w-full flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {error && <p className="text-sm text-red-500">{error}</p>}

          {!loading && !locating && !error && posts.length === 0 && reels.length === 0 && (
            <p className="text-sm text-text-muted">No nearby posts or reels found.</p>
          )}

          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserID={user?.id} />
          ))}

          {reels.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold text-text-muted uppercase tracking-widest mb-2">
                Nearby Reels
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {reels.map((reel) => (
                  <button
                    key={reel.id}
                    onClick={() => navigate('/dashboard/reels')}
                    className="aspect-[9/16] bg-bg-card rounded-xl overflow-hidden relative group"
                  >
                    {reel.video_url ? (
                      <video
                        src={getMediaUrl(reel.video_url)}
                        className="w-full h-full object-cover"
                        muted
                        loop
                        playsInline
                        autoPlay
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-muted text-xs">
                        Reel
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-8 h-8 text-white drop-shadow" />
                    </div>
                    {typeof reel.distance_meters === 'number' && (
                      <span className="absolute bottom-1 left-1 text-[10px] font-bold text-white bg-black/50 px-1.5 py-0.5 rounded">
                        {Math.round(reel.distance_meters)}m
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasMore && (
            <div ref={loadMoreRef} className="w-full py-8 flex justify-center items-center">
              {loadingMore && (
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NearbyFeedView;
