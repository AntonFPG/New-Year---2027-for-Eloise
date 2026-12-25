import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { ProposedBy, ResolutionCategory, ResolutionEntry } from '../../types';
import { playGoalChime, playSoftTap } from '../../utils/soundEffects';
import {
  ALLOWED_PROPOSED_BY,
  ALLOWED_RESOLUTION_CATEGORIES,
  computeResolutionStats,
  validateResolutionInput,
} from '../../utils/validation';

interface ResolutionsWindowProps {
  resolutionYear: number;
  resolutions: ResolutionEntry[];
  onAddResolution: (input: Omit<ResolutionEntry, 'id'>) => Promise<void>;
  onToggleResolution: (item: ResolutionEntry, completed: boolean) => Promise<void>;
  onDeleteResolution: (id: string) => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

export const ResolutionsWindow: React.FC<ResolutionsWindowProps> = ({
  resolutionYear,
  resolutions,
  onAddResolution,
  onToggleResolution,
  onDeleteResolution,
  onBurstHearts,
}) => {
  const [filter, setFilter] = useState<'All' | ResolutionCategory>('All');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<ResolutionCategory>('Adventures');
  const [proposedBy, setProposedBy] = useState<ProposedBy>('Together');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stats = computeResolutionStats(resolutions);
  const visible =
    filter === 'All' ? resolutions : resolutions.filter((r) => r.category === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateResolutionInput({
      title,
      notes,
      category,
      proposedBy,
      completed: false,
      targetYear: resolutionYear,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSaving(true);
    try {
      await onAddResolution(check.data);
      setTitle('');
      setNotes('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resolution.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] text-[#537b64]">
            Future Plans · {resolutionYear}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] mt-0.5 leading-tight">
            {resolutionYear} New Year&apos;s Resolutions
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError(null);
          }}
          className="retro-button inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-md bg-[#c9f0d8] hover:bg-[#b2e8c8] text-xs font-mono font-semibold text-[#22392d] cursor-pointer whitespace-nowrap shrink-0"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? 'Close' : 'Add Goal'}</span>
        </button>
      </div>

      {/* Progress Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono text-[#566b5e] tabular-nums">
          <span>
            {stats.completed} of {stats.total} completed
          </span>
          <span>{stats.percent}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#eef4f0] border border-[#cadcd0] overflow-hidden">
          <div
            className="h-full bg-[#5ab885] transition-all duration-300"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter New Year's resolutions"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#f1f6f3] rounded-lg border border-[#d8e5dd]"
      >
        {(['All', ...ALLOWED_RESOLUTION_CATEGORIES] as const).map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                playSoftTap();
                setFilter(cat);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white text-[#22392d] shadow-sm'
                  : 'text-[#557061] hover:text-[#22392d]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Add Resolution Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-lg bg-[#f6fbf8] border border-[#cfe3d6] space-y-3"
        >
          <p className="font-mono text-xs font-semibold text-[#2f4d3c]">
            New {resolutionYear} Resolution
          </p>
          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="res-title" className="block text-xs font-mono text-[#4f695a] mb-1">
              Resolution
            </label>
            <input
              id="res-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Learn to make homemade sourdough together"
              maxLength={160}
              className="w-full rounded-md border border-[#c6dacd] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#499e70]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-category" className="block text-xs font-mono text-[#4f695a] mb-1">
                Theme
              </label>
              <select
                id="res-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ResolutionCategory)}
                className="w-full rounded-md border border-[#c6dacd] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#499e70]"
              >
                {ALLOWED_RESOLUTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="res-proposed" className="block text-xs font-mono text-[#4f695a] mb-1">
                Suggested By
              </label>
              <select
                id="res-proposed"
                value={proposedBy}
                onChange={(e) => setProposedBy(e.target.value as ProposedBy)}
                className="w-full rounded-md border border-[#c6dacd] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#499e70]"
              >
                {ALLOWED_PROPOSED_BY.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="res-notes" className="block text-xs font-mono text-[#4f695a] mb-1">
              Notes (optional)
            </label>
            <input
              id="res-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How we will make it happen..."
              maxLength={400}
              className="w-full rounded-md border border-[#c6dacd] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#499e70]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="retro-button px-4 py-2 rounded-md bg-[#c9f0d8] hover:bg-[#b2e8c8] text-xs font-mono font-semibold text-[#22392d] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Resolution'}
            </button>
          </div>
        </form>
      )}

      {/* Checklist */}
      {visible.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[#d2e0d7] rounded-lg">
          <p className="font-serif text-lg text-[#4f6659]">No resolutions in this theme yet.</p>
          <p className="text-xs text-[#71897b] mt-1">
            Add a promise for {resolutionYear} above.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#ebf2ed]">
          {visible.map((item) => (
            <li key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={item.completed}
                aria-label={`Mark "${item.title}" as ${item.completed ? 'incomplete' : 'completed'}`}
                onClick={(e) => {
                  const nextState = !item.completed;
                  if (nextState) {
                    playGoalChime();
                    onBurstHearts(e.clientX, e.clientY);
                  } else {
                    playSoftTap();
                  }
                  void onToggleResolution(item, nextState);
                }}
                className={`mt-0.5 w-6 h-6 rounded border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  item.completed
                    ? 'bg-[#4fb37c] border-[#358559] text-white'
                    : 'bg-white border-[#8fa99a] hover:border-[#4fb37c]'
                }`}
              >
                {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </button>

              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium leading-snug ${
                    item.completed ? 'line-through text-[#8c9c92]' : 'text-[#2c2129]'
                  }`}
                >
                  {item.title}
                </p>
                {item.notes && (
                  <p className="text-xs text-[#697870] mt-1 leading-relaxed">{item.notes}</p>
                )}
                <p className="text-[11px] font-mono text-[#7a8f83] mt-1">
                  <span>{item.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>By {item.proposedBy}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.completed ? 'Completed' : 'In Progress'}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => void onDeleteResolution(item.id)}
                aria-label={`Delete resolution "${item.title}"`}
                className="p-1.5 rounded-md text-[#95a69b] hover:text-[#b42352] hover:bg-[#fff0f4] transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
