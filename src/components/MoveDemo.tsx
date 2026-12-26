import { useEffect, useMemo, useRef, useState } from 'react';
import { STILLS } from '../assets/moves';
import { extent, filmFor, moment, moveFor, sceneAt, stillName } from '../lib/moves';
import type { Film } from '../lib/moves';
import { Stage, frameCamera } from '../lib/stage';

export const hasDemo = (name: string): boolean => moveFor(name) !== null;
export const stepsFor = (name: string): string[] => moveFor(name)?.steps ?? [];

/** One movement on a loop. */
export function MoveDemo({ name, left = false, className, hint = false }: { name: string; left?: boolean; className?: string; hint?: boolean }) {
  const film = useMemo(() => filmFor(name, left), [name, left]);
  return film && <Player key={`${name}${left}`} film={film} label={name} className={className} hint={hint} />;
}

/** Players on the page, newest last. Only the newest runs, so one behind an open window does not drain the battery. */
const live: HTMLCanvasElement[] = [];

/** Loops a film in 3D for as long as it is on screen. Drag sideways to see it from another angle. */
export function Player({ film, label, className, hint = false, face }: { film: Film; label: string; className?: string; hint?: boolean; /** A still figure, turned this many degrees. */ face?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef<{ yaw: number; from: number | null }>({ yaw: 0, from: null });
  const [caption, setCaption] = useState('');
  const [flat, setFlat] = useState(false);
  const [paused, setPaused] = useState(false);
  const [part, setPart] = useState(0);
  const clock = useRef<{ at: number; last: number }>({ at: 0, last: 0 });
  const many = film.parts.length > 1;
  const fixed = face !== undefined;
  useEffect(() => {
    if (turn.current) turn.current.yaw = face ?? 0;
  }, [face]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    let stage: Stage;
    try {
      stage = new Stage(el);
    } catch {
      setFlat(true);
      return undefined;
    }
    live.push(el);
    // A continuous flow keeps one camera; a set of separate movements frames each one.
    const whole = film.steady ? extent(film.parts.map((x) => x.move)) : null;
    const points = film.parts.map((x) => whole ?? extent([x.move]));
    const angle = (i: number) => (film.steady && many ? 38 : film.parts[i].move.cam ?? 35);
    let scale = Math.min(window.devicePixelRatio || 1, 1.5);
    let slow = 0;
    let raf = 0;
    let shown = '';
    let at = 0;
    let drawn = '';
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
      if (!c || !t || live[live.length - 1] !== el) return;
      const gap = now - c.last;
      if (gap < 30) return;
      c.last = now;
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      if (!el.dataset.paused) c.at = (c.at + Math.min(gap, 100)) % film.total;
      // Drop the resolution on phones that cannot keep up, rather than letting it stutter.
      slow = gap > 55 && gap < 1000 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8 && scale > 0.6) {
        scale *= 0.75;
        slow = 0;
      }
      size();
      // A still figure is only redrawn when it is turned.
      const look = `${t.yaw}|${el.width}`;
      if (fixed && look === drawn) return;
      drawn = look;
      const m = moment(film, c.at);
      const { move } = film.parts[m.part];
      const s = sceneAt(move, m.a, m.b, m.k);
      stage.draw(s.cones, s.gear, frameCamera(points[m.part], angle(m.part) + t.yaw, film.steady && many ? 8 : move.pitch ?? 8, 1.25), s.body);
      if (m.part !== at) {
        at = m.part;
        setPart(at);
      }
      const line = m.b.c ?? '';
      if (line !== shown) {
        shown = line;
        setCaption(line);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      live.splice(live.indexOf(el), 1);
      stage.close();
    };
  }, [film]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = film.parts[part];
  const still = STILLS[stillName(now.title)];
  return (
    <div className={className}>
      {many && (
        <div className="mb-2">
          <div className="flex gap-1" aria-hidden="true">
            {film.parts.map((_, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onClick={() => {
                  let t = 0;
                  for (const q of film.steps) {
                    if (q.part === i) break;
                    t += (q.b.ms ?? 1000) + (q.b.hold ?? 0);
                  }
                  if (clock.current) clock.current.at = t;
                  setPart(i);
                }}
                className="flex h-8 flex-1 items-center"
              >
                <span className={`h-1.5 w-full rounded-full ${i === part ? 'bg-amber' : 'bg-rail'}`} />
              </button>
            ))}
          </div>
          <p className="flex items-baseline justify-between gap-3 text-left">
            <span className="font-semibold">
              {part + 1}. {now.title.replace('Kettlebell ', '')}
            </span>
            <span className="shrink-0 text-dim">{now.reps}</span>
          </p>
        </div>
      )}
      {flat && fixed ? null : flat ? (
        <img src={still} alt={`How to do ${label}`} className="aspect-[5/4] w-full object-cover" />
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={fixed ? label : `Animation: how to do ${label}`}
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
      {!flat && !fixed && (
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
