/**
 * Kettlebell sessions.
 * Foundation, circuits A to C and flows 1 to 3 come from the owner's full-body kettlebell guide.
 * The four timed sessions are the ones researched earlier (see README).
 */

/** One stretch of a session. secs 0 = do the reps, then tap done. No moves = rest. */
export interface KbBlock { secs: number; text: string; moves: { move: string; reps: string }[]; side?: 'left' | 'right'; round?: number; /** Play the whole flow. */ flow?: boolean }
export interface KbItem { move: string; reps: string; cue: string; /** Easier swap. */ or?: string }
export type KbGroup = 'Foundation' | 'Circuits' | 'Flows' | 'Timed' | 'No equipment';
export interface KbSession {
  id: string;
  group: KbGroup;
  name: string;
  focus: string;
  minutes: string;
  /** One line for the printed day page. */
  short: string;
  warmup: string[];
  items: KbItem[];
  /** How to run it, in order. */
  how: string[];
  bell: string;
  note?: string;
  /** Fewest and most rounds. */
  rounds: [number, number];
  /** Set for sessions done as one unbroken set. */
  flow?: 'chain' | 'grind' | 'rotate';
  plan: (rounds: number) => KbBlock[];
}

const rest = (secs: number, text: string): KbBlock => ({ secs, text, moves: [] });
const work = (i: KbItem, round: number): KbBlock => ({ secs: 0, text: /^[\d–]+$/.test(i.reps) ? `${i.reps} reps` : i.reps, moves: [{ move: i.move, reps: i.reps }, ...(i.or ? [{ move: i.or, reps: 'Easier' }] : [])], round });

const PROGRESS = 'Start with 3 rounds. When you can do every set at the top of the rep range with crisp form, add a 4th round or use a heavier bell.';
const WEAKEST = 'Choose the bell for the hardest movement, usually the press or snatch: one you can press 8 to 10 times. The swings and squats will feel light.';
const GRIP = 'Dry your hands or use chalk between rounds. Your grip will tire first.';

/** Exercises 1 to 5 with 30 seconds between, then a longer rest after each round. */
const circuit = (items: KbItem[]) => (rounds: number): KbBlock[] =>
  Array.from({ length: rounds }, (_, r) =>
    items.flatMap((i, n): KbBlock[] => {
      const last = n === items.length - 1;
      const end = last && r === rounds - 1;
      // Holds and carries count down; everything else waits for a tap.
      const held = i.reps.match(/^(\d+) sec( each side)?/);
      const secs = Number(held?.[1]);
      const name = i.move === 'Kettlebell Suitcase Carry' ? 'Carry' : i.move;
      const doIt: KbBlock[] = held
        ? held[2]
          ? (['right', 'left'] as const).map((side) => ({ secs, text: `${name}, ${side} ${name === 'Carry' ? 'hand' : 'side'}`, moves: [{ move: i.move, reps: `${secs} sec` }], side, round: r + 1 }))
          : [{ secs, text: name, moves: [{ move: i.move, reps: i.reps }], round: r + 1 }]
        : [work(i, r + 1)];
      return [...doIt, ...(end ? [] : [last ? rest(75, 'End of the round. Rest 60 to 90 seconds.') : rest(30, 'Rest')])];
    })
  ).flat();

