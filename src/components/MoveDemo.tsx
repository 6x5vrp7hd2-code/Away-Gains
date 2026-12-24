import { useEffect, useState } from 'react';
import { frameAt, moveFor } from '../lib/moves';
import type { Frame } from '../lib/moves';

const NEAR = '#D6D2CB';
const FAR = '#77726B';
const TORSO = '#BFBAB2';
const AMBER = '#EFA21C';

type Pt = [number, number];
const Seg = ({ a, b, w, c }: { a: Pt; b: Pt; w: number; c: string }) => (
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />
);

function Bell({ at }: { at: Pt }) {
  return (
    <g>
      <path d={`M${at[0] - 6} ${at[1] - 6} Q${at[0]} ${at[1] - 17} ${at[0] + 6} ${at[1] - 6}`} fill="none" stroke="#B87A12" strokeWidth="3" />
      <circle cx={at[0]} cy={at[1]} r="9" fill={AMBER} />
      <ellipse cx={at[0] - 3} cy={at[1] - 3} rx="3" ry="2" fill="#F7C56A" opacity="0.7" />
    </g>
  );
}

/** One frame of the mannequin. Exported so tests can draw still frames. */
export function Figure({ f }: { f: Frame }) {
  const front = f.view === 'front';
  const farC = front ? NEAR : FAR;
  return (
    <g>
      <line x1="10" y1={f.ground} x2="230" y2={f.ground} stroke="#34322F" strokeWidth="1.5" />
      <ellipse cx={f.view === "side" && f.shadowX < 60 ? 110 : f.shadowX} cy={f.ground + 2} rx="44" ry="4" fill="#000" opacity="0.55" />
      {/* far side */}
      <Seg a={f.hipF} b={f.kneeF} w={13} c={farC} />
      <Seg a={f.kneeF} b={f.ankleF} w={10} c={farC} />
      <Seg a={f.ankleF} b={f.toeF} w={6} c={farC} />
      <Seg a={f.shF} b={f.elF} w={9} c={farC} />
      <Seg a={f.elF} b={f.handF} w={8} c={farC} />
      {/* body */}
      {front && <Seg a={f.hipN} b={f.hipF} w={14} c={TORSO} />}
      {front && <Seg a={f.shN} b={f.shF} w={14} c={TORSO} />}
      <Seg a={f.pelvis} b={f.neck} w={front ? 22 : 19} c={TORSO} />
      <circle cx={f.head[0]} cy={f.head[1]} r="9.5" fill={TORSO} />
      {/* near side */}
      <Seg a={f.hipN} b={f.kneeN} w={13} c={NEAR} />
      <Seg a={f.kneeN} b={f.ankleN} w={10} c={NEAR} />
      <Seg a={f.ankleN} b={f.toeN} w={6} c={NEAR} />
      {f.bells.map((b, i) => (
        <Bell key={i} at={b} />
      ))}
      <Seg a={f.shN} b={f.elN} w={9} c={NEAR} />
      <Seg a={f.elN} b={f.handN} w={8} c={NEAR} />
    </g>
  );
}

/** Loops the movement for as long as it is on screen. */
export function MoveDemo({ name, className }: { name: string; className?: string }) {
  const move = moveFor(name);
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!move) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setMs((now - start) * (reduce ? 0.5 : 1));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!move) return null;
  return (
    <svg viewBox="0 -46 240 246" role="img" aria-label={`Animation: how to do ${name}`} className={className}>
      <rect y="-46" width="240" height="246" fill="#131313" />
      <Figure f={frameAt(move, ms)} />
    </svg>
  );
}

export const hasDemo = (name: string): boolean => Boolean(moveFor(name));
