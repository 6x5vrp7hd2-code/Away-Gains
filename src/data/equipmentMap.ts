export type EquipmentItem =
  | 'barbell_rack'
  | 'dumbbells'
  | 'kettlebells'
  | 'cables'
  | 'leg_machines'
  | 'upper_machines'
  | 'pullup_dip'
  | 'bands_bodyweight';

export interface BodyPartExercise {
  muscleGroup: string;
  slotLabel: string;
  setsReps: string;
  rest: string;
  /** Returns '' when this exercise cannot be done with the equipment. */
  pickExercise: (eq: EquipmentItem[], jointFriendly: boolean) => string;
  leaveTopUpNote: string;
}

/**
 * Five workouts, so every muscle group is trained about once a week:
 * chest and biceps, shoulders and triceps, back, legs, core.
 * Each opens with one main compound lift, then 2 or 3 exercises per body part
 * picked from a pool that moves on every time the workout comes round.
 * People at home who train three days a week or fewer get the full-body workout instead,
 * so every muscle group is still trained each week.
 */
export type SessionId = 'chest_biceps' | 'shoulders_triceps' | 'back' | 'legs' | 'core' | 'full_body';

export interface WorkoutTemplate {
  id: SessionId;
  title: string;
  focus: string;
  /** The main compound lift for this time round (0 = first time). */
  main: (round: number) => BodyPartExercise;
  groups: { pool: BodyPartExercise[]; count: number }[];
  /** Kept for code that lists every exercise; the main lift plus the whole pool. */
  exercises: BodyPartExercise[];
}

const has = (eq: EquipmentItem[], ...items: EquipmentItem[]) => items.some((i) => eq.includes(i));
type Option = [EquipmentItem | 'any', string];
const first = (options: Option[]) => (eq: EquipmentItem[]) => options.find(([need]) => need === 'any' || has(eq, need))?.[1] ?? '';
const ex = (muscleGroup: string, setsReps: string, rest: string, cue: string, options: Option[]): BodyPartExercise => ({
  muscleGroup,
  slotLabel: muscleGroup,
  setsReps,
  rest,
  pickExercise: first(options),
  leaveTopUpNote: cue
});

/* ---------------- Main lifts ---------------- */

const BENCH = ex('Chest (main lift)', '4 × 6–8', '2.5 min', 'Shoulder blades squeezed together, feet planted. Lower to mid-chest for 2 seconds.', [
  ['barbell_rack', 'Barbell Bench Press'],
  ['dumbbells', 'Dumbbell Bench Press'],
  ['upper_machines', 'Machine Chest Press'],
  ['kettlebells', 'Kettlebell Floor Press'],
  ['any', 'Push-Up']
]);
/** German Volume Training: 10 sets of 10 at about 60% of your best single rep. Every third time round. */
const BENCH_GVT = ex('Chest (main lift, GVT)', '10 × 10', '90 sec', 'German Volume Training: 10 sets of 10 at about 60% of your best single lift. Keep the same weight for all 10 sets.', [
  ['barbell_rack', 'Barbell Bench Press'],
  ['dumbbells', 'Dumbbell Bench Press'],
  ['upper_machines', 'Machine Chest Press'],
  ['any', 'Push-Up']
]);
const PRESS = ex('Shoulders (main lift)', '4 × 6–8', '2.5 min', 'Ribs down and glutes tight so your lower back does not arch. Press straight up.', [
  ['barbell_rack', 'Overhead Barbell Press'],
  ['dumbbells', 'Seated Dumbbell Shoulder Press'],
  ['upper_machines', 'Machine Shoulder Press'],
  ['kettlebells', 'Kettlebell Shoulder Press'],
  ['any', 'Pike Push-Up']
]);
const PRESS_DB = ex('Shoulders (main lift)', '4 × 8–10', '2 min', 'Sit tall against the bench. Lower to ear height.', [
  ['dumbbells', 'Seated Dumbbell Shoulder Press'],
  ['barbell_rack', 'Overhead Barbell Press'],
  ['kettlebells', 'Kettlebell Shoulder Press'],
  ['any', 'Pike Push-Up']
]);
const PULLDOWN = ex('Back (main lift)', '4 × 8–10', '2 min', 'Pull your elbows down to your ribs and lean back slightly. Control the way up.', [
  ['cables', 'Lat Pulldown'],
  ['pullup_dip', 'Pull-Up (Use a band if needed)'],
  ['any', 'Band Lat Pulldown']
]);
const PULLUP = ex('Back (main lift)', '4 × 6–10', '2 min', 'Full hang at the bottom, chin over the bar at the top. Use a band or the machine if needed.', [
  ['pullup_dip', 'Pull-Up (Use a band if needed)'],
  ['cables', 'Lat Pulldown'],
  ['any', 'Band Lat Pulldown']
]);
const SQUAT = ex('Legs (main lift)', '4 × 6–8', '3 min', 'Brace your stomach, sit down between your heels, knees follow your toes.', [
  ['barbell_rack', 'Barbell Back Squat'],
  ['leg_machines', 'Hack Squat or 45° Leg Press'],
  ['kettlebells', 'Kettlebell Goblet Squat'],
  ['dumbbells', 'Heel-Elevated Dumbbell Goblet Squat'],
  ['any', 'Bodyweight Split Squat']
]);
const HACK = ex('Legs (main lift)', '4 × 8–10', '2.5 min', 'Feet shoulder width, go as deep as your hips stay tucked.', [
  ['leg_machines', 'Hack Squat or 45° Leg Press'],
  ['barbell_rack', 'Barbell Back Squat'],
  ['kettlebells', 'Kettlebell Goblet Squat'],
  ['any', 'Bodyweight Split Squat']
]);
const SWINGS = ex('Core (main lift)', '5 × 20', '60 sec', 'Hips back, then snap them forward. Squeeze your glutes and brace hard at the top.', [
  ['kettlebells', 'Kettlebell Swings'],
  ['dumbbells', 'Dumbbell Swings'],
  ['any', 'Glute Bridge']
]);

