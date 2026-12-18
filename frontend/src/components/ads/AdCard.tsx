import { useEffect, useRef, type FC } from 'react';
import { ExternalLink } from 'lucide-react';
import type { AdItem } from '../../types/ad';
import { sendAdImpression, openAdDestination } from '../../services/ads';
import { getMediaUrl } from '../../utils/media';

const AdCard: FC<{ ad: AdItem }> = ({ ad }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          sendAdImpression(ad.token, ad.expires_at);
        });
      },
      { threshold: 0.5 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ad.token, ad.expires_at]);

  const media = ad.media_url ? getMediaUrl(ad.media_url) : '';

  return (
    <div
      ref={ref}
      data-testid="ad-card"
      className="flex flex-col bg-bg-card md:rounded-[16px] border-b md:border border-border-base/40 shadow-sm overflow-hidden mb-4"
    >
      <div className="flex items-center justify-between px-4 sm:px-5 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted border border-border-base rounded px-1.5 py-0.5">
            Sponsored
          </span>
          {ad.advertiser_name && (
            <span className="text-[14px] font-medium text-text-base">{ad.advertiser_name}</span>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-4">
        {ad.headline && (
          <p className="text-text-base text-[17px] font-semibold leading-relaxed mb-1">{ad.headline}</p>
        )}
        {ad.caption && (
          <p className="text-text-base/80 text-[14px] leading-relaxed whitespace-pre-wrap mb-3">{ad.caption}</p>
        )}
        {media && ad.kind !== 'video' && (
          <img src={media} alt={ad.headline || 'Advertisement'} className="w-full rounded-[16px] border border-border-base/50 object-cover max-h-[70vh]" />
        )}
        {media && ad.kind === 'video' && (
          <video src={media} controls playsInline className="w-full rounded-[16px] border border-border-base/50 max-h-[70vh] bg-black" />
        )}

        {ad.destination_url && (
          <button
            type="button"
            onClick={() => openAdDestination(ad.token, ad.destination_url)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-brand-gradient text-white rounded-[14px] font-bold text-[14px] shadow hover:scale-[1.02] active:scale-95 transition-all"
          >
            {ad.cta_label || 'Learn more'}
            <ExternalLink className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default AdCard;
