import { useCallback, useEffect, useState, type FC } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Hash } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PostCard from '../../components/post/PostCard';

const HashtagView: FC = () => {
  const { name } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const tag = (() => {
    try {
      return decodeURIComponent(name || '').replace(/^#/, '').trim().toLowerCase();
    } catch {
      return (name || '').replace(/^#/, '').trim().toLowerCase();
    }
  })();

  const [posts, setPosts] = useState<any[]>([]);
  const [info, setInfo] = useState<{ name: string; posts_count: number; reels_count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHashtag = useCallback(async () => {
    if (!tag) {
      setError('Hashtag not found');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [infoRes, postsRes] = await Promise.all([
        api.get(`/hashtags/${encodeURIComponent(tag)}`),
        api.get(`/hashtags/${encodeURIComponent(tag)}/posts`, { params: { page: 1, page_size: 20 } }),
      ]);
      setInfo(infoRes.data || null);
      setPosts(postsRes.data?.posts || []);
    } catch (err: any) {
      console.error('Failed to load hashtag:', err);
      setPosts([]);
      setInfo(null);
      setError(err?.response?.status === 404 ? 'Hashtag not found' : 'Could not load this hashtag');
    } finally {
      setLoading(false);
    }
  }, [tag]);

  useEffect(() => {
    loadHashtag();
  }, [loadHashtag]);

  return (
    <div className="h-full w-full bg-bg-base overflow-y-auto no-scrollbar transition-colors duration-300">
      <div className="sticky top-0 z-20 bg-bg-base/90 backdrop-blur-xl border-b border-border-base/40">
        <div className="max-w-xl mx-auto px-3 sm:px-4 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-bg-card/70 border border-border-base/30 text-text-base hover:bg-bg-card transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-primary/10 text-primary">
            <Hash className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-black text-text-base truncate">#{tag}</h1>
            {info && (
              <p className="text-xs font-medium text-text-muted mt-0.5">
                {info.posts_count?.toLocaleString() || 0} {(info.posts_count || 0) === 1 ? 'post' : 'posts'}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-0 sm:px-4 pb-6 flex flex-col">
        {loading ? (
          <div className="w-full flex justify-center py-20">
            <div className="w-9 h-9 rounded-full border-[3px] border-border-base border-t-primary animate-spin" />
          </div>
        ) : error ? (
          <div className="w-full flex flex-col items-center justify-center text-center py-20 px-6">
            <div className="w-16 h-16 rounded-full bg-bg-card/70 border border-border-base/30 flex items-center justify-center mb-4">
              <Hash className="w-7 h-7 text-primary" />
            </div>
            <p className="text-base font-bold text-text-base">{error}</p>
            <p className="text-sm text-text-muted mt-1">Try another hashtag.</p>
            <button
              type="button"
              onClick={() => navigate('/dashboard/home')}
              className="mt-5 px-6 py-2.5 rounded-full bg-brand-gradient text-white text-sm font-bold cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="w-full flex flex-col items-center justify-center text-center py-20 px-6">
            <div className="w-16 h-16 rounded-full bg-bg-card/70 border border-border-base/30 flex items-center justify-center mb-4">
              <Hash className="w-7 h-7 text-primary" />
            </div>
            <p className="text-base font-bold text-text-base">No posts yet for #{tag}</p>
            <p className="text-sm text-text-muted mt-1">Posts with this hashtag will show up here.</p>
          </div>
        ) : (
          posts.map((post: any) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserID={user?.id}
              onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default HashtagView;
