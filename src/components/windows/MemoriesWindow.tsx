import React, { useState } from 'react';
import { Heart, Plus, Trash2, X } from 'lucide-react';
import type { MemoryCategory, MemoryEntry } from '../../types';
import { ALLOWED_MEMORY_CATEGORIES, validateMemoryInput } from '../../utils/validation';

interface MemoriesWindowProps {
  memories: MemoryEntry[];
  onAddMemory: (input: Omit<MemoryEntry, 'id' | 'hearts'>) => Promise<void>;
  onHeartMemory: (memory: MemoryEntry) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

export const MemoriesWindow: React.FC<MemoriesWindowProps> = ({
  memories,
  onAddMemory,
  onHeartMemory,
  onDeleteMemory,
  onBurstHearts,
}) => {
  const [filter, setFilter] = useState<'All' | MemoryCategory>('All');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Trips');
  const [story, setStory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleMemories =
    filter === 'All' ? memories : memories.filter((m) => m.category === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateMemoryInput({ title, dateLabel, location, category, story });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setSubmitting(true);
    try {
      await onAddMemory(check.data);
      setTitle('');
      setDateLabel('');
      setLocation('');
      setStory('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save memory.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] leading-tight">
            Remember When
          </h2>
          <p className="text-[11px] font-mono text-[#7c6173] mt-0.5 tabular-nums">
            {memories.length} cherished {memories.length === 1 ? 'moment' : 'moments'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError(null);
          }}
          className="retro-button inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-md bg-[#ffe7a3] hover:bg-[#ffdc7c] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer whitespace-nowrap shrink-0"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? 'Close' : 'Add Memory'}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter memories by category"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#f7eef2] rounded-lg border border-[#e6d7df]"
      >
        {(['All', ...ALLOWED_MEMORY_CATEGORIES] as const).map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white text-[#2c2129] shadow-sm'
                  : 'text-[#6c5263] hover:text-[#2c2129]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Add Memory Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-3.5 rounded-xl bg-[#fff8fb] border border-[#e5ced9] space-y-2.5"
        >
          <p className="font-mono text-xs font-semibold text-[#4a3544]">New Memory Entry</p>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label htmlFor="mem-title" className="block text-xs font-mono text-[#6b5364] mb-1">
                Title
              </label>
              <input
                id="mem-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Midnight street tacos in Lisbon"
                maxLength={120}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="mem-date" className="block text-xs font-mono text-[#6b5364] mb-1">
                When
              </label>
              <input
                id="mem-date"
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="e.g. July 2025"
                maxLength={40}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="mem-location" className="block text-xs font-mono text-[#6b5364] mb-1">
                Where
              </label>
              <input
                id="mem-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Alfama Hilltop"
                maxLength={100}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              />
            </div>

            <div>
              <label htmlFor="mem-category" className="block text-xs font-mono text-[#6b5364] mb-1">
                Chapter
              </label>
              <select
                id="mem-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
              >
                {ALLOWED_MEMORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mem-story" className="block text-xs font-mono text-[#6b5364] mb-1">
              The Story
            </label>
            <textarea
              id="mem-story"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              rows={3}
              maxLength={1200}
              placeholder="Write what made this moment unforgettable..."
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="retro-button px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Memory'}
            </button>
          </div>
        </form>
      )}

      {/* Memories List */}
      {visibleMemories.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[#e1cdd7] rounded-lg">
          <p className="font-serif text-lg text-[#5e4757]">No memories in this chapter yet.</p>
          <p className="text-xs text-[#8a6d80] mt-1">
            Add one above to start filling this folder.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#efe2e8]">
          {visibleMemories.map((mem) => (
            <article key={mem.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#2c2129] leading-snug">
                    {mem.title}
                  </h3>
                  <p className="text-xs font-mono text-[#84677a] mt-0.5">
                    <span>{mem.dateLabel}</span>
                    {mem.location && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{mem.location}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span>{mem.category}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      onBurstHearts(e.clientX, e.clientY);
                      void onHeartMemory(mem);
                    }}
                    aria-label={`Love memory "${mem.title}"`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#ebd3df] bg-[#fff5f9] hover:bg-[#fce2ee] text-xs font-mono text-[#8f2d56] cursor-pointer transition-colors tabular-nums"
                  >
                    <Heart className="w-3.5 h-3.5 fill-[#e5598a] text-[#e5598a]" />
                    <span>{mem.hearts}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onDeleteMemory(mem.id)}
                    aria-label={`Delete memory "${mem.title}"`}
                    className="p-1.5 rounded-md text-[#9a7e90] hover:text-[#b42352] hover:bg-[#fff0f4] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#4a3746] leading-relaxed">{mem.story}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