/* ---------------- Pools that rotate ---------------- */

const CHEST: BodyPartExercise[] = [
  ex('Upper chest', '3 × 8–12', '2 min', 'Bench at about 30 degrees. Elbows slightly tucked.', [['dumbbells', 'Incline Dumbbell Press'], ['barbell_rack', 'Incline Smith Machine Press'], ['any', 'Feet-Elevated Push-Up']]),
  ex('Chest', '3 × 12–15', '60 sec', 'Soft elbows, open wide, squeeze your chest to bring the hands together.', [['cables', 'Cable Chest Fly'], ['upper_machines', 'Pec Deck Chest Fly'], ['dumbbells', 'Dumbbell Chest Fly'], ['any', 'Wide Push-Up']]),
  ex('Lower chest', '3 × 8–12', '90 sec', 'Lean forward slightly and lower until your shoulders are level with your elbows.', [['pullup_dip', 'Chest Dips'], ['cables', 'High-to-Low Cable Fly'], ['any', 'Push-Up']]),
  ex('Chest', '3 × 10–12', '90 sec', 'Smooth reps, full stretch at the bottom.', [['upper_machines', 'Machine Chest Press'], ['dumbbells', 'Flat Dumbbell Press'], ['kettlebells', 'Kettlebell Floor Press'], ['any', 'Push-Up']]),
  ex('Chest', '3 × max', '90 sec', 'Body in a straight line. Stop 1 or 2 reps before failure.', [['any', 'Push-Up']])
];
const BICEPS: BodyPartExercise[] = [
  ex('Biceps', '3 × 10–12', '60 sec', 'No swinging. Lower for 2 seconds.', [['dumbbells', 'Incline Dumbbell Curl'], ['cables', 'Cable Curl'], ['kettlebells', 'Kettlebell Curl'], ['any', 'Band Curl']]),
  ex('Biceps and forearms', '3 × 10–12', '60 sec', 'Thumbs up, elbows pinned to your sides.', [['dumbbells', 'Dumbbell Hammer Curl'], ['kettlebells', 'Kettlebell Hammer Curl'], ['cables', 'Rope Hammer Curl'], ['any', 'Band Hammer Curl']]),
  ex('Biceps', '3 × 8–10', '90 sec', 'Stand tall, elbows still. Squeeze at the top.', [['barbell_rack', 'EZ-Bar Curl'], ['dumbbells', 'Standing Dumbbell Curl'], ['cables', 'Cable Curl'], ['any', 'Band Curl']]),
  ex('Biceps', '3 × 12–15', '60 sec', 'Upper arm on the pad. Do not lock out hard at the bottom.', [['upper_machines', 'Machine Preacher Curl'], ['dumbbells', 'Concentration Curl'], ['cables', 'Cable Curl'], ['any', 'Band Curl']])
];
const SHOULDERS: BodyPartExercise[] = [
  ex('Side shoulders', '3 × 12–15', '60 sec', 'Light weight. Lead with your elbows and stop at shoulder height.', [['dumbbells', 'Dumbbell Lateral Raise'], ['cables', 'Cable Lateral Raise'], ['any', 'Band Lateral Raise']]),
  ex('Rear shoulders', '3 × 12–15', '60 sec', 'Pull to your forehead, elbows high. Good for shoulder health.', [['cables', 'Cable Face Pull'], ['dumbbells', 'Dumbbell Rear Delt Fly'], ['any', 'Band Pull-Apart']]),
  ex('Front shoulders', '3 × 10–12', '60 sec', 'Raise to eye level, no swinging.', [['dumbbells', 'Dumbbell Front Raise'], ['cables', 'Cable Front Raise'], ['kettlebells', 'Kettlebell Front Raise'], ['any', 'Band Front Raise']]),
  ex('Side shoulders', '3 × 15', '45 sec', 'Slow and controlled, cable at your side.', [['cables', 'Single-Arm Cable Lateral Raise'], ['dumbbells', 'Seated Dumbbell Lateral Raise'], ['any', 'Band Lateral Raise']]),
  ex('Shoulders', '3 × 10', '90 sec', 'Start with palms facing you and turn them forward as you press.', [['dumbbells', 'Arnold Press'], ['kettlebells', 'Kettlebell Shoulder Press'], ['any', 'Pike Push-Up']])
];
const TRICEPS: BodyPartExercise[] = [
  ex('Triceps', '3 × 10–12', '60 sec', 'Upper arms still. Only your forearms move.', [['cables', 'Cable Triceps Pressdown'], ['any', 'Band Triceps Pressdown']]),
  ex('Triceps (long head)', '3 × 10–12', '60 sec', 'Elbows point up and stay close. Deep stretch at the bottom.', [['cables', 'Overhead Rope Triceps Extension'], ['dumbbells', 'Dumbbell Overhead Triceps Extension'], ['kettlebells', 'Kettlebell Overhead Triceps Extension'], ['any', 'Band Overhead Triceps Extension']]),
  ex('Triceps', '3 × 8–12', '90 sec', 'Upright body to keep the work on your triceps.', [['pullup_dip', 'Triceps Dips'], ['dumbbells', 'Dumbbell Skull Crusher'], ['any', 'Bench Dips']]),
  ex('Triceps', '3 × 8–10', '90 sec', 'Hands shoulder width, elbows tucked to your sides.', [['barbell_rack', 'Close-Grip Bench Press'], ['dumbbells', 'Dumbbell Skull Crusher'], ['any', 'Diamond Push-Up']])
];
const BACK: BodyPartExercise[] = [
  ex('Back (thickness)', '4 × 8–10', '2 min', 'Squeeze your shoulder blades together at the top and hold for a second.', [['upper_machines', 'Chest-Supported Machine Row'], ['dumbbells', 'Chest-Supported Dumbbell Row'], ['cables', 'Seated Cable Row'], ['kettlebells', 'Kettlebell Bent-Over Row'], ['any', 'Band Row']]),
  ex('Back (single arm)', '3 × 10–12', '90 sec', 'Pull towards your hip, not your chest. Keep your back flat.', [['dumbbells', 'Single-Arm Dumbbell Row'], ['kettlebells', 'Single-Arm Kettlebell Row'], ['cables', 'Single-Arm Cable Row'], ['any', 'Single-Arm Band Row']]),
  ex('Back (thickness)', '3 × 8–10', '2 min', 'Hinge to about 45 degrees, flat back, pull to your belly button.', [['barbell_rack', 'Barbell Bent-Over Row'], ['kettlebells', 'Kettlebell Bent-Over Row'], ['dumbbells', 'Dumbbell Bent-Over Row'], ['any', 'Band Row']]),
  ex('Back (width)', '3 × 12–15', '60 sec', 'Straight arms, sweep the bar down to your thighs.', [['cables', 'Straight-Arm Cable Pulldown'], ['dumbbells', 'Dumbbell Pullover'], ['any', 'Band Straight-Arm Pulldown']]),
  ex('Back (width)', '3 × 10–12', '90 sec', 'Narrow grip, pull to your upper chest.', [['cables', 'Close-Grip Lat Pulldown'], ['pullup_dip', 'Chin-Up'], ['any', 'Band Lat Pulldown']]),
  ex('Lower back', '3 × 12–15', '60 sec', 'Move from the hips. Stop when your body is straight.', [['leg_machines', 'Back Extension'], ['any', 'Superman Hold']])
];
const LEGS: BodyPartExercise[] = [
  ex('Hamstrings and glutes', '3 × 8–10', '2 min', 'Push your hips back with soft knees. Stop when you feel a stretch in your hamstrings.', [['barbell_rack', 'Barbell Romanian Deadlift'], ['dumbbells', 'Dumbbell Romanian Deadlift'], ['kettlebells', 'Kettlebell Romanian Deadlift'], ['any', 'Glute Bridge']]),
  ex('Hamstrings', '3 × 10–12', '90 sec', 'Slow on the way back. Hips stay down.', [['leg_machines', 'Seated or Lying Leg Curl Machine'], ['any', 'Sliding Floor Hamstring Curl']]),
  ex('Single leg', '3 × 10/side', '90 sec', 'Step back, front knee over your middle toes, then drive up through the front heel.', [['dumbbells', 'Dumbbell Reverse Lunge'], ['kettlebells', 'Kettlebell Reverse Lunge'], ['any', 'Bodyweight Reverse Lunge']]),
  ex('Quads', '3 × 12–15', '60 sec', 'Pause for a second at the top.', [['leg_machines', 'Leg Extension Machine'], ['dumbbells', 'Dumbbell Step-Up'], ['any', 'Bodyweight Split Squat']]),
  ex('Glutes', '3 × 10–12', '90 sec', 'Chin tucked, ribs down, squeeze at the top for a second.', [['barbell_rack', 'Barbell Hip Thrust'], ['dumbbells', 'Dumbbell Hip Thrust'], ['any', 'Glute Bridge']]),
  ex('Single leg', '3 × 8/side', '90 sec', 'Back foot on a bench, drop straight down.', [['dumbbells', 'Dumbbell Bulgarian Split Squat'], ['kettlebells', 'Kettlebell Bulgarian Split Squat'], ['any', 'Bulgarian Split Squat']]),
  ex('Calves', '3 × 12–15', '60 sec', 'Pause for a second at the bottom and the top.', [['any', 'Standing Calf Raise']])
];
const CORE: BodyPartExercise[] = [
  ex('Core (front)', '3 × 45 sec', '45 sec', 'Elbows under shoulders, squeeze glutes, body in a straight line.', [['any', 'Plank']]),
  ex('Core (front)', '3 × 15', '45 sec', 'Lift your shoulders by curling your ribs to your hips. Do not pull on your neck.', [['cables', 'Cable Crunch'], ['any', 'Crunch']]),
  ex('Core (lower)', '3 × 10–12', '60 sec', 'Curl your pelvis up, no swinging.', [['pullup_dip', 'Hanging Knee Raise'], ['any', 'Reverse Crunch']]),
  ex('Core (sides)', '3 × 30 sec/side', '45 sec', 'Hips high, body straight from head to feet.', [['any', 'Side Plank']]),
  ex('Core (anti-rotation)', '3 × 10/side', '45 sec', 'Press out and hold for a second. Do not let the cable turn you.', [['cables', 'Pallof Press'], ['bands_bodyweight', 'Band Pallof Press'], ['any', 'Bird-Dog']]),
  ex('Core (rotation)', '3 × 20', '45 sec', 'Feet down if you need to. Turn from your ribs, not your arms.', [['kettlebells', 'Kettlebell Russian Twist'], ['dumbbells', 'Dumbbell Russian Twist'], ['any', 'Russian Twist']]),
  ex('Core (deep)', '3 × 10/side', '45 sec', 'Press your lower back into the floor the whole time.', [['any', 'Floor Dead Bugs']]),
  ex('Core and grip', '3 × 40 sec', '60 sec', 'Heavy bells, tall posture, short steps.', [['kettlebells', "Kettlebell Farmer's Carry"], ['dumbbells', "Dumbbell Farmer's Carry"], ['any', 'Plank']])
];

