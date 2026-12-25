import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import type { PhotoEntry } from '../../types';
import { uploadPhotoDataUrl } from '../../services/keepsakeService';
import { playPhotoShutter, playSoftTap } from '../../utils/soundEffects';
import { validatePhotoInput } from '../../utils/validation';

interface PhotoGalleryWindowProps {
  photos: PhotoEntry[];
  onAddPhoto: (input: Omit<PhotoEntry, 'id'>) => Promise<void>;
  onDeletePhoto: (id: string) => Promise<void>;
}

export const PhotoGalleryWindow: React.FC<PhotoGalleryWindowProps> = ({
  photos,
  onAddPhoto,
  onDeletePhoto,
}) => {
  const [viewMode, setViewMode] = useState<'viewer' | 'grid'>('viewer');
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showUpload, setShowUpload] = useState(false);

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeIndex >= photos.length && photos.length > 0) {
      setActiveIndex(photos.length - 1);
    }
  }, [photos.length, activeIndex]);

  const currentPhoto = photos[activeIndex] ?? null;

  const goPrev = () => {
    if (photos.length === 0) return;
    playPhotoShutter();
    setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    if (photos.length === 0) return;
    playPhotoShutter();
    setActiveIndex((idx) => (idx + 1) % photos.length);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please pick a JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Please choose an image smaller than 4 MB.');
      return;
    }
    setUploadingFile(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const uploaded = await uploadPhotoDataUrl(dataUrl);
      setImageUrl(uploaded.url);
      if (!title) {
        setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validatePhotoInput({
      fileName: `photo_${String(photos.length + 1).padStart(2, '0')}.jpg`,
      title,
      caption,
      dateLabel,
      location,
      imageUrl,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    try {
      await onAddPhoto(check.data);
      setTitle('');
      setCaption('');
      setDateLabel('');
      setLocation('');
      setImageUrl('');
      setShowUpload(false);
      setViewMode('viewer');
      setActiveIndex(photos.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save photo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 space-y-3.5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#f5edf1] rounded-lg border border-[#e5d5de]">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setViewMode('viewer');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'viewer'
                ? 'bg-white text-[#2c2129] shadow-sm font-semibold'
                : 'text-[#6c5263] hover:text-[#2c2129]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Viewer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setViewMode('grid');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-white text-[#2c2129] shadow-sm font-semibold'
                : 'text-[#6c5263] hover:text-[#2c2129]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Folder ({photos.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowUpload((prev) => !prev);
            setError(null);
          }}
          className="retro-button inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#d8ebff] hover:bg-[#c3e0ff] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer whitespace-nowrap"
        >
          {showUpload ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showUpload ? 'Close' : 'Add Photo'}</span>
        </button>
      </div>

      {/* Add Photo Drawer */}
      {showUpload && (
        <form
          onSubmit={handleAddPhoto}
          className="p-4 rounded-lg bg-[#f9f6fb] border border-[#e1d4e8] space-y-3"
        >
          <p className="font-mono text-xs font-semibold text-[#4a3544]">Add to Our Photo Gallery</p>
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <label className="retro-button inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#f6eef9] text-xs font-mono font-medium text-[#2c2129] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingFile ? 'Uploading...' : 'Upload Photo File'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <span className="text-xs text-[#7c6173]">or paste an image link below</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="photo-url" className="block text-xs font-mono text-[#6b5364] mb-1">
                Photo URL
              </label>
              <input
                id="photo-url"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload a file above"
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="photo-title" className="block text-xs font-mono text-[#6b5364] mb-1">
                Title
              </label>
              <input
                id="photo-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Kyoto Autumn Walk"
                maxLength={120}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="photo-date" className="block text-xs font-mono text-[#6b5364] mb-1">
                Date
              </label>
              <input
                id="photo-date"
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="e.g. Oct 12, 2025"
                maxLength={40}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="photo-location" className="block text-xs font-mono text-[#6b5364] mb-1">
                Location
              </label>
              <input
                id="photo-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Arashiyama"
                maxLength={100}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="photo-caption" className="block text-xs font-mono text-[#6b5364] mb-1">
                Caption
              </label>
              <input
                id="photo-caption"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="A sweet line about this moment"
                maxLength={400}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || uploadingFile}
              className="retro-button px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Photo'}
            </button>
          </div>
        </form>
      )}

      {/* Empty state */}
      {photos.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-[#e1cdd7] rounded-lg">
          <p className="font-serif text-xl text-[#5e4757]">Your photo album is empty.</p>
          <p className="text-xs text-[#8a6d80] mt-1">
            Upload your favorite snapshots together using Add Photo above.
          </p>
        </div>
      ) : viewMode === 'viewer' && currentPhoto ? (
        /* Classic Retro Photo Viewer matching the reference video */
        <div className="space-y-3">
          <div className="relative w-full h-[235px] rounded-lg overflow-hidden border border-[#4a3746] bg-[#1a161c]">
            {failedImages[currentPhoto.id] ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#2d2230] to-[#1a161c] text-[#f5dce6]">
                <ImageIcon className="w-8 h-8 mb-2 opacity-70" />
                <p className="font-serif text-lg">{currentPhoto.title}</p>
                <p className="text-xs font-mono opacity-75 mt-1">{currentPhoto.fileName}</p>
              </div>
            ) : (
              <img
                src={currentPhoto.imageUrl}
                alt={currentPhoto.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [currentPhoto.id]: true }))
                }
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Caption & metadata */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h3 className="font-serif text-xl font-semibold text-[#2c2129] leading-snug">
                {currentPhoto.title}
              </h3>
              <p className="text-sm text-[#4c3948] mt-0.5 leading-relaxed">
                {currentPhoto.caption}
              </p>
              <p className="text-[11px] font-mono text-[#84677a] mt-1">
                <span>{currentPhoto.fileName}</span>
                <span aria-hidden="true"> · </span>
                <span>{currentPhoto.dateLabel}</span>
                {currentPhoto.location && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{currentPhoto.location}</span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onDeletePhoto(currentPhoto.id)}
              aria-label={`Delete photo "${currentPhoto.title}"`}
              className="p-2 rounded-md text-[#9a7e90] hover:text-[#b42352] hover:bg-[#fff0f4] transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Prev / Counter / Next bar */}
          <div className="flex items-center justify-center gap-4 pt-2 border-t border-[#f0e4ea]">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="retro-button w-10 h-10 rounded-md bg-white hover:bg-[#f7eaf0] flex items-center justify-center text-[#2c2129] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span
              data-testid="photo-counter"
              className="font-mono text-xs font-semibold text-[#4a3746] tabular-nums min-w-[54px] text-center"
            >
              {activeIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="retro-button w-10 h-10 rounded-md bg-white hover:bg-[#f7eaf0] flex items-center justify-center text-[#2c2129] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Retro Folder Grid View */
        <div className="grid grid-cols-2 gap-2.5">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                playPhotoShutter();
                setActiveIndex(index);
                setViewMode('viewer');
              }}
              className="group text-left rounded-lg border border-[#e3d1dc] hover:border-[#4a3746] bg-white overflow-hidden transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d4608c]"
            >
              <div className="aspect-[4/3] w-full bg-[#1a161c] overflow-hidden">
                {failedImages[photo.id] ? (
                  <div className="w-full h-full flex items-center justify-center text-[#f5dce6]">
                    <ImageIcon className="w-6 h-6 opacity-70" />
                  </div>
                ) : (
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                    }
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-2.5">
                <p className="font-mono text-[11px] font-medium text-[#3b2937] truncate">
                  {photo.fileName}
                </p>
                <p className="text-xs text-[#7c6173] truncate mt-0.5">{photo.title}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