const FOUNDATION: KbItem[] = [
  { move: 'Kettlebell Goblet Squat', reps: '10', cue: 'Bell at your chest, chest proud, knees over toes. Lower until your thighs are level with the floor.' },
  { move: 'Kettlebell Deadlift', reps: '10', cue: 'Hinge at the hips, flat back, soft knees. Drive through your heels.' },
  { move: 'Two-Hand Kettlebell Swing', reps: '12', cue: 'Snap your hips so the bell floats to chest or shoulder height. Straight arms, tight stomach.' },
  { move: 'Staggered-Stance Row', reps: '10 each side', cue: 'Flat back. Pull the bell towards your lower ribs.' },
  { move: 'Kettlebell Strict Press', reps: '8 each side', cue: 'From the rack, stomach tight, press straight up without arching your back.' },
  { move: 'Kettlebell Halo', reps: '8 each way', cue: 'Bell upside down, held by the sides of the handle. Circle slowly, ribs down.' }
];
const A: KbItem[] = [
  { move: 'Kettlebell Deadlift', reps: '10–12', cue: 'Feet hip-width, bell between your ankles. Hips back, flat back, stand tall.' },
  { move: 'Kettlebell Goblet Squat', reps: '10–12', cue: 'Bell tight to your chest. Sit between your heels, elbows inside your knees.' },
  { move: 'Staggered-Stance Row', reps: '8–10 each side', cue: 'Free forearm on your front thigh. Pull to your hip pocket.' },
  { move: 'Kettlebell Floor Press', reps: '8–10 each side', cue: 'Knees bent, feet flat, upper arm on the floor. Press straight up over your chest.' },
  { move: 'Kettlebell Halo', reps: '6 each way', cue: 'Start at chest height. Circle slowly, ribs down, stomach tight.' }
];
const B: KbItem[] = [
  { move: 'Two-Hand Kettlebell Swing', reps: '15–20', cue: 'Bell a foot in front. Hike it high between your thighs, then snap your hips.' },
  { move: 'Kettlebell Reverse Lunge', reps: '8 each side', cue: 'Bell at your chest. Step back until both knees are at 90 degrees.' },
  { move: 'Kettlebell Strict Press', reps: '6–8 each side', cue: 'Rack with a straight wrist. Glutes and stomach tight, press until your arm is by your ear.' },
  { move: 'Kettlebell Gorilla Row', reps: '8 each side', cue: 'Wide stance, deep hinge. Row from the floor without twisting. One bell is fine.' },
  { move: 'Kettlebell Suitcase Carry', reps: '30 sec each side', cue: 'Walk slowly and tall. Do not lean towards the bell.' }
];
const C: KbItem[] = [
  { move: 'Kettlebell Single-Leg Romanian Deadlift', reps: '8 each side', cue: 'Bell in one hand, stand on the opposite leg. Free leg straight back, hips square.' },
  { move: 'Kettlebell Split Squat', reps: '8–10 each side', cue: 'Long stance, back heel up. Knee straight down, front shin upright.' },
  { move: 'Kettlebell Push-Up', reps: '8–12', cue: 'Hands on the floor beside the bell. Elbows at 45 degrees, chest to the floor.' },
  { move: 'Kettlebell Clean to Front Squat', reps: '6–8 each side', cue: 'Clean to the rack, go straight into a squat, stand and repeat.' },
  { move: 'Dead Bug Pullover', reps: '8–10', cue: 'Bell over your chest. Lower it overhead as one leg goes long, back flat.' }
];
const CHAIN: KbItem[] = [
  { move: 'Single-Arm Kettlebell Swing', reps: '3', cue: 'Hike and snap your hips. Your free arm moves in time.' },
  { move: 'Kettlebell Clean', reps: '3', cue: 'After the 3rd swing, pull your elbow back and guide the bell into the rack.' },
  { move: 'Kettlebell Strict Press', reps: '3', cue: 'Press until your arm is by your ear, then lower to the rack.' },
  { move: 'Kettlebell Racked Reverse Lunge', reps: '3', cue: 'Bell stays in the rack. Step back with the opposite leg, tap the knee gently.' },
  { move: 'Kettlebell Front Squat', reps: '3', cue: 'Widen your stance a little. Sit between your heels, then park the bell safely.' }
];
const GRIND: KbItem[] = [
  { move: 'Kettlebell Single-Leg Romanian Deadlift', reps: '4 each side', cue: 'Bell in your right hand, stand on your left leg. Hips back, flat back.' },
  { move: 'Staggered-Stance Row', reps: '4 each side', cue: 'Right foot back, left forearm on your thigh. Row to your hip pocket.' },
  { move: 'Kettlebell Clean to Thruster', reps: '4 each side', cue: 'Clean, drop into a squat, then use your legs to press overhead.' },
  { move: 'Kettlebell Goblet Squat', reps: '6', cue: 'Both hands. Deep and controlled, no pause at the bottom.' },
  { move: 'Two-Hand Kettlebell Swing', reps: '10', cue: 'From your chest straight into the backswing. 10 crisp swings.' }
];
const ROTATE: KbItem[] = [
  { move: 'Kettlebell Deadlift to High Pull', reps: '3', cue: 'From the floor. Drive your hips up, elbow high and back, bell to chest height.' },
  { move: 'Kettlebell Snatch', reps: '3', cue: 'Punch your hand through at the top so the bell lands softly.', or: 'Kettlebell Clean and Push Press' },
  { move: 'Kettlebell Overhead Reverse Lunge', reps: '3', cue: 'Arm locked overhead, ribs over your hips. Step back.' },
  { move: 'Kettlebell Windmill', reps: '2', cue: 'Feet turned 45 degrees away from the bell. Hip out, slide your hand down your front leg.' },
  { move: 'Around-the-Body Pass', reps: '6', cue: 'Waist height, hand to hand, stomach tight, no swaying.' }
];