/** Leg work for full-body days: leaves out calves and leg extensions, so a hinge or a single-leg move always comes up. */
const FULL_LEGS = LEGS.filter((l) => l.muscleGroup !== 'Calves' && l.muscleGroup !== 'Quads');
const FULL_MAINS = [SQUAT, BENCH, PULLDOWN, HACK, PRESS, PULLUP];

const mk = (id: SessionId, title: string, focus: string, main: (r: number) => BodyPartExercise, groups: { pool: BodyPartExercise[]; count: number }[]): WorkoutTemplate => ({
  id,
  title,
  focus,
  main,
  groups,
  exercises: [main(0), ...groups.flatMap((g) => g.pool)]
});

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  mk('chest_biceps', 'Chest and biceps', 'Bench press first, then chest, then biceps', (r) => (r % 3 === 2 ? BENCH_GVT : BENCH), [
    { pool: CHEST, count: 2 },
    { pool: BICEPS, count: 2 }
  ]),
  mk('shoulders_triceps', 'Shoulders and triceps', 'Overhead press first, then shoulders, then triceps', (r) => (r % 2 ? PRESS_DB : PRESS), [
    { pool: SHOULDERS, count: 2 },
    { pool: TRICEPS, count: 2 }
  ]),
  mk('back', 'Back', 'Lat pulldown or pull-ups first, then rows and back work', (r) => (r % 2 ? PULLUP : PULLDOWN), [{ pool: BACK, count: 3 }]),
  mk('legs', 'Legs', 'Squat first, then hamstrings, glutes, single leg and calves', (r) => (r % 2 ? HACK : SQUAT), [{ pool: LEGS, count: 4 }]),
  mk('core', 'Core', 'Kettlebell swings first, then plank, crunches and core work', () => SWINGS, [{ pool: CORE, count: 4 }]),
  mk('full_body', 'Full body', 'One big lift first, then legs, chest, back, shoulders and core', (r) => FULL_MAINS[r % 6], [
    { pool: FULL_LEGS, count: 1 },
    { pool: CHEST, count: 1 },
    { pool: BACK, count: 1 },
    { pool: SHOULDERS, count: 1 },
    { pool: CORE, count: 1 }
  ])
];

