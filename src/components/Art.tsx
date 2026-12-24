import type { ReactNode } from 'react';
import { EXERCISE_IMAGES } from '../assets/exercises';
import type { PoseId } from '../assets/exercises';

const AMBER = '#EFA21C';

interface ArtProps {
  className?: string;
}

export type IconName =
  | 'setup' | 'food' | 'train' | 'calendar' | 'booklet' | 'plus' | 'minus' | 'check' | 'left' | 'right'
  | 'download' | 'upload' | 'reset' | 'print' | 'trash';

const ICONS: Record<IconName, ReactNode> = {
  setup: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  food: <path d="M4 12h16a8 8 0 0 1-16 0ZM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4" />,
  train: <path d="M3 9.5v5M6 6.5v11M18 6.5v11M21 9.5v5M6 12h12" />,
  calendar: <path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7M8 15h2M14 15h2" />,
  booklet: <path d="M12 6v14M12 6C9 4 6 4 3 5v13c3-1 6-1 9 2 3-3 6-3 9-2V5c-3-1-6-1-9 1Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  left: <path d="m14.5 5-7 7 7 7" />,
  right: <path d="m9.5 5 7 7-7 7" />,
  download: <path d="M12 4v11M7 10.5l5 5 5-5M4 20h16" />,
  upload: <path d="M12 16V5M7 9.5l5-5 5 5M4 20h16" />,
  reset: <path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 5" />,
  print: <path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />
};