const whole = (items: KbItem[]) => items.flatMap((i) => [{ move: i.move, reps: i.reps }, ...(i.or ? [{ move: i.or, reps: 'Easier' }] : [])]);
/** Right side, short rest, left side, longer rest. */
const sided = (items: KbItem[], between: number, after: number) => (rounds: number): KbBlock[] =>
  Array.from({ length: rounds }, (_, r): KbBlock[] => [
    { secs: 0, text: 'All 5 moves, right arm', moves: whole(items), side: 'right', round: r + 1, flow: true },
    rest(between, `Rest ${between} seconds, then swap arms`),
    { secs: 0, text: 'All 5 moves, left arm', moves: whole(items), side: 'left', round: r + 1, flow: true },
    ...(r === rounds - 1 ? [] : [rest(after, 'Both sides done. Rest.')])
  ]).flat();

const hand = (i: number) => (i % 2 ? 'left' : 'right') as 'left' | 'right';
const minutely = (move: string, reps: string, word: string, count: number, from = 0): KbBlock[] =>
  Array.from({ length: count }, (_, i): KbBlock => ({ secs: 60, text: `${word}, ${hand(i + from)} hand. Then rest.`, moves: [{ move, reps }], side: hand(i + from) }));

const WARM_1 = ['Bodyweight Squat', 'Inchworm', 'Push-Up'];
const WARM_2 = ['Hip Circles', 'Bodyweight Squat', 'Arm Swings'];
const WARM_3 = ['Hip Hinge', 'Bodyweight Squat', 'Upper-Back Rotation'];

