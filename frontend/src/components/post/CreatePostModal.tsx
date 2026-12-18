import { useState, useRef, type FC, useEffect } from 'react';
import { X, ArrowLeft, Camera, Type, MapPin, Zap, Clock, Video, ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import UniversalCropModal from '../ui/UniversalCropModal';
import { uploadManager } from '../../sdk/UploadSDK';
import type { UploadState } from '../../sdk/UploadSDK/Types';
import { useAuth } from '../../context/AuthContext';
import { getMediaUrl } from '../../utils/media';
import { cropToFile } from '../../utils/cropImage';
import type { Area } from 'react-easy-crop';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onRequestReelModal?: () => void;
}

type PostType = 'story' | 'post' | 'reel';
type Step = 1 | 2 | 3;

interface CropSettings {
  ratio: string;
  zoom: number;
  position: { x: number; y: number };
  pixelCrop?: Area;
}

const RATIOS = [
  { label: 'Original', value: 'original', aspect: null },
  { label: '1:1', value: '1/1', aspect: 1 },
  { label: '4:5', value: '4/5', aspect: 4 / 5 },
  { label: '16:9', value: '16/9', aspect: 16 / 9 },
  { label: '9:16', value: '9/16', aspect: 9 / 16 },
];

const MAX_CAPTION = 2200;

