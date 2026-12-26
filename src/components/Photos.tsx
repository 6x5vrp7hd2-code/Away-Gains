import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { formatDate, todayIso } from '../lib/engine';
import type { Photos, ProgressPhoto } from '../lib/engine';
import { Icon } from './Art';

type Slot = 'start' | 'finish';
type Change = (p: Photos) => void;

const TITLE: Record<Slot, string> = { start: 'Before', finish: 'After' };

/** Shrinks a photo to 1,000 px on its long side. Redrawing it also drops the location saved by the camera. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('unreadable'));
      img.src = url;
    });
    const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('unreadable');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function AddPhoto({ slot, label, onAdd, main = false }: { slot: Slot; label: string; onAdd: (p: ProgressPhoto) => void; main?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      onAdd({ src: await shrink(file), iso: todayIso() });
      setMessage('');
    } catch {
      setMessage('That photo could not be opened. Try a JPEG or PNG, or take a new one.');
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded px-4 py-2 font-semibold ${main ? 'bg-amber text-carbon hover:bg-white' : 'bg-raised text-white hover:bg-rail'}`}
      >
        <Icon name="upload" />
        {label}
      </button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={choose} aria-label={`Choose your ${TITLE[slot].toLowerCase()} photo`} />
      {message && (
        <p role="alert" className="mt-2 text-sm text-amber">
          {message}
        </p>
      )}
    </>
  );
}

/** Two taps, so a photo is never deleted by accident. */
function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      aria-label={sure ? `${label}: tap again to confirm` : label}
      onClick={() => (sure ? onDelete() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded px-2 text-sm font-semibold ${sure ? 'bg-white text-carbon' : 'bg-raised hover:bg-rail'}`}
    >
      {sure ? 'Delete?' : <Icon name="trash" />}
    </button>
  );
}

/** Before and after, side by side. Lives on the Me screen. */
export function PhotosPanel({ photos, onChange }: { photos: Photos; onChange: Change }) {
  return (
    <div>
      <p className="mb-4 text-dim">
        Add one before you start and one when you finish. Same spot, same light, same pose. Your photos stay on this device and are never sent to us.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {(['start', 'finish'] as const).map((slot) => {
          const photo = photos[slot];
          return (
            <figure key={slot}>
              <div className="grid aspect-[3/4] place-items-center overflow-hidden rounded bg-raised">
                {photo ? (
                  <img src={photo.src} alt={`${TITLE[slot]}, ${formatDate(photo.iso, true)}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="px-3 text-center text-sm text-dim">No photo yet</span>
                )}
              </div>
              <figcaption className="py-2">
                <span className="font-semibold">{TITLE[slot]}</span>
                {photo && <span className="block text-sm text-dim">{formatDate(photo.iso, true)}</span>}
              </figcaption>
              <div className="flex flex-wrap gap-2">
                <AddPhoto slot={slot} label={photo ? 'Change' : 'Add'} main={!photo} onAdd={(p) => onChange({ ...photos, [slot]: p })} />
                {photo && (
                  <DeleteButton label={`Delete ${TITLE[slot].toLowerCase()} photo`} onDelete={() => onChange({ ...photos, [slot]: null })} />
                )}
              </div>
            </figure>
          );
        })}
      </div>
      {photos.past.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-dim">From earlier blocks</p>
          <ul className="grid grid-cols-4 gap-2">
            {photos.past.map((p, i) => (
              <li key={`${p.iso}-${i}`}>
                <img src={p.src} alt={`Earlier photo, ${formatDate(p.iso, true)}`} className="aspect-[3/4] w-full rounded object-cover" />
                <span className="block text-xs text-dim">{formatDate(p.iso, true)}</span>
                <DeleteButton label="Delete this earlier photo" onDelete={() => onChange({ ...photos, past: photos.past.filter((_, k) => k !== i) })} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Reminder on Today: up to day 7 for the first photo, and from day 70 for the last one. */
export function PhotoPrompt({ photos, onChange, when }: { photos: Photos; onChange: Change; when: Slot | null }) {
  if (!when || photos[when] || photos[when === 'start' ? 'skipStart' : 'skipFinish']) return null;
  return (
    <section className="card mx-auto mb-6 max-w-2xl p-5">
      <h2 className="text-xl">{when === 'start' ? 'Take your before photo' : 'Take your after photo'}</h2>
      <p className="mt-1 text-dim">
        {when === 'start' ? 'You will want it in 70 days.' : photos.start ? 'Then see both side by side.' : 'See how you look after 70 days.'} It stays on this device.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <AddPhoto slot={when} label="Add photo" main onAdd={(p) => onChange({ ...photos, [when]: p })} />
        <button type="button" onClick={() => onChange({ ...photos, [when === 'start' ? 'skipStart' : 'skipFinish']: true })} className="min-h-[44px] px-4 font-semibold text-dim hover:text-white">
          Not now
        </button>
      </div>
    </section>
  );
}