/* ---------------- Kettlebell sessions ---------------- */

/** One stretch of the session timer. No moves means rest. */
export interface KbBlock { secs: number; text: string; moves: string[] }
export interface KbSession {
  name: string;
  minutes: number;
  /** One line for the printed logbook. */
  short: string;
  /** What to do, in order. */
  how: string[];
  /** Where the routine comes from. */
  why: string;
  bell: string;
  moves: string[];
  blocks: KbBlock[];
}

const REST = (secs: number, text = 'Rest. Shake your arms out and breathe.'): KbBlock => ({ secs, text, moves: [] });
const hand = (i: number) => (i % 2 ? 'left' : 'right');
const total = (blocks: KbBlock[]) => Math.round(blocks.reduce((n, b) => n + b.secs, 0) / 60);
const make = (s: Omit<KbSession, 'minutes' | 'moves'>): KbSession => ({ ...s, minutes: total(s.blocks), moves: [...new Set(s.blocks.flatMap((b) => b.moves))] });

/** Rounds of 10 two-hand swings and 10 sumo deadlifts, from Thomas et al., J Strength Cond Res 2014 (PubMed 24345977). */
const swingsAndDeadlifts = (): KbSession => {
  const moves = ['Two-Hand Kettlebell Swing', 'Kettlebell Sumo Deadlift'];
  const round: KbBlock = { secs: 600, text: '10 swings, then 10 deadlifts. Repeat at a steady pace.', moves };
  return make({
    name: 'Swings and deadlifts',
    short: '10 two-hand swings + 10 sumo deadlifts, repeat for 10 min. Rest 3 min. Do it again',
    how: ['10 two-hand swings, then 10 sumo deadlifts.', 'Keep repeating for 10 minutes.', 'Rest 3 minutes, then do another 10 minutes.'],
    why: 'Taken from a university study of people new to kettlebells. They did three 10-minute rounds; this uses two to stay under 30 minutes.',
    bell: 'Pick a bell you could swing 20 times. Put it down whenever your back starts to round.',
    blocks: [round, REST(180), round]
  });
};
/** 100 one-arm swings and 10 get-ups on the clock: the best-known two-move kettlebell routine. */
const swingsAndGetUps = (): KbSession =>
  make({
    name: 'Swings and get-ups',
    short: '10 one-arm swings every minute for 10 min, swapping hands. Rest 1 min. 1 get-up every minute for 10 min, swapping hands',
    how: ['Every minute, on the minute: 10 one-arm swings, then rest until the next minute. Swap hands each time.', 'After 10 minutes, rest for 1 minute.', 'Every minute: 1 get-up, then rest. Swap hands each time.'],
    why: 'The best-known two-move kettlebell routine: 100 swings and 10 get-ups. It is used by strength coaches rather than taken from a trial.',
    bell: 'Use a lighter bell for the get-ups. Learn them with no weight first.',
    blocks: [
      ...Array.from({ length: 10 }, (_, i): KbBlock => ({ secs: 60, text: `10 swings, ${hand(i)} hand. Then rest.`, moves: ['Single-Arm Kettlebell Swing'] })),
      REST(60, 'Rest. Change to a lighter bell if you have one.'),
      ...Array.from({ length: 10 }, (_, i): KbBlock => ({ secs: 60, text: `1 get-up, ${hand(i)} hand. Then rest.`, moves: ['Turkish Get-Up'] }))
    ]
  });