export function Icon({ name, className = 'h-5 w-5' }: ArtProps & { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Exercise guides                                                     */
/* ------------------------------------------------------------------ */

type Pt = [x: number, y: number];

/** Direction of effort, drawn over the picture in its own 100 x 80 space. */
const EFFORT: Partial<Record<PoseId, string>> = {
  squat: 'M78 56V30',
  back_squat: 'M78 56V30',
  leg_press: 'M76 32 87 21',
  lunge: 'M86 56V32',
  split_squat: 'M86 56V32',
  seated_curl: 'M80 57Q76 69 63 72',
  lying_curl: 'M92 46Q91 34 80 29',
  extension: 'M67 71Q79 67 83 56',
  calf: 'M30 60V38',
  dead_bug: 'M76 53 90 49',
  chest_press: 'M71 31H87',
  flat_press: 'M46 38V18',
  bench_press: 'M50 38V18',
  incline_press: 'M62 36V16',
  push_up: 'M46 40V24',
  pullover: 'M14 22Q22 13 33 17',
  supported_row: 'M76 62V42',
  bent_row: 'M76 62V42',
  cable_row: 'M72 32H56',
  single_row: 'M18 58V38',
  pulldown: 'M70 24V42',
  pull_up: 'M62 56V36',
  shoulder_press: 'M62 34V14',
  curl: 'M68 49Q74 40 71 30',
  triceps: 'M69 28V46',
  triceps_overhead: 'M32 5Q42 -1 52 4',
  face_pull: 'M74 27H56',
  rear_fly: 'M22 50Q14 40 18 28',
  lateral_raise: 'M88 60V42',
  hip_thrust: 'M47 70V56',
  glute_bridge: 'M46 46V28',
  hinge: 'M80 52Q82 34 72 12',
  back_extension: 'M16 60Q8 46 12 34',
  pallof: 'M50 40H66',
  superman: 'M66 50V34'
};

/** First match wins, so specific names come before general ones. */
const POSE_RULES: [RegExp, PoseId][] = [
  [/Chest Fly|Pec Deck|Front Raise|Dips|Skull|Hanging|Crunch|Plank|Twist|Carry|March|Halo|Windmill|Around the World|Snatch|Clean|High Pull|Renegade|Gorilla|Thruster|Step-Up|Chin-Up|Arnold|Preacher|Concentration/, '__none' as PoseId],
  [/Hip Thrust/, 'hip_thrust'],
  [/Glute Bridge/, 'glute_bridge'],
  [/Romanian|RDL|Swing/, 'hinge'],
  [/Floor Press/, 'flat_press'],
  [/Back Extension/, 'back_extension'],
  [/Bird-Dog/, 'bird_dog'],
  [/Superman/, 'superman'],
  [/Pallof/, 'pallof'],
  [/Dead Bug/, 'dead_bug'],
  [/Calf/, 'calf'],
  [/Leg Press|Hack Squat/, 'leg_press'],
  [/Leg Extension/, 'extension'],
  [/Lying Leg Curl|Hamstring Curl/, 'lying_curl'],
  [/Leg Curl/, 'seated_curl'],
  [/Barbell Back Squat/, 'back_squat'],
  [/Split Squat/, 'split_squat'],
  [/Lunge/, 'lunge'],
  [/Squat/, 'squat'],
  [/Push-Up/, 'push_up'],
  [/Incline (Dumbbell|Smith).*Press/, 'incline_press'],
  [/Shoulder Press|Overhead Barbell Press/, 'shoulder_press'],
  [/Machine Chest Press/, 'chest_press'],
  [/Barbell Bench/, 'bench_press'],
  [/Bench Press/, 'flat_press'],
  [/Pullover/, 'pullover'],
  [/Pulldown/, 'pulldown'],
  [/Pull-Up/, 'pull_up'],
  [/Chest-Supported.*Row/, 'supported_row'],
  [/Bent-Over/, 'bent_row'],
  [/Single-Arm (Dumbbell|Supported|Kettlebell)/, 'single_row'],
  [/Row/, 'cable_row'],
  [/Overhead Rope/, 'triceps_overhead'],
  [/Triceps Ext|Pressdown$/, 'triceps'],
  [/Face Pull/, 'face_pull'],
  [/Rear Delt Fly/, 'rear_fly'],
  [/Curl/, 'curl'],
  [/Lateral|Fly|Pull-Apart/, 'lateral_raise']
];

/** True when one of the exercise pictures shows this movement. */
export const hasPose = (movement: string): boolean => {
  if (/Seated or Lying/.test(movement)) return true;
  const hit = POSE_RULES.find(([re]) => re.test(movement));
  return Boolean(hit && hit[1] !== ('__none' as PoseId));
};

export const poseFor = (movement: string): PoseId =>
  (/Seated or Lying/.test(movement) ? 'seated_curl' : POSE_RULES.find(([re]) => re.test(movement))?.[1]) ?? 'squat';

export function FormFigure({ movement, className }: ArtProps & { movement: string }) {
  if (!hasPose(movement)) return null;
  const pose = poseFor(movement);
  const effort = EFFORT[pose];
  return (
    <span className={`guide ${className ?? ''}`}>
      <img src={EXERCISE_IMAGES[pose]} alt={`How to do it: ${movement}`} />
      {effort && (
        <svg viewBox="-3 -3.4 106 84.8" aria-hidden="true">
          <EffortArrow d={effort} />
        </svg>
      )}
    </span>
  );
}

/** Draws the arrowhead from the last segment, so no shared SVG marker ids are needed. */
function EffortArrow({ d }: { d: string }) {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const upDown = /V/.test(d);
  const sideways = /H/.test(d);
  const end: Pt = upDown ? [n[0], n[2]] : sideways ? [n[2], n[1]] : [n[n.length - 2], n[n.length - 1]];
  const from: Pt = upDown || sideways ? [n[0], n[1]] : [n[n.length - 4], n[n.length - 3]];
  const angle = (Math.atan2(end[1] - from[1], end[0] - from[0]) * 180) / Math.PI;
  return (
    <g stroke={AMBER} strokeWidth="2" strokeOpacity="0.9" fill="none">
      <path d={d} />
      <path d="M-6 -4.5 0 0 -6 4.5" transform={`translate(${end[0]} ${end[1]}) rotate(${angle.toFixed(1)})`} />
    </g>
  );
}