const CreatePostModal: FC<CreatePostModalProps> = ({ isOpen, onClose, onSuccess, onRequestReelModal }) => {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>(1);
  const [postType, setPostType] = useState<PostType>(() => {
    return (localStorage.getItem('draft_postType') as PostType) || 'post';
  });
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'text'>('image');
  const [caption, setCaption] = useState(() => localStorage.getItem('draft_caption') || '');
  const [bodyText, setBodyText] = useState(() => localStorage.getItem('draft_bodyText') || '');
  const [locationName, setLocationName] = useState(() => localStorage.getItem('draft_location') || '');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>('preparing');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropSettings, setCropSettings] = useState<CropSettings>({ ratio: 'original', zoom: 1, position: { x: 0, y: 0 } });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('draft_postType', postType);
    localStorage.setItem('draft_caption', caption);
    localStorage.setItem('draft_bodyText', bodyText);
    localStorage.setItem('draft_location', locationName);
  }, [postType, caption, bodyText, locationName]);

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
    } else {
      setStep(1);
      setError('');
    }
  }, [isOpen]);

  const resetMedia = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setCropSettings({ ratio: 'original', zoom: 1, position: { x: 0, y: 0 } });
  };

  const handleClose = () => {
    if (uploading) return;
    resetMedia();
    setCaption('');
    setBodyText('');
    setLocationName('');
    setError('');
    onClose();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setMediaType(file.type.startsWith('video') ? 'video' : 'image');
    setCropSettings({ ratio: postType === 'story' ? '9/16' : 'original', zoom: 1, position: { x: 0, y: 0 } });
    setError('');
    if (file.type.startsWith('image/')) setIsCropModalOpen(true);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setError('Please choose an image or a video.');
      return;
    }
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setMediaType(file.type.startsWith('video') ? 'video' : 'image');
    setCropSettings({ ratio: 'original', zoom: 1, position: { x: 0, y: 0 } });
    setError('');
  };

  const openCropper = (ratio?: string) => {
    if (ratio) setCropSettings((prev) => ({ ...prev, ratio }));
    setIsCropModalOpen(true);
  };

  const handleTypeChange = (key: PostType) => {
    if (key === 'reel' && onRequestReelModal) {
      onRequestReelModal();
      return;
    }
    setPostType(key);
    setStep(1);
  };

  const goNext = () => {
    if (step === 1) {
      if (mediaType === 'text') {
        if (!bodyText.trim()) {
          setError('Please write something for your text post.');
          return;
        }
      } else if (!mediaFile) {
        setError('Please select an image or video first.');
        return;
      }
      setError('');
      if (mediaType === 'image' && mediaFile) {
        openCropper(cropSettings.ratio);
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      setError('');
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (uploading) return;
    if (mediaType !== 'text' && !mediaFile) {
      setError('Please select an image or video.');
      return;
    }
    if (mediaType === 'text' && bodyText.trim() === '') {
      setError('Please write something for your text post.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      let mediaUrl = '';
      const hasMedia = mediaType !== 'text' && !!mediaFile;

      if (hasMedia && mediaFile) {
        const fileToUpload =
          mediaType === 'image' ? await cropToFile(mediaFile, cropSettings.pixelCrop) : mediaFile;

        const result = await uploadManager.startUpload(
          fileToUpload,
          mediaType as 'image' | 'video',
          { context: postType === 'story' ? 'story' : 'feed' },
          (event) => {
            setUploadState(event.state);
            if (event.percent !== undefined) setUploadProgress(event.percent);
          }
        );

        mediaUrl = result.url;
      }

      let lat = 28.6139;
      let lng = 77.209;
      let hasLocation = false;
      if (postType === 'story') {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
          );
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          hasLocation = true;
        } catch {
          /* use defaults */
        }
      }

      const cropPoly = cropSettings.pixelCrop
        ? { ratio: cropSettings.ratio, zoom: cropSettings.zoom, position: cropSettings.position }
        : undefined;

      if (postType === 'story') {
        await api.post('/stories', {
          media_url: mediaUrl,
          media_type: mediaType,
          caption,
          latitude: lat,
          longitude: lng,
          crop_settings: cropPoly,
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        });
      } else {
        await api.post('/posts', {
          media_url: mediaType === 'text' ? '' : mediaUrl,
          media_type: mediaType,
          caption,
          body_text: bodyText,
          location_name: locationName,
          has_location: hasLocation,
          latitude: lat,
          longitude: lng,
          crop_settings: cropPoly,
        });
      }

      ['draft_postType', 'draft_caption', 'draft_bodyText', 'draft_location'].forEach((key) =>
        localStorage.removeItem(key)
      );

      setCaption('');
      setBodyText('');
      setLocationName('');
      resetMedia();
      onSuccess?.();
      window.location.reload();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const activeRatio = RATIOS.find((r) => r.value === cropSettings.ratio) || RATIOS[0];
  const username = user?.username || 'you';
  const avatar = user?.avatar_url ? getMediaUrl(user.avatar_url) : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-stretch md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4"
          onClick={(e) => e.target === e.currentTarget && handleClose()}
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-bg-card rounded-none md:rounded-2xl w-full md:max-w-xl h-full md:h-auto md:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col border border-border-base"
          >
            {/* Header */}
            <div className="grid grid-cols-3 items-center px-4 py-3 border-b border-border-base">
              <div className="flex items-center">
                {step > 1 ? (
                  <button
                    onClick={() => setStep((step === 3 ? 2 : 1) as Step)}
                    className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-bg-base transition-colors"
                    aria-label="Back"
                  >
                    <ArrowLeft className="w-5 h-5 text-text-base" />
                  </button>
                ) : (
                  <button
                    onClick={handleClose}
                    className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-bg-base transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5 text-text-base" />
                  </button>
                )}
              </div>
              <h2 className="text-base font-bold text-text-base text-center">
                {step === 1 ? 'Create new post' : step === 2 ? 'Crop' : 'New post'}
              </h2>
              <div className="flex justify-end">
                {step < 3 ? (
                  <button
                    onClick={goNext}
                    disabled={mediaType !== 'text' && !mediaFile}
                    className="text-sm font-bold text-[#3897F0] disabled:text-text-muted disabled:cursor-not-allowed hover:opacity-80"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={uploading}
                    className="text-sm font-bold text-[#3897F0] disabled:text-text-muted disabled:cursor-not-allowed hover:opacity-80"
                  >
                    {uploading ? 'Sharing...' : 'Share'}
                  </button>
                )}
              </div>
            </div>

            <div className="px-4 md:px-6 py-5 flex-1 overflow-y-auto no-scrollbar">
              {/* Step 1: select */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex gap-2 p-1 bg-bg-base rounded-xl">
                    {([
                      { key: 'story', label: 'Story', icon: Zap },
                      { key: 'post', label: 'Post', icon: Clock },
                      { key: 'reel', label: 'Reel', icon: Video },
                    ] as const).map(({ key, label, icon: Icon }) => (
                      <button
                        key={key}
                        onClick={() => handleTypeChange(key as PostType)}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                          postType === key ? 'bg-bg-card shadow-sm text-text-base' : 'text-text-muted hover:text-text-base'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    {(['image', 'video', 'text'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setMediaType(t);
                          if (t === 'text') resetMedia();
                        }}
                        className={`flex-1 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                          mediaType === t
                            ? 'bg-[#3897F0] text-white'
                            : 'bg-bg-base text-text-muted hover:text-text-base'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {mediaType !== 'text' ? (
                    <>
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragActive(true);
                        }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={handleDrop}
                        className={`aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors overflow-hidden relative ${
                          dragActive ? 'border-[#3897F0] bg-[#3897F0]/5' : 'border-border-base bg-bg-base hover:bg-bg-base/70'
                        }`}
                      >
                        <div className="w-16 h-16 rounded-full bg-bg-card flex items-center justify-center mb-3 shadow-sm">
                          {mediaType === 'video' ? (
                            <Video className="w-7 h-7 text-text-muted" />
                          ) : (
                            <Camera className="w-7 h-7 text-text-muted" />
                          )}
                        </div>
                        <p className="text-sm font-bold text-text-base">Select from computer</p>
                        <p className="text-xs text-text-muted mt-1">or drag a file here</p>
                        <p className="text-[11px] text-text-muted mt-3">
                          {mediaType === 'video' ? 'MP4, MOV' : 'JPG, PNG, WEBP'}
                        </p>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={mediaType === 'video' ? 'video/*' : 'image/*'}
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                    </>
                  ) : (
                    <div className="rounded-xl bg-bg-base border border-border-base p-5 min-h-[200px]">
                      <Type className="w-5 h-5 text-text-muted mb-3" />
                      <textarea
                        value={bodyText}
                        onChange={(e) => setBodyText(e.target.value)}
                        placeholder="What's on your mind?"
                        className="w-full bg-transparent resize-none outline-none text-text-base font-medium text-lg placeholder:text-text-muted"
                        rows={6}
                        maxLength={MAX_CAPTION}
                      />
                    </div>
                  )}

                  <p className="text-xs text-text-muted text-center">
                    {postType === 'story' ? 'Stories disappear after 24 hours' : 'Posts stay on your profile'}
                  </p>
                </div>
              )}

              {/* Step 2: edit */}
              {step === 2 && mediaPreview && (
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <div
                      className="bg-black rounded-lg overflow-hidden flex items-center justify-center w-full max-w-md"
                      style={{ aspectRatio: activeRatio.aspect ?? 1 }}
                    >
                      {mediaType === 'video' ? (
                        <video src={mediaPreview} className="w-full h-full object-contain" muted loop autoPlay playsInline />
                      ) : (
                        <img src={mediaPreview} alt="Preview" className="w-full h-full object-contain" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-4 text-text-base">
                    <button
                      onClick={() => setIsCropModalOpen(true)}
                      className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-bg-base transition-colors"
                    >
                      <ImageIcon className="w-5 h-5" />
                      <span className="text-[11px] font-semibold">Crop</span>
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-bg-base transition-colors"
                    >
                      <Camera className="w-5 h-5" />
                      <span className="text-[11px] font-semibold">Change</span>
                    </button>
                  </div>

                  <div className="flex gap-2 overflow-x-auto no-scrollbar justify-center">
                    {RATIOS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => {
                          setCropSettings((prev) => ({ ...prev, ratio: r.value, pixelCrop: undefined, zoom: 1, position: { x: 0, y: 0 } }));
                          if (mediaType === 'image') openCropper(r.value);
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                          cropSettings.ratio === r.value
                            ? 'bg-[#3897F0] text-white'
                            : 'bg-bg-base text-text-muted hover:text-text-base'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: caption */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-bg-base overflow-hidden shrink-0 flex items-center justify-center">
                      {avatar ? (
                        <img src={avatar} alt={username} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-bold text-text-base">{username.slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-text-base mb-1">{username}</p>
                      <textarea
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder="Write a caption..."
                        className="w-full bg-transparent resize-none outline-none text-sm text-text-base placeholder:text-text-muted"
                        rows={5}
                        maxLength={MAX_CAPTION}
                        autoFocus
                      />
                      <p className="text-[11px] text-text-muted text-right">{caption.length}/{MAX_CAPTION}</p>
                    </div>
                  </div>

                  {postType === 'post' && (
                    <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-bg-base border border-border-base">
                      <MapPin className="w-4 h-4 text-text-muted shrink-0" />
                      <input
                        type="text"
                        value={locationName}
                        onChange={(e) => setLocationName(e.target.value)}
                        placeholder="Add location"
                        className="flex-1 bg-transparent outline-none text-sm text-text-base placeholder:text-text-muted"
                      />
                    </div>
                  )}

                  {error && <p className="text-sm text-red-500 font-medium text-center">{error}</p>}

                  <button
                    onClick={handleSubmit}
                    disabled={uploading}
                    className="w-full py-3.5 bg-[#3897F0] text-white rounded-xl font-bold text-base disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                  >
                    {uploading ? (
                      <span className="flex items-center gap-2 justify-center">
                        <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                        {uploadState === 'compressing' && 'Optimizing...'}
                        {uploadState === 'uploading' && `Uploading ${uploadProgress}%...`}
                        {uploadState === 'processing' && 'Finishing up...'}
                        {!['compressing', 'uploading', 'processing'].includes(uploadState) && 'Preparing...'}
                      </span>
                    ) : postType === 'story' ? (
                      'Share Story'
                    ) : (
                      'Share Post'
                    )}
                  </button>
                </div>
              )}

              {error && step !== 3 && <p className="text-sm text-red-500 font-medium text-center mt-3">{error}</p>}
            </div>
          </motion.div>
        </motion.div>
      )}

      {mediaFile && (
        <UniversalCropModal
          key={`${mediaPreview}-${cropSettings.ratio}-${String(isCropModalOpen)}`}
          isOpen={isCropModalOpen}
          file={mediaFile}
          initialRatio={cropSettings.ratio}
          onConfirm={(settings) => {
            setCropSettings(settings);
            setIsCropModalOpen(false);
            setStep(2);
          }}
          onCancel={() => setIsCropModalOpen(false)}
        />
      )}
    </AnimatePresence>
  );
};

export default CreatePostModal;
