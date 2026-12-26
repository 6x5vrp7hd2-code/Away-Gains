import { useEffect, useMemo, useRef, useState } from 'react';
import { STILLS } from '../assets/moves';
import { extent, loopMs, moment, moveFor, sceneAt, stillName } from '../lib/moves';
import { Stage, frameCamera } from '../lib/stage';

export const hasDemo = (name: string): boolean => moveFor(name) !== null;
export const stepsFor = (name: string): string[] => moveFor(name)?.steps ?? [];

/** Loops the movement in 3D for as long as it is on screen. Drag sideways to see it from another angle. */
export function MoveDemo({ name, className, hint = false }: { name: string; className?: string; hint?: boolean }) {
  const move = useMemo(() => moveFor(name), [name]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef<{ yaw: number; from: number | null }>({ yaw: 0, from: null });
  const [caption, setCaption] = useState('');
  const [flat, setFlat] = useState(false);
  const [paused, setPaused] = useState(false);
  const clock = useRef<{ at: number; last: number }>({ at: 0, last: 0 });

  useEffect(() => {
    if (clock.current) clock.current.at = 0;
    if (turn.current) turn.current.yaw = 0;
    setPaused(false);
  }, [name]);

  useEffect(() => {
    const el = canvas.current;
    if (!move || !el) return undefined;
    let stage: Stage;
    try {
      stage = new Stage(el);
    } catch {
      setFlat(true);
      return undefined;
    }
    const points = extent(move);
    let scale = Math.min(window.devicePixelRatio || 1, 1.5);
    let slow = 0;
    let raf = 0;
    let shown = '';
    const size = () => {
      const w = Math.max(160, Math.round(el.clientWidth * scale));
      if (el.width !== w) {
        el.width = w;
        el.height = Math.round(w * 0.8);
      }
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const c = clock.current;
      const t = turn.current;
      if (!c || !t) return;
      const gap = now - c.last;
      if (gap < 30) return;
      c.last = now;
      if (!el.dataset.paused) c.at = (c.at + Math.min(gap, 100)) % loopMs(move);
      // Drop the resolution on phones that cannot keep up, rather than letting it stutter.
      slow = gap > 55 && gap < 1000 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8 && scale > 0.6) {
        scale *= 0.75;
        slow = 0;
      }
      size();
      const m = moment(move, c.at);
      const s = sceneAt(move, m.a, m.b, m.k);
      stage.draw(s.cones, s.gear, frameCamera(points, (move.cam ?? 35) + t.yaw, move.pitch ?? 8, 1.25));
      const line = m.b.c ?? '';
      if (line !== shown) {
        shown = line;
        setCaption(line);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      stage.close();
    };
  }, [move]);

  if (!move) return null;
  const still = STILLS[stillName(name)];
  return (
    <div className={className}>
      {flat ? (
        <img src={still} alt={`How to do ${name}`} className="aspect-[5/4] w-full object-cover" />
      ) : (
        <canvas
          key={name}
          ref={canvas}
          role="img"
          aria-label={`Animation: how to do ${name}`}
          data-paused={paused ? '1' : undefined}
          className="block aspect-[5/4] w-full cursor-grab bg-carbon"
          style={{ touchAction: 'pan-y' }}
          onPointerDown={(e: { clientX: number; pointerId: number; currentTarget: HTMLCanvasElement }) => {
            if (turn.current) turn.current.from = e.clientX;
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e: { clientX: number }) => {
            const t = turn.current;
            if (!t || t.from === null) return;
            t.yaw += (t.from - e.clientX) * 0.6;
            t.from = e.clientX;
          }}
          onPointerUp={() => {
            if (turn.current) turn.current.from = null;
          }}
          onPointerCancel={() => {
            if (turn.current) turn.current.from = null;
          }}
        />
      )}
      {!flat && (
        <p aria-hidden="true" className="flex min-h-[52px] items-center justify-center px-2 pt-2 text-center font-semibold leading-tight text-amber">
          {caption}
        </p>
      )}
      {hint && !flat && (
        <div className="mt-1 flex items-center justify-between gap-3 text-sm text-dim">
          <span>Drag the picture to turn it</span>
          <button type="button" onClick={() => setPaused((p) => !p)} className="min-h-[44px] rounded bg-raised px-4 font-semibold text-white hover:bg-rail">
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
      )}
    </div>
  );
}