export const KB_SESSIONS: KbSession[] = [
  {
    id: 'foundation', group: 'Foundation', name: 'Foundation', focus: 'The six basic movements', minutes: '25 to 30', short: 'Foundation: 6 exercises, 3 sets each',
    warmup: WARM_1, items: FOUNDATION, rounds: [3, 3],
    how: ['Do all 3 sets of an exercise before you move on.', 'Rest 20 to 30 seconds between sets.', 'Rest up to 2 minutes when you change exercise.'],
    bell: 'Start with a weight you can control on every rep. Reach the top of your reps before you go heavier.',
    plan: () => FOUNDATION.flatMap((i, n) => [1, 2, 3].flatMap((set): KbBlock[] => [
      { ...work(i, set), text: i.reps.includes('each') ? i.reps : `${i.reps} reps` },
      ...(set < 3 ? [rest(30, 'Rest')] : n < FOUNDATION.length - 1 ? [rest(120, 'New exercise next. Take up to 2 minutes.')] : [])
    ]))
  },
  {
    id: 'a', group: 'Circuits', name: 'Circuit A: strength and hinge', focus: 'Strength and hinge', minutes: 'About 25', short: 'Circuit A: 5 exercises, 3 to 4 rounds',
    warmup: WARM_2, items: A, rounds: [3, 4], how: ['Go through exercises 1 to 5, resting 30 seconds between each.', 'Rest 60 to 90 seconds at the end of the round.', 'Do 3 to 4 rounds.'], bell: PROGRESS, plan: circuit(A)
  },
  {
    id: 'b', group: 'Circuits', name: 'Circuit B: power and fitness', focus: 'Power and conditioning', minutes: '20 to 25', short: 'Circuit B: 5 exercises, 3 to 4 rounds',
    warmup: WARM_2, items: B, rounds: [3, 4], how: ['Go through exercises 1 to 5, resting 30 seconds between each.', 'Rest 60 to 90 seconds at the end of the round.', 'Do 3 to 4 rounds.'], bell: PROGRESS, plan: circuit(B)
  },
  {
    id: 'c', group: 'Circuits', name: 'Circuit C: balance and core', focus: 'One side at a time, and core', minutes: '25 to 30', short: 'Circuit C: 5 exercises, 3 to 4 rounds',
    warmup: WARM_2, items: C, rounds: [3, 4], how: ['Go through exercises 1 to 5, resting 30 seconds between each.', 'Rest 60 to 90 seconds at the end of the round.', 'Do 3 to 4 rounds.'], bell: PROGRESS, plan: circuit(C)
  },
  {
    id: 'flow1', group: 'Flows', name: 'Flow 1: single-arm chain', focus: 'Full-body power and shoulder control', minutes: '20 to 25', short: 'Flow 1: 5 moves without stopping, each arm, 4 to 5 rounds',
    warmup: WARM_3, items: CHAIN, rounds: [4, 5], flow: 'chain', how: ['All 5 moves on your right arm without putting the bell down.', 'Rest 30 seconds, then repeat on your left arm.', 'Rest 90 seconds. Do 4 to 5 rounds.'], bell: WEAKEST, note: GRIP, plan: sided(CHAIN, 30, 90)
  },
  {
    id: 'flow2', group: 'Flows', name: 'Flow 2: hinge and grind', focus: 'Hamstrings, upper back and legs', minutes: '25 to 30', short: 'Flow 2: 1–3 right, 1–3 left, then 4–5 with both hands, 4 rounds',
    warmup: WARM_3, items: GRIND, rounds: [4, 4], flow: 'grind', how: ['Moves 1 to 3 on your right side, then swap hands and do 1 to 3 on your left.', 'Go straight into moves 4 and 5 with both hands.', 'Rest 90 to 120 seconds. Do 4 rounds.'], bell: WEAKEST, note: GRIP,
    plan: (rounds) => Array.from({ length: rounds }, (_, r): KbBlock[] => [
      { secs: 0, text: 'Moves 1–3 right, 1–3 left, then 4 and 5', moves: whole(GRIND), round: r + 1, flow: true },
      ...(r === rounds - 1 ? [] : [rest(105, 'Rest 90 to 120 seconds.')])
    ]).flat()
  },
  {
    id: 'flow3', group: 'Flows', name: 'Flow 3: rotation and core', focus: 'Twisting strength, balance and fitness', minutes: '20 to 25', short: 'Flow 3: 5 moves without stopping, each side, 4 rounds',
    warmup: WARM_3, items: ROTATE, rounds: [4, 4], flow: 'rotate', how: ['All 5 moves on one side without putting the bell down.', 'Rest 45 seconds, then swap sides.', 'Rest 90 seconds. Do 4 rounds.'], bell: WEAKEST, note: 'Still learning the snatch? Do a clean and push press instead.', plan: sided(ROTATE, 45, 90)
  },
  {
    id: 'timed1', group: 'Timed', name: 'Swings and deadlifts', focus: 'Two 10-minute blocks', minutes: '23', short: '10 swings + 10 sumo deadlifts for 10 min, twice',
    warmup: WARM_3, rounds: [1, 1], items: [{ move: 'Two-Hand Kettlebell Swing', reps: '10', cue: 'Hips throw the bell.' }, { move: 'Kettlebell Sumo Deadlift', reps: '10', cue: 'Wide stance, flat back.' }],
    how: ['10 two-hand swings, then 10 sumo deadlifts. Repeat for 10 minutes.', 'Rest 3 minutes, then do another 10 minutes.'], bell: 'Pick a bell you could swing 20 times. Put it down if your back starts to round.',
    note: 'From a university study of people new to kettlebells. They did three 10-minute rounds.',
    plan: () => { const b: KbBlock = { secs: 600, text: '10 swings, then 10 deadlifts. Steady pace.', moves: [{ move: 'Two-Hand Kettlebell Swing', reps: '10' }, { move: 'Kettlebell Sumo Deadlift', reps: '10' }] }; return [b, rest(180, 'Rest 3 minutes'), b]; }
  },
  {
    id: 'timed2', group: 'Timed', name: 'Swings and get-ups', focus: '100 swings and 10 get-ups', minutes: '21', short: '10 one-arm swings a minute for 10 min, then 1 get-up a minute for 10 min',
    warmup: WARM_3, rounds: [1, 1], items: [{ move: 'Single-Arm Kettlebell Swing', reps: '10 a minute', cue: 'Swap hands each minute.' }, { move: 'Turkish Get-Up', reps: '1 a minute', cue: 'Slow and steady. Swap hands each minute.' }],
    how: ['Every minute for 10 minutes: 10 one-arm swings, then rest. Swap hands.', 'Rest 1 minute.', 'Every minute for 10 minutes: 1 get-up, then rest. Swap hands.'], bell: 'Use a lighter bell for the get-ups. Learn them with no weight first.', note: 'A standard coaching routine.',
    plan: () => [...minutely('Single-Arm Kettlebell Swing', '10', '10 swings', 10), rest(60, 'Rest. Change to a lighter bell if you have one.'), ...minutely('Turkish Get-Up', '1', '1 get-up', 10)]
  },
  {
    id: 'timed3', group: 'Timed', name: 'Clean, press and squat', focus: 'One set every minute', minutes: '20 to 30', short: '2 cleans, 1 press, 3 squats every minute, swapping sides',
    warmup: WARM_3, rounds: [20, 30], items: [{ move: 'Kettlebell Clean', reps: '2', cue: 'Land it softly.' }, { move: 'Kettlebell Strict Press', reps: '1', cue: 'Glutes tight.' }, { move: 'Kettlebell Front Squat', reps: '3', cue: 'Elbow in.' }],
    how: ['Every minute: 2 cleans, 1 press and 3 front squats on one side, then rest.', 'Swap sides each minute.', 'Start at 20 minutes and build to 30.'], bell: 'Pick a bell you could press 5 times.', note: 'A standard coaching complex, done with one bell.',
    plan: (rounds) => Array.from({ length: rounds }, (_, i): KbBlock => ({ secs: 60, text: `${hand(i) === 'right' ? 'Right' : 'Left'} side. Then rest.`, moves: [{ move: 'Kettlebell Clean', reps: '2' }, { move: 'Kettlebell Strict Press', reps: '1' }, { move: 'Kettlebell Front Squat', reps: '3' }], side: hand(i) }))
  },
  {
    id: 'timed4', group: 'Timed', name: 'Snatch intervals', focus: '15 seconds on, 15 off', minutes: '20', short: '15 sec snatches, 15 sec rest, for 20 min',
    warmup: WARM_3, rounds: [1, 1], items: [{ move: 'Kettlebell Snatch', reps: '15 sec', cue: 'Swap hands every set.', or: 'Single-Arm Kettlebell Swing' }],
    how: ['15 seconds of snatches, then 15 seconds of rest. Swap hands every set.', 'Do one-arm swings instead until your snatch is solid.'], bell: 'Go lighter than for your other sessions.', note: 'From an American Council on Exercise study of experienced lifters.',
    plan: () => Array.from({ length: 40 }, (_, i): KbBlock[] => [{ secs: 15, text: `${hand(i) === 'right' ? 'Right' : 'Left'} hand`, moves: [{ move: 'Kettlebell Snatch', reps: '15 sec' }, { move: 'Single-Arm Kettlebell Swing', reps: 'Easier' }], side: hand(i) }, rest(15, `Rest. Next: ${hand(i + 1)} hand`)]).flat()
  }
];

