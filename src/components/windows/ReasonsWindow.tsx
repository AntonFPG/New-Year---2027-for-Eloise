import React, { useEffect, useState } from 'react';
import { ChevronRight, Heart, Plus, Trash2, X } from 'lucide-react';
import type { ReasonEntry } from '../../types';
import { validateReasonInput } from '../../utils/validation';

interface ReasonsWindowProps {
  reasons: ReasonEntry[];
  onAddReason: (input: Omit<ReasonEntry, 'id' | 'hearts'>) => Promise<void>;
  onHeartReason: (reason: ReasonEntry) => Promise<void>;
  onDeleteReason: (id: string) => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

export const ReasonsWindow: React.FC<ReasonsWindowProps> = ({
  reasons,
  onAddReason,
  onHeartReason,
  onDeleteReason,
  onBurstHearts,
}) => {
  const [index, setIndex] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (index >= reasons.length && reasons.length > 0) {
      setIndex(0);
    }
  }, [reasons.length, index]);

  const current = reasons[index] ?? null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateReasonInput({ text });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    try {
      await onAddReason(check.data);
      setText('');
      setShowAdd(false);
      setIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-xs text-[#7c6173] tabular-nums">
          {reasons.length > 0 ? `Note ${index + 1} of ${reasons.length}` : 'Little Love Notes'}
        </p>
        <button
          type="button"
          onClick={() => {
            setShowAdd((p) => !p);
            setError(null);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#dfced7] hover:bg-[#fbf2f6] text-xs font-mono text-[#5c4555] cursor-pointer"
        >
          {showAdd ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showAdd ? 'Cancel' : 'Add Note'}</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="p-3.5 rounded-lg bg-[#fff7fa] border border-[#ebd3df] space-y-2.5">
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352]">
              {error}
            </p>
          )}
          <label htmlFor="reason-input" className="block text-xs font-mono text-[#6b5364]">
            Why she rocks
          </label>
          <textarea
            id="reason-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            maxLength={320}
            placeholder="Write a little detail you adore about her..."
            className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="retro-button px-3.5 py-1.5 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </form>
      )}

      {current ? (
        <div className="p-5 rounded-lg bg-[#fff5f9] border border-[#f0d1df] space-y-4">
          <p className="font-serif text-xl sm:text-2xl text-[#2c2129] leading-relaxed">
            &ldquo;{current.text}&rdquo;
          </p>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f3dce6]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  onBurstHearts(e.clientX, e.clientY);
                  void onHeartReason(current);
                }}
                aria-label="Send heart to this note"
                className="retro-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#fce2ee] text-xs font-mono font-semibold text-[#8f2d56] cursor-pointer tabular-nums"
              >
                <Heart className="w-3.5 h-3.5 fill-[#e5598a] text-[#e5598a]" />
                <span>{current.hearts}</span>
              </button>

              <button
                type="button"
                onClick={() => void onDeleteReason(current.id)}
                aria-label="Delete this love note"
                className="p-1.5 rounded-md text-[#9a7e90] hover:text-[#b42352] hover:bg-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {reasons.length > 1 && (
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % reasons.length)}
                className="retro-button inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-[#ffe7a3] hover:bg-[#ffdc7c] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer whitespace-nowrap"
              >
                <span>Next Note</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-[#7c6173] py-6 text-center">
          Add your first note above to start the deck.
        </p>
      )}
    </div>
  );
};