/** Two cleans, one press, three front squats every minute, building from 20 to 30 minutes over the block. */
const cleanPressSquat = (visit: number): KbSession => {
  const mins = [20, 22, 25, 28, 30][Math.min(4, visit)];
  return make({
    name: 'Clean, press and squat',
    short: `Every minute for ${mins} min: 2 cleans, 1 press, 3 front squats on one side, then rest. Swap sides each minute`,
    how: [`Every minute, on the minute, for ${mins} minutes: 2 cleans, 1 press and 3 front squats on one side.`, 'Rest until the next minute, then do the other side.', 'Stop early if you can no longer press with a straight wrist.'],
    why: 'A long-established strength complex, done here with one bell. Coaches build it up towards 30 minutes, so yours grows from 20 to 30 over the 70 days.',
    bell: 'Pick a bell you could press 5 times.',
    blocks: Array.from({ length: mins }, (_, i): KbBlock => ({ secs: 60, text: `2 cleans, 1 press, 3 squats: ${hand(i)} side. Then rest.`, moves: ['Kettlebell Clean', 'Kettlebell Strict Press', 'Kettlebell Front Squat'] }))
  });
};
/** 15 seconds on, 15 off for 20 minutes: the American Council on Exercise kettlebell study (2010). */
const intervals = (visit: number): KbSession => {
  const learn = visit < 2;
  const move = learn ? 'Single-Arm Kettlebell Swing' : 'Kettlebell Snatch';
  const word = learn ? 'swings' : 'snatches';
  return make({
    name: learn ? 'Swing intervals' : 'Snatch intervals',
    short: `15 sec one-arm ${word}, 15 sec rest, for 20 min. Swap hands each set`,
    how: [`15 seconds of one-arm ${word}, then 15 seconds of rest.`, 'Swap hands every set, for 20 minutes.', learn ? 'You use swings for the first two of these sessions, then move on to snatches.' : 'Not happy with your snatch yet? Do one-arm swings instead.'],
    why: 'The 20-minute format from an American Council on Exercise study. The people in it were experienced and did snatches, so you start with swings.',
    bell: 'Go lighter than for your other sessions.',
    blocks: Array.from({ length: 40 }, (_, i): KbBlock[] => [{ secs: 15, text: `${learn ? 'Swings' : 'Snatches'}, ${hand(i)} hand`, moves: [move] }, REST(15, `Rest. Next: ${hand(i + 1)} hand`)]).flat()
  });
};

