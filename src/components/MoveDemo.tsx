import { useEffect, useMemo, useRef, useState } from 'react';
import { STILLS } from '../assets/moves';
import { extent, filmFor, moment, moveFor, sceneAt, stillName } from '../lib/moves';
import type { Film } from '../lib/moves';
import type { Muscle } from '../lib/rig';
import { Stage, frameCamera } from '../lib/stage';
import type { Levels } from '../lib/stage';

export const hasDemo = (name: string): boolean => moveFor(name) !== null;
export const stepsFor = (name: string): string[] => moveFor(name)?.steps ?? [];

/** The muscles a movement lights: the first does the most, the rest help. */
export const workedBy = (m: Muscle[]): Levels => Object.fromEntries(m.map((x, i) => [x, i ? 0.35 : 1]));

/** One movement on a loop. */
export function MoveDemo({ name, left = false, ...rest }: { name: string; left?: boolean } & Looks) {
  const film = useMemo(() => filmFor(name, left), [name, left]);
  return film && <Player key={`${name}${left}`} film={film} label={name} {...rest} />;
}

interface Looks {
  className?: string;
  /** Shows the camera angles, the muscle view and the speed button. */
  hint?: boolean;
  /** Height for a width of 1. */
  tall?: boolean;
  /** Only the picture: no caption or buttons. */
  bare?: boolean;
  /** 0 and 1 are camera angles, 2 is the muscle view. */
  view?: number;
  onView?: (v: number) => void;
}
const VIEWS = ['Main angle', 'Second angle', 'Muscles worked'];
const SPEEDS = [1, 0.5, 0.25];

/** Players on the page, newest last. Only the newest runs, so one behind an open window does not drain the battery. */
const live: HTMLCanvasElement[] = [];

