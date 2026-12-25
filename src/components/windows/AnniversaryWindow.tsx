import React, { useEffect, useState } from 'react';
import { Calendar, Check, Edit3, Heart, X } from 'lucide-react';
import type { KeepsakeSpace } from '../../types';
import {
  calculateAnniversaryCountdown,
  calculateMarriageTenure,
  formatNiceDate,
  formatOrdinal,
  padTwo,
} from '../../utils/countdown';
import { validateSpaceInput } from '../../utils/validation';

interface AnniversaryWindowProps {
  space: KeepsakeSpace;
  onSaveAnniversary: (
    patch: Pick<KeepsakeSpace, 'anniversaryDate' | 'weddingYear' | 'anniversaryNote'>
  ) => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

export const AnniversaryWindow: React.FC<AnniversaryWindowProps> = ({
  space,
  onSaveAnniversary,
  onBurstHearts,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [isEditing, setIsEditing] = useState(false);
  const [anniversaryDate, setAnniversaryDate] = useState(space.anniversaryDate);
  const [weddingYear, setWeddingYear] = useState(String(space.weddingYear));
  const [anniversaryNote, setAnniversaryNote] = useState(space.anniversaryNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setAnniversaryDate(space.anniversaryDate);
    setWeddingYear(String(space.weddingYear));
    setAnniversaryNote(space.anniversaryNote);
  }, [space.anniversaryDate, space.weddingYear, space.anniversaryNote]);

  const countdown = calculateAnniversaryCountdown(space.anniversaryDate, space.weddingYear, now);
  const tenure = calculateMarriageTenure(space.anniversaryDate, space.weddingYear, now);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedYear = Number(weddingYear);
    const check = validateSpaceInput(
      {
        anniversaryDate,
        weddingYear: parsedYear,
        anniversaryNote,
      },
      space
    );
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSaveAnniversary({
        anniversaryDate: check.data.anniversaryDate,
        weddingYear: check.data.weddingYear,
        anniversaryNote: check.data.anniversaryNote,
      });
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save anniversary date.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] text-[#8a6d80]">
            {countdown.isToday
              ? 'Happy Anniversary Today'
              : `Counting down to our ${formatOrdinal(countdown.upcomingAnniversaryNumber)} Anniversary`}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] mt-0.5 leading-tight">
            {formatNiceDate(countdown.nextAnniversaryDate)}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsEditing((prev) => !prev);
            setError(null);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md border border-[#dfced7] hover:bg-[#fbf2f6] text-xs font-mono text-[#5c4555] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {isEditing ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
          <span>{isEditing ? 'Cancel' : 'Edit Date'}</span>
        </button>
      </div>

      {/* Live Countdown Grid */}
      {countdown.isToday ? (
        <div className="p-5 rounded-lg bg-[#fff2f7] border border-[#f2bfd4] text-center space-y-2">
          <p className="font-serif text-2xl font-semibold text-[#8f2d56]">
            Happy {formatOrdinal(countdown.upcomingAnniversaryNumber)} Anniversary, {space.recipientName}!
          </p>
          <button
            type="button"
            onClick={(e) => onBurstHearts(e.clientX, e.clientY)}
            className="retro-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#f5c2d7] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-[#e5598a] text-[#e5598a]" />
            <span>Celebrate</span>
          </button>
        </div>
      ) : (
        <div
          data-testid="anniversary-countdown-grid"
          className="grid grid-cols-4 gap-2 text-center"
        >
          {[
            { label: 'Days', value: String(countdown.days) },
            { label: 'Hours', value: padTwo(countdown.hours) },
            { label: 'Mins', value: padTwo(countdown.minutes) },
            { label: 'Secs', value: padTwo(countdown.seconds) },
          ].map((unit) => (
            <div
              key={unit.label}
              className="rounded-lg bg-[#fdf5f9] border border-[#e9d2de] py-3 px-1.5"
            >
              <div className="font-mono text-xl font-semibold text-[#2c2129] tabular-nums">
                {unit.value}
              </div>
              <div className="text-[10px] font-mono text-[#7c6173] mt-0.5">{unit.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tenure summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 border-y border-[#f0e4ea] text-xs font-mono text-[#6a5263] tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#c25481]" />
          <span>Married since {space.weddingYear}</span>
        </span>
        <span>
          {tenure.yearsCompleted} {tenure.yearsCompleted === 1 ? 'year' : 'years'} ·{' '}
          {tenure.totalDaysTogether.toLocaleString()} days together
        </span>
      </div>

      {/* Anniversary wish/plan */}
      {!isEditing && space.anniversaryNote && (
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-[#8a6d80]">Our Anniversary Plan</p>
          <p className="font-serif text-lg text-[#3b2937] leading-relaxed">
            {space.anniversaryNote}
          </p>
        </div>
      )}

      {/* Edit Anniversary Settings Form */}
      {isEditing && (
        <form
          onSubmit={handleSave}
          className="p-4 rounded-lg bg-[#fff8fb] border border-[#e5ced9] space-y-3"
        >
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="anniv-date" className="block text-xs font-mono text-[#6b5364] mb-1">
                Anniversary Date
              </label>
              <input
                id="anniv-date"
                type="date"
                value={anniversaryDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setAnniversaryDate(val);
                  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                    setWeddingYear(val.slice(0, 4));
                  }
                }}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="wedding-year" className="block text-xs font-mono text-[#6b5364] mb-1">
                Year We Started / Married
              </label>
              <input
                id="wedding-year"
                type="number"
                min={1950}
                max={2100}
                value={weddingYear}
                onChange={(e) => setWeddingYear(e.target.value)}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] tabular-nums focus:outline-none focus:border-[#d4608c]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="anniv-note" className="block text-xs font-mono text-[#6b5364] mb-1">
              Anniversary Wish or Plan
            </label>
            <textarea
              id="anniv-note"
              value={anniversaryNote}
              onChange={(e) => setAnniversaryNote(e.target.value)}
              rows={2}
              maxLength={400}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="retro-button inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Date'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
