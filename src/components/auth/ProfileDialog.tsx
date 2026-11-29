"use client";

import { useRef, useState } from "react";
import { AVATAR_COLORS, AuthError, updateProfile, type SessionUser } from "@/lib/auth/mockSession";
import Modal, { inputClass, labelClass, primaryBtn, secondaryBtn } from "@/components/ui/Modal";
import Avatar from "./Avatar";

type Props = { open: boolean; user: SessionUser; onClose: () => void };

export default function ProfileDialog({ open, user, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="profile-title">
      {open && <ProfileForm user={user} onDone={onClose} />}
    </Modal>
  );
}

/** Crop to a centred square and shrink to 256px so stored avatars stay small. */
async function resizeImage(file: File, size = 256): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}

function ProfileForm({ user, onDone }: { user: SessionUser; onDone: () => void }) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file.");
    if (file.size > 8 * 1024 * 1024) return setError("Image must be under 8 MB.");
    try {
      setAvatarUrl(await resizeImage(file));
      setError(null);
    } catch {
      setError("Couldn't read that image.");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateProfile(user, { displayName, bio, avatarUrl, avatarColor });
      onDone();
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Couldn't save your profile.");
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h2 id="profile-title" className="font-display text-2xl">Edit profile</h2>
      <p className="mt-1 text-sm text-muted">{user.email}</p>

      {/* Icon */}
      <div className="mt-6 flex items-center gap-5">
        <Avatar name={displayName} url={avatarUrl} color={avatarColor} size={80} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className={secondaryBtn}>
            upload image
          </button>
          {avatarUrl && (
            <button type="button" onClick={() => setAvatarUrl(undefined)} className={secondaryBtn}>
              remove
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
        </div>
      </div>

      {!avatarUrl && (
        <fieldset className="mt-5">
          <legend className={labelClass}>Icon colour</legend>
          <div className="flex flex-wrap gap-2">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAvatarColor(c)}
                aria-label={`Colour ${c}`}
                aria-pressed={avatarColor === c}
                className={`h-8 w-8 rounded-full transition ${
                  avatarColor === c ? "ring-2 ring-fg ring-offset-2 ring-offset-surface" : "hover:scale-110"
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-5">
        <label htmlFor="pf-name" className={labelClass}>Display name</label>
        <input id="pf-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={32} className={inputClass} />
      </div>
      <div className="mt-4">
        <label htmlFor="pf-bio" className={labelClass}>Bio</label>
        <textarea
          id="pf-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={300}
          rows={3}
          className={`${inputClass} resize-y`}
        />
        <p className="mt-1 text-right text-xs text-muted">{bio.length}/300</p>
      </div>

      {error && (
        <p role="alert" className="mt-3 border border-rubric/50 bg-rubric/10 px-3 py-2 text-sm text-rubric">
          {error}
        </p>
      )}

      <button type="submit" className={`${primaryBtn} mt-5`}>
        save profile
      </button>
    </form>
  );
}
