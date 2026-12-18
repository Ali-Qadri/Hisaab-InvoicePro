'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { Avatar, useSession } from '@/components/AppShell';
import { ErrorAlert } from '@/components/ui';
import { api } from '@/lib/api';

const SIZE = 256; // stored photo is a SIZE×SIZE square
const MAX_UPLOAD = 10 * 1024 * 1024; // the original file; it is shrunk before upload

/** Centre-crop an image file to a square and re-encode it as a small JPEG data URL. */
async function toSquareJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('We couldn’t read this image. Try a different photo.'));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; // transparent PNGs get a white background instead of black
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ProfilePhoto() {
  const { user, refresh } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked again
    if (!file) return;
    setError(''); setNotice('');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Choose a JPG, PNG or WebP image.');
    if (file.size > MAX_UPLOAD) return setError('This file is over 10 MB. Choose a smaller photo.');
    setBusy(true);
    try {
      const photo = await toSquareJpeg(file);
      await api('/me/photo', { method: 'PUT', body: { photo } });
      await refresh();
      setNotice('Photo updated.');
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  async function remove() {
    setError(''); setNotice(''); setBusy(true);
    try {
      await api('/me/photo', { method: 'DELETE' });
      await refresh();
      setNotice('Photo removed.');
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <section className="card" aria-labelledby="photo-h" style={{ marginBottom: 'var(--space-lg)' }}>
      <h2 id="photo-h" style={{ marginTop: 0 }}>Profile photo</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
        <Avatar user={user} size={72} />
        <div style={{ display: 'grid', gap: 'var(--space-xs)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            <button type="button" className="b primary" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Saving…' : user.avatar ? 'Change photo' : 'Upload photo'}
            </button>
            {user.avatar && <button type="button" className="b ghost" disabled={busy} onClick={remove}>Remove</button>}
          </div>
          <span className="hint">JPG, PNG or WebP. We crop it to a square; it appears next to your name.</span>
        </div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} hidden aria-label="Choose a profile photo" />
      </div>
      <div style={{ marginTop: notice || error ? 'var(--space-sm)' : 0 }}>
        <ErrorAlert message={error} />
        {notice && <div className="alert ok" role="status">{notice}</div>}
      </div>
    </section>
  );
}
