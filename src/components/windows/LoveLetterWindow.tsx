import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Cloud, Edit3, Heart, LogOut, X } from 'lucide-react';
import type { KeepsakeSpace } from '../../types';
import { validateSpaceInput } from '../../utils/validation';

interface LoveLetterWindowProps {
  space: KeepsakeSpace;
  user: User | null;
  authBusy: boolean;
  onSaveLetter: (
    patch: Pick<
      KeepsakeSpace,
      'letterTitle' | 'letterBody' | 'letterSignOff' | 'recipientName' | 'senderName'
    >
  ) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

export const LoveLetterWindow: React.FC<LoveLetterWindowProps> = ({
  space,
  user,
  authBusy,
  onSaveLetter,
  onSignInGoogle,
  onSignOut,
  onBurstHearts,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [recipientName, setRecipientName] = useState(space.recipientName);
  const [senderName, setSenderName] = useState(space.senderName);
  const [title, setTitle] = useState(space.letterTitle);
  const [body, setBody] = useState(space.letterBody);
  const [signOff, setSignOff] = useState(space.letterSignOff);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRecipientName(space.recipientName);
    setSenderName(space.senderName);
    setTitle(space.letterTitle);
    setBody(space.letterBody);
    setSignOff(space.letterSignOff);
  }, [
    space.recipientName,
    space.senderName,
    space.letterTitle,
    space.letterBody,
    space.letterSignOff,
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateSpaceInput(
      {
        recipientName,
        senderName,
        letterTitle: title,
        letterBody: body,
        letterSignOff: signOff,
      },
      space
    );
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSaveLetter({
        recipientName: check.data.recipientName,
        senderName: check.data.senderName,
        letterTitle: check.data.letterTitle,
        letterBody: check.data.letterBody,
        letterSignOff: check.data.letterSignOff,
      });
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save love letter.');
    } finally {
      setSaving(false);
    }
  };

  if (isEditing) {
    return (
      <form onSubmit={handleSave} className="p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe2e8]">
          <h2 className="font-serif text-xl font-semibold text-[#2c2129]">Edit Love Letter</h2>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setError(null);
              setRecipientName(space.recipientName);
              setSenderName(space.senderName);
              setTitle(space.letterTitle);
              setBody(space.letterBody);
              setSignOff(space.letterSignOff);
            }}
            className="inline-flex items-center gap-1 text-xs font-mono text-[#6a5263] hover:text-[#2c2129] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="letter-recipient-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Wife&apos;s Name
            </label>
            <input
              id="letter-recipient-input"
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              maxLength={60}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div>
            <label htmlFor="letter-sender-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Your Name
            </label>
            <input
              id="letter-sender-input"
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              maxLength={60}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-2.5 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="letter-title-input" className="block text-xs font-mono text-[#6b5364] mb-1">
            Salutation
          </label>
          <input
            id="letter-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
          />
        </div>

        <div>
          <label htmlFor="letter-body-input" className="block text-xs font-mono text-[#6b5364] mb-1">
            Letter Body
          </label>
          <textarea
            id="letter-body-input"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
            maxLength={8000}
            className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm leading-relaxed text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
          />
        </div>

        <div>
          <label htmlFor="letter-signoff-input" className="block text-xs font-mono text-[#6b5364] mb-1">
            Sign-off
          </label>
          <input
            id="letter-signoff-input"
            type="text"
            value={signOff}
            onChange={(e) => setSignOff(e.target.value)}
            maxLength={120}
            className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="retro-button inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Letter'}</span>
          </button>
        </div>
      </form>
    );
  }

  const paragraphs = space.letterBody
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="p-4 space-y-4 bg-[#fffdfb]">
      <header className="flex items-start justify-between gap-2.5 border-b border-[#f0e4ea] pb-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-[#8a6d80]">
            for {space.recipientName} · handwritten keepsake
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] leading-snug mt-0.5">
            {space.letterTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md border border-[#dfced7] hover:bg-[#fbf2f6] text-xs font-mono text-[#5c4555] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
      </header>

      <div className="space-y-3 font-serif text-[17px] leading-[1.64] text-[#392a35]">
        {paragraphs.map((para, idx) => (
          <p key={idx} className="whitespace-pre-line">
            {para}
          </p>
        ))}
      </div>

      <footer className="pt-3 border-t border-[#f0e4ea] space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-serif italic text-lg text-[#5e4757]">{space.letterSignOff}</p>
            <p className="font-serif text-2xl font-semibold text-[#2c2129] mt-0.5">
              — {space.senderName}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => onBurstHearts(e.clientX, e.clientY)}
            aria-label="Send hearts to love letter"
            className="retro-button inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-md bg-[#fce6ef] hover:bg-[#f7d0e1] text-xs font-mono font-medium text-[#7b284d] cursor-pointer whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5 fill-[#e5598a] text-[#e5598a]" />
            <span>Send Love</span>
          </button>
        </div>

        {/* Quiet Cloud Backup option tucked cleanly in footer */}
        <div className="pt-2 border-t border-[#f4eaef] flex items-center justify-between gap-2 text-[11px] font-mono text-[#84677a]">
          <span className="truncate">
            {user ? `Cloud backup · ${user.email ?? 'Signed in'}` : 'Saved to keepsake server'}
          </span>
          {user ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              disabled={authBusy}
              className="inline-flex items-center gap-1 text-[#6a5263] hover:text-[#2c2129] cursor-pointer shrink-0"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              disabled={authBusy}
              className="inline-flex items-center gap-1 text-[#7b284d] hover:text-[#4a182e] cursor-pointer shrink-0"
            >
              <Cloud className="w-3 h-3" />
              <span>{authBusy ? 'Syncing...' : 'Cloud Sync'}</span>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
};
