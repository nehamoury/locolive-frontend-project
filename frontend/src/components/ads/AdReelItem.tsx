import { useEffect, type FC } from 'react';
import { ExternalLink } from 'lucide-react';
import type { AdItem } from '../../types/ad';
import { sendAdImpression, openAdDestination } from '../../services/ads';
import { getMediaUrl } from '../../utils/media';

const AdReelItem: FC<{ ad: AdItem; isActive: boolean }> = ({ ad, isActive }) => {
  useEffect(() => {
    if (isActive) sendAdImpression(ad.token, ad.expires_at);
  }, [isActive, ad.token, ad.expires_at]);

  const media = ad.media_url ? getMediaUrl(ad.media_url) : '';

  return (
    <div
      data-testid="ad-reel"
      className="relative w-full h-[100dvh] md:h-full bg-black snap-start snap-always overflow-hidden flex items-center justify-center flex-shrink-0"
    >
      {media && ad.kind === 'video' ? (
        <video
          src={media}
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay={isActive}
          loop
          muted
          playsInline
          controls={isActive}
        />
      ) : media ? (
        <img src={media} alt={ad.headline || 'Advertisement'} className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gray-900" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black pointer-events-none" />

      <div className="absolute top-4 left-4 z-20">
        <span className="text-[11px] font-bold uppercase tracking-widest text-white bg-black/50 border border-white/30 rounded px-1.5 py-0.5">
          Sponsored
        </span>
      </div>

      <div className="absolute bottom-16 left-4 right-16 z-20 flex flex-col gap-2">
        {ad.advertiser_name && (
          <p className="text-white font-black text-[14px] drop-shadow-md">{ad.advertiser_name}</p>
        )}
        {ad.headline && <p className="text-white text-[16px] font-bold drop-shadow-md">{ad.headline}</p>}
        {ad.caption && <p className="text-white/90 text-[13px] drop-shadow-md">{ad.caption}</p>}
        {ad.destination_url && (
          <button
            type="button"
            onClick={() => openAdDestination(ad.token, ad.destination_url)}
            className="mt-2 w-fit inline-flex items-center gap-2 px-4 py-2.5 bg-white text-black rounded-full font-bold text-[13px] shadow hover:scale-105 active:scale-95 transition-all"
          >
            {ad.cta_label || 'Learn more'}
            <ExternalLink className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default AdReelItem;
