import React, { useEffect, useState } from 'react';
import { MapPin, Minus, Plus, Trash2, X } from 'lucide-react';
import type { MapPinEntry, PhotoEntry } from '../../types';
import { playPinDrop, playSoftTap } from '../../utils/soundEffects';
import { validateMapPinInput } from '../../utils/validation';

interface MemoryMapAppProps {
  mapPins: MapPinEntry[];
  photos: PhotoEntry[];
  onAddMapPin: (input: Omit<MapPinEntry, 'id'>) => Promise<void>;
  onDeleteMapPin: (id: string) => Promise<void>;
}

export const MemoryMapApp: React.FC<MemoryMapAppProps> = ({
  mapPins,
  photos,
  onAddMapPin,
  onDeleteMapPin,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(mapPins[0]?.id ?? null);
  const [zoom, setZoom] = useState(1);
  const [addingMode, setAddingMode] = useState(false);
  const [draftX, setDraftX] = useState(52);
  const [draftY, setDraftY] = useState(46);

  const [placeName, setPlaceName] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [caption, setCaption] = useState('');
  const [photoUrl, setPhotoUrl] = useState(photos[0]?.imageUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedId && !mapPins.some((p) => p.id === selectedId)) {
      setSelectedId(mapPins[0]?.id ?? null);
    } else if (!selectedId && mapPins.length > 0) {
      setSelectedId(mapPins[0].id);
    }
  }, [mapPins, selectedId]);

  const selectedPin = mapPins.find((p) => p.id === selectedId) ?? mapPins[0] ?? null;

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!addingMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.round(Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100)));
    setDraftX(xPct);
    setDraftY(yPct);
    playPinDrop();
  };

  const handleAddPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateMapPinInput({
      placeName,
      dateLabel,
      caption,
      photoUrl,
      xPercent: draftX,
      yPercent: draftY,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onAddMapPin(check.data);
      setPlaceName('');
      setDateLabel('');
      setCaption('');
      setAddingMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save map pin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] text-[#8a6d80] tabular-nums">
            {mapPins.length} pinned {mapPins.length === 1 ? 'place' : 'places'}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] leading-tight">
            Memory Map
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddingMode((prev) => !prev);
            setError(null);
          }}
          className="retro-button inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-md bg-[#ffe7a3] hover:bg-[#ffdc7c] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer shrink-0"
        >
          {addingMode ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{addingMode ? 'Cancel' : 'Pin a Place'}</span>
        </button>
      </div>

      {/* Illustrated Warm Parchment Map Canvas matching the video */}
      <div className="relative rounded-xl border-2 border-[#4a3746] overflow-hidden bg-[#efe4cc] h-[250px] select-none shadow-sm">
        <div
          onClick={handleMapClick}
          className={`relative w-full h-full memory-map-parchment transition-transform duration-300 origin-center ${
            addingMode ? 'cursor-crosshair' : ''
          }`}
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Illustrated coastline, river, & parks SVG */}
          <svg
            viewBox="0 0 360 250"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 0H126C112 36 122 68 96 98C72 126 32 134 0 156V0Z"
              fill="#d5e9ea"
            />
            <path
              d="M275 250C286 212 316 192 360 178V250H275Z"
              fill="#d5e9ea"
            />
            <path
              d="M95 96C140 112 162 152 214 148C254 145 278 178 308 212"
              stroke="#c2dfe2"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="222" cy="72" rx="44" ry="26" fill="#ddecc9" />
            <ellipse cx="110" cy="196" rx="38" ry="22" fill="#ddecc9" />
            <path
              d="M84 115 Q 152 62, 224 108 T 288 158"
              stroke="#c99bb0"
              strokeWidth="2"
              strokeDasharray="4 4"
              fill="none"
            />
          </svg>

          {/* Existing photo-thumbnail pins */}
          {mapPins.map((pin) => {
            const active = selectedPin?.id === pin.id && !addingMode;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  playPinDrop();
                  setSelectedId(pin.id);
                  setAddingMode(false);
                }}
                aria-label={`Inspect pinned place ${pin.placeName}`}
                style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                className={`absolute -translate-x-1/2 -translate-y-full group cursor-pointer transition-transform ${
                  active ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-lg overflow-hidden border-2 bg-white shadow-md ${
                    active ? 'border-[#e5598a] ring-2 ring-[#f5b4cc]' : 'border-[#4a3746]'
                  }`}
                >
                  {pin.photoUrl ? (
                    <img
                      src={pin.photoUrl}
                      alt={pin.placeName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#fce6ef] text-[#e5598a]">
                      <MapPin className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div
                  className={`w-2.5 h-2.5 mx-auto -mt-1.5 rotate-45 border-r-2 border-b-2 bg-white ${
                    active ? 'border-[#e5598a]' : 'border-[#4a3746]'
                  }`}
                />
              </button>
            );
          })}

          {/* Draft pin preview when placing a new pin */}
          {addingMode && (
            <div
              style={{ left: `${draftX}%`, top: `${draftY}%` }}
              className="absolute -translate-x-1/2 -translate-y-full z-30 pointer-events-none"
            >
              <div className="w-8 h-8 rounded-full bg-[#e5598a] border-2 border-white shadow-lg flex items-center justify-center text-white">
                <MapPin className="w-4 h-4" />
              </div>
            </div>
          )}
        </div>

        {/* Zoom + / - Controls */}
        <div className="absolute right-2.5 bottom-2.5 flex flex-col gap-1 z-30">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setZoom((z) => Math.min(1.8, Number((z + 0.25).toFixed(2))));
            }}
            aria-label="Zoom in map"
            className="w-8 h-8 rounded-md bg-white/95 hover:bg-[#fff4f8] border border-[#4a3746] flex items-center justify-center text-[#2c2129] shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
            }}
            aria-label="Zoom out map"
            className="w-8 h-8 rounded-md bg-white/95 hover:bg-[#fff4f8] border border-[#4a3746] flex items-center justify-center text-[#2c2129] shadow-sm cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {addingMode && (
          <div className="absolute left-2.5 top-2.5 px-2.5 py-1 rounded bg-[#2c2129]/85 text-[#fff7fa] font-mono text-[10px] z-30">
            Tap anywhere on the map to place pin
          </div>
        )}
      </div>

      {/* Add Pin Form */}
      {addingMode && (
        <form
          onSubmit={handleAddPin}
          className="p-3.5 rounded-xl bg-[#fff8fb] border border-[#e6ceda] space-y-2.5"
        >
          <p className="font-mono text-xs font-semibold text-[#4a3544]">
            Pin New Place ({draftX}%, {draftY}%)
          </p>
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="pin-place" className="block text-xs font-mono text-[#6b5364] mb-1">
                Place Name
              </label>
              <input
                id="pin-place"
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="e.g. Kyoto Riverbank"
                maxLength={100}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-1.5 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="pin-date" className="block text-xs font-mono text-[#6b5364] mb-1">
                When
              </label>
              <input
                id="pin-date"
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="e.g. Nov 2025"
                maxLength={40}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-1.5 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pin-caption" className="block text-xs font-mono text-[#6b5364] mb-1">
              Memory Caption
            </label>
            <input
              id="pin-caption"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="A sweet line about this spot..."
              maxLength={320}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-1.5 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          {photos.length > 0 && (
            <div>
              <label htmlFor="pin-photo" className="block text-xs font-mono text-[#6b5364] mb-1">
                Pin Thumbnail
              </label>
              <select
                id="pin-photo"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-1.5 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              >
                <option value="">Heart pin (no photo)</option>
                {photos.map((p) => (
                  <option key={p.id} value={p.imageUrl}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="retro-button min-h-[40px] px-4 py-1.5 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Pin'}
            </button>
          </div>
        </form>
      )}

      {/* Selected Pin Detail Card */}
      {selectedPin && !addingMode && (
        <article className="retro-window-frame rounded-xl bg-[#fffdfb] p-3 flex items-start gap-3">
          {selectedPin.photoUrl && (
            <img
              src={selectedPin.photoUrl}
              alt={selectedPin.placeName}
              className="w-20 h-20 rounded-lg object-cover border border-[#d8c4cf] shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-semibold text-[#2c2129] leading-snug truncate">
                  {selectedPin.placeName}
                </h3>
                <p className="font-mono text-[10px] text-[#84677a] truncate">
                  {selectedPin.dateLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onDeleteMapPin(selectedPin.id)}
                aria-label={`Delete pin "${selectedPin.placeName}"`}
                className="p-1.5 rounded-md text-[#9a7e90] hover:text-[#b42352] hover:bg-[#fff0f4] cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {selectedPin.caption && (
              <p className="text-xs text-[#4a3746] leading-relaxed mt-1.5">
                {selectedPin.caption}
              </p>
            )}
          </div>
        </article>
      )}
    </div>
  );
};