/** Loops a film in 3D for as long as it is on screen. Drag sideways to see it from another angle. */
export function Player({ film, label, className, hint = false, tall = false, bare = false, view, onView, face, levels }: Looks & { film: Film; label: string; /** A still figure, turned this many degrees. */ face?: number; /** Shows the muscle figure with these lit. */ levels?: Levels }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef<{ yaw: number; from: number | null }>({ yaw: 0, from: null });
  const [caption, setCaption] = useState('');
  const [flat, setFlat] = useState(false);
  const [paused, setPaused] = useState(false);
  const [part, setPart] = useState(0);
  const clock = useRef<{ at: number; last: number }>({ at: 0, last: 0 });
  const many = film.parts.length > 1;
  const [own, setOwn] = useState(0);
  const seen = view ?? own;
  const now2 = useRef(0);
  now2.current = seen;
  const [speed, setSpeed] = useState(0);
  const pace = useRef(1);
  pace.current = SPEEDS[speed];
  const lamps = useRef<Levels | undefined>(levels);
  lamps.current = levels;
  const thumbs = useRef<(HTMLCanvasElement | null)[]>([]);
  const asp = tall ? 1 : 1.25;
  const fixed = face !== undefined;
  useEffect(() => {
    if (turn.current && !fixed) turn.current.yaw = 0;
  }, [seen, fixed]);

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
    const main = (i: number) => (film.steady && many ? 38 : film.parts[i].move.cam ?? 35);
    // The second camera stands where the first one sees least: in front, or at the side.
    const angle = (i: number, v: number) => (v === 1 ? (main(i) < 48 ? 86 : 4) : main(i));
    let swing = fixed ? 90 + (face ?? 0) : angle(0, now2.current ?? 0);
    let taken = 0;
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
        el.height = Math.round(w / asp);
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
      if (!el.dataset.paused) c.at = (c.at + Math.min(gap, 100) * (pace.current ?? 1)) % film.total;
      // Drop the resolution on phones that cannot keep up, rather than letting it stutter.
      slow = gap > 55 && gap < 1000 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8 && scale > 0.6) {
        scale *= 0.75;
        slow = 0;
      }
      size();
      // A still figure is only redrawn when it is turned.
      const seenNow = now2.current ?? 0;
      const goal = fixed ? 90 + Number(el.dataset.face ?? 0) : 0;
      if (fixed) swing += Math.abs(goal - swing) < 0.5 ? goal - swing : (goal - swing) * 0.2;
      const look = `${t.yaw}|${swing}|${el.width}|${stage.ready}|${JSON.stringify(lamps.current ?? '')}`;
      if (fixed && look === drawn) return;
      drawn = look;
      const m = moment(film, c.at);
      const { move } = film.parts[m.part];
      const s = sceneAt(move, m.a, m.b, m.k);
      const pitch = film.steady && many ? 8 : move.pitch ?? 8;
      if (!fixed) {
        // The camera walks round to its new place; a change of exercise is a cut.
        const to = angle(m.part, seenNow);
        swing = m.part !== at ? to : swing + (Math.abs(to - swing) < 0.4 ? to - swing : (to - swing) * 0.22);
      }
      // Small pictures of each view, taken once the skin and the muscles have loaded.
      if (hint && !fixed && stage.ready > taken && gap < 1000) {
        taken = stage.ready;
        const q = film.parts[0].move;
        const st = q.poses[q.still ?? 0];
        thumbs.current?.forEach((box2, v) => {
          const g = box2?.getContext('2d');
          if (!box2 || !g) return;
          stage.draw(sceneAt(q, st, st, 1), frameCamera(points[0], angle(0, v), q.pitch ?? 8, asp), v === 2 ? workedBy(q.m) : null);
          g.drawImage(el, 0, 0, box2.width, box2.height);
        });
      }
      stage.draw(s, frameCamera(points[m.part], swing + t.yaw, pitch, asp), lamps.current ?? (seenNow === 2 ? workedBy(move.m) : null));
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
        <img src={still} alt={`How to do ${label}`} className={`${tall ? 'aspect-square' : 'aspect-[5/4]'} w-full object-cover`} />
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={fixed ? label : `Animation: how to do ${label}`}
          data-paused={paused ? '1' : undefined}
          data-face={face}
          className={`block ${tall ? 'aspect-square' : 'aspect-[5/4]'} w-full cursor-grab bg-plate`}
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
      {!flat && !fixed && !bare && (
        <p aria-hidden="true" className="flex min-h-[52px] items-center justify-center px-2 pt-2 text-center font-semibold leading-tight text-amber">
          {caption}
        </p>
      )}
      {hint && !flat && (
        <div className="flex items-center gap-2 px-1">
          <div role="group" aria-label="View" className="flex gap-2">
            {VIEWS.map((v, i) => (
              <button key={v} type="button" aria-label={v} aria-pressed={seen === i} onClick={() => { setOwn(i); onView?.(i); }} className={`overflow-hidden rounded border-2 ${seen === i ? 'border-white' : 'border-rail opacity-75 hover:opacity-100'}`}>
                <canvas ref={(c: HTMLCanvasElement | null) => { if (thumbs.current) thumbs.current[i] = c; }} width={132} height={tall ? 132 : 106} className={`block w-[60px] bg-raised ${tall ? 'h-[60px]' : 'h-12'}`} />
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-2">
            <button type="button" aria-label={`Speed: ${SPEEDS[speed]}`} onClick={() => setSpeed((speed + 1) % SPEEDS.length)} className="h-11 rounded bg-raised px-2.5 text-sm font-semibold tabular-nums hover:bg-rail">{SPEEDS[speed]}×</button>
            <button type="button" aria-label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)} className="grid h-11 w-11 place-items-center rounded bg-raised hover:bg-rail">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path d={paused ? 'M8 5v14l11-7z' : 'M7 5h4v14H7zM13 5h4v14h-4z'} fill="currentColor" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The body with its muscles showing, and a button that turns it round. */
export function MuscleFigure({ film, levels, label, className }: { film: Film; levels: Levels; label: string; className?: string }) {
  const [back, setBack] = useState(false);
  return (
    <div className={`relative ${className ?? ''}`}>
      <Player film={film} levels={levels} label={`${label}. ${back ? 'Back' : 'Front'} view`} face={back ? 180 : 0} tall />
      <button type="button" aria-label={back ? 'Show the front' : 'Show the back'} onClick={() => setBack(!back)} className="absolute bottom-3 left-3 grid h-12 w-12 place-items-center rounded-full bg-raised hover:bg-rail">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 16.5C5 16 2.5 14.2 2.5 12c0-2.8 4.2-5 9.5-5s9.5 2.2 9.5 5c0 2-2.2 3.7-5.5 4.500M8 13.500l3 3-3 3" /></svg>
      </button>
      <span className="absolute bottom-5 right-4 text-sm text-dim">{back ? 'Back' : 'Front'}</span>
    </div>
  );
}