const FLOOR_1: KbItem[] = [
  { move: 'Bodyweight Squat', reps: '15', cue: 'Sit between your heels, chest up, stand tall.' },
  { move: 'Push-Up', reps: '8–12', cue: 'Body in a straight line, chest to the floor. Hands on a bed or desk to make it easier.' },
  { move: 'Bodyweight Reverse Lunge', reps: '8 each side', cue: 'Step back, knee down gently, push up through the front heel.' },
  { move: 'Glute Bridge', reps: '15', cue: 'Feet flat, squeeze at the top for a second.' },
  { move: 'Plank', reps: '30 sec', cue: 'Elbows under your shoulders, glutes tight.' }
];
const FLOOR_2: KbItem[] = [
  { move: 'Bodyweight Split Squat', reps: '10 each side', cue: 'Long stance, back heel up, knee straight down.' },
  { move: 'Wide Push-Up', reps: '8–12', cue: 'Hands wider than your shoulders. Hands on a bed or desk to make it easier.' },
  { move: 'Superman Hold', reps: '12', cue: 'Lift your chest and legs together, pause, lower slowly.' },
  { move: 'Side Plank', reps: '20 sec each side', cue: 'Hips high, body straight from head to feet.' },
  { move: 'Crunch', reps: '15', cue: 'Curl your ribs to your hips. Do not pull on your neck.' }
];
const floor = (id: string, n: number, focus: string, items: KbItem[]): KbSession => ({
  id, group: 'No equipment', name: `No-equipment circuit ${n}`, focus, minutes: 'About 25', short: `Circuit ${n}: 5 exercises, 3 rounds`, warmup: WARM_2, items, rounds: [3, 3],
  how: ['Go through exercises 1 to 5, resting 30 seconds between each.', 'Rest 60 to 90 seconds at the end of the round.', 'Do 3 rounds.'], bell: '', plan: circuit(items)
});
/** For mornings with no kit, such as travel days. */
export const CIRCUITS: KbSession[] = [floor('floor1', 1, 'Legs, chest and core', FLOOR_1), floor('floor2', 2, 'Legs, back and waist', FLOOR_2)];
/** Session numbers from here up are the no-equipment circuits. */
export const CIRCUIT_FROM = 100;
/** What to call a morning session. */
export const sessionWord = (x: KbSession): 'Circuit' | 'Kettlebells' => (x.group === 'No equipment' ? 'Circuit' : 'Kettlebells');

export const kbById = (id: string): KbSession => [...KB_SESSIONS, ...CIRCUITS].find((s) => s.id === id) ?? KB_SESSIONS[0];

/**
 * Weeks 1 and 2 learn the basics, 3 to 5 take the circuits in turn, 6 to 10 take the flows in turn.
 * The number is the week (from 0) times ten, plus which session of that week it is.
 */
export const kbSession = (n: number): KbSession => {
  if (n >= CIRCUIT_FROM) return CIRCUITS[(n - CIRCUIT_FROM) % CIRCUITS.length];
  const week = Math.floor(n / 10);
  const nth = n % 10;
  if (week < 2) return kbById('foundation');
  if (week < 5) return kbById(['a', 'b', 'c'][((week - 2) * 2 + nth) % 3]);
  return kbById(['flow1', 'flow2', 'flow3'][((week - 5) * 2 + nth) % 3]);
};