/** Session n (0 upwards): the four routines in turn, easiest to learn first. */
export const kbSession = (n: number): KbSession => {
  const visit = Math.floor(n / 4);
  return [swingsAndDeadlifts, swingsAndGetUps, () => cleanPressSquat(visit), () => intervals(visit)][n % 4]();
};

export interface GalleyFoodItem {
  id: string;
  name: string;
  category: 'Protein' | 'Carbs' | 'Mixed / Galley Dish' | 'Luggage / Snack';
  portionLabel: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const GALLEY_FOOD_DATABASE: GalleyFoodItem[] = [
  { id: 'chk_breast', name: 'Grilled / Baked Chicken Breast (No Skin)', category: 'Protein', portionLabel: '1 medium breast (~180g)', kcal: 295, protein: 55, carbs: 0, fat: 6 },
  { id: 'steak_lean', name: 'Grilled Lean Steak / Roast Beef (Fat Trimmed)', category: 'Protein', portionLabel: '1 portion (~180g)', kcal: 340, protein: 50, carbs: 0, fat: 14 },
  { id: 'fish_baked', name: 'Baked White Fish / Salmon Fillet', category: 'Protein', portionLabel: '1 fillet (~180g)', kcal: 310, protein: 42, carbs: 0, fat: 15 },
  { id: 'eggs_3', name: 'Poached / Boiled / Scrambled Eggs (3 Eggs)', category: 'Protein', portionLabel: '3 large eggs', kcal: 230, protein: 19, carbs: 2, fat: 16 },
  { id: 'whey_scoop', name: 'Whey Protein Shake (Packed in Your Bag)', category: 'Luggage / Snack', portionLabel: '1 scoop (30g) in water', kcal: 120, protein: 24, carbs: 3, fat: 1 },
  { id: 'greek_yog', name: 'Low-Fat Greek Yogurt / Skyr Pot', category: 'Protein', portionLabel: '1 pot (~200g)', kcal: 130, protein: 20, carbs: 8, fat: 1 },
  { id: 'rice_scoop', name: 'Steamed White or Brown Rice', category: 'Carbs', portionLabel: '1 large serving spoon (~200g)', kcal: 260, protein: 5, carbs: 56, fat: 1 },
  { id: 'potato_baked', name: 'Boiled New Potatoes / Jacket Potato', category: 'Carbs', portionLabel: '1 large potato (~250g)', kcal: 215, protein: 5, carbs: 48, fat: 0 },
  { id: 'oats_bowl', name: 'Porridge Oats (Made with Semi-Skimmed Milk)', category: 'Carbs', portionLabel: '1 standard bowl', kcal: 320, protein: 13, carbs: 50, fat: 7 },
  { id: 'toast_2', name: 'Wholemeal Toast (2 Slices, Dry/Light Scrape)', category: 'Carbs', portionLabel: '2 slices', kcal: 210, protein: 8, carbs: 36, fat: 3 },
  { id: 'banana_fruit', name: 'Banana or Apple (Mess Hall Fruit Bowl)', category: 'Carbs', portionLabel: '1 medium piece', kcal: 95, protein: 1, carbs: 24, fat: 0 },
  { id: 'galley_chilli', name: 'Mess Hall Chilli Con Carne / Bolognese', category: 'Mixed / Galley Dish', portionLabel: '1 standard ladle (~250g)', kcal: 380, protein: 32, carbs: 18, fat: 19 },
  { id: 'galley_curry', name: 'Mess Hall Chicken Curry (Creamy/Oil Sauce)', category: 'Mixed / Galley Dish', portionLabel: '1 standard serving (~280g)', kcal: 490, protein: 34, carbs: 22, fat: 29 },
  { id: 'fried_fish', name: 'Battered / Deep-Fried Fish or Schnitzel', category: 'Mixed / Galley Dish', portionLabel: '1 fillet (~200g)', kcal: 460, protein: 28, carbs: 32, fat: 24 },
  { id: 'veg_plate', name: 'Steamed Broccoli, Green Beans & Salad', category: 'Carbs', portionLabel: 'Half-plate serving', kcal: 65, protein: 4, carbs: 11, fat: 0 }
];
