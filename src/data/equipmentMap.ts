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
  /** Returns '' when the slot is skipped with this equipment. */
  pickExercise: (eq: EquipmentItem[], jointFriendly: boolean) => string;
  leaveTopUpNote: string;
}

/**
 * Push, pull, legs. Each day trains one group of muscles, in a fixed order:
 * big compound lift first, then smaller muscles, then a kettlebell finisher where there is one.
 */
export type SessionId = 'push' | 'pull' | 'legs';

export interface WorkoutTemplate {
  id: SessionId;
  title: string;
  focus: string;
  exercises: BodyPartExercise[];
}

const has = (eq: EquipmentItem[], ...items: EquipmentItem[]) => items.some((i) => eq.includes(i));

const SWING: BodyPartExercise = {
  muscleGroup: 'Kettlebell finisher',
  slotLabel: 'Kettlebell finisher',
  setsReps: '4 × 15',
  rest: '60 sec',
  pickExercise: (eq) => (has(eq, 'kettlebells') ? 'Kettlebell Swings' : ''),
  leaveTopUpNote: 'Push your hips back and snap them forward. The bell floats up to chest height; your arms only guide it.'
};

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'push',
    title: 'Push: chest, shoulders and triceps',
    focus: 'Chest first, then shoulders, then triceps',
    exercises: [
      {
        muscleGroup: 'Chest',
        slotLabel: 'Main chest press',
        setsReps: '4 × 6–10',
        rest: '2.5 min',
        pickExercise: (eq, jf) => {
          if (has(eq, 'barbell_rack') && !jf) return 'Barbell Bench Press';
          if (has(eq, 'dumbbells')) return 'Dumbbell Bench Press';
          if (has(eq, 'upper_machines')) return 'Machine Chest Press';
          if (has(eq, 'kettlebells')) return 'Kettlebell Floor Press';
          return 'Push-Up';
        },
        leaveTopUpNote: 'Shoulder blades squeezed together. Lower for 2 to 3 seconds and stop 1 or 2 reps before failure.'
      },
      {
        muscleGroup: 'Upper chest',
        slotLabel: 'Incline press',
        setsReps: '3 × 8–12',
        rest: '2 min',
        pickExercise: (eq) => {
          if (has(eq, 'dumbbells')) return 'Incline Dumbbell Press';
          if (has(eq, 'barbell_rack')) return 'Incline Smith Machine Press';
          return 'Feet-Elevated Push-Up';
        },
        leaveTopUpNote: 'Bench at about 30 degrees. Elbows slightly tucked, not flared out.'
      },
      {
        muscleGroup: 'Shoulders',
        slotLabel: 'Shoulder press',
        setsReps: '3 × 8–10',
        rest: '2 min',
        pickExercise: (eq) => {
          if (has(eq, 'dumbbells')) return 'Seated Dumbbell Shoulder Press';
          if (has(eq, 'kettlebells')) return 'Kettlebell Shoulder Press';
          if (has(eq, 'upper_machines')) return 'Machine Shoulder Press';
          if (has(eq, 'barbell_rack')) return 'Overhead Barbell Press';
          return 'Pike Push-Up';
        },
        leaveTopUpNote: 'Ribs down and glutes tight so your lower back does not arch.'
      },
      {
        muscleGroup: 'Side shoulders',
        slotLabel: 'Lateral raise',
        setsReps: '3 × 12–15',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (has(eq, 'cables')) return 'Cable Lateral Raise';
          if (has(eq, 'dumbbells')) return 'Dumbbell Lateral Raise';
          return 'Band Lateral Raise';
        },
        leaveTopUpNote: 'Light weight. Lead with your elbows and stop at shoulder height.'
      },
      {
        muscleGroup: 'Triceps',
        slotLabel: 'Triceps',
        setsReps: '3 × 10–12',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (has(eq, 'cables')) return 'Cable Triceps Pressdown';
          if (has(eq, 'dumbbells')) return 'Dumbbell Overhead Triceps Extension';
          if (has(eq, 'kettlebells')) return 'Kettlebell Overhead Triceps Extension';
          return 'Band Triceps Pressdown';
        },
        leaveTopUpNote: 'Keep your upper arms still. Only your forearms move.'
      },
      SWING
    ]
  },
  {
    id: 'pull',
    title: 'Pull: back, rear shoulders and biceps',
    focus: 'Back first, then rear shoulders, then biceps',
    exercises: [
      {
        muscleGroup: 'Back (width)',
        slotLabel: 'Vertical pull',
        setsReps: '4 × 6–10',
        rest: '2 min',
        pickExercise: (eq) => {
          if (has(eq, 'cables')) return 'Lat Pulldown';
          if (has(eq, 'pullup_dip')) return 'Pull-Up (Use a band if needed)';
          return 'Band Lat Pulldown';
        },
        leaveTopUpNote: 'Pull your elbows down to your ribs. Control the way up.'
      },
      {
        muscleGroup: 'Back (thickness)',
        slotLabel: 'Heavy row',
        setsReps: '4 × 8–10',
        rest: '2 min',
        pickExercise: (eq) => {
          if (has(eq, 'upper_machines')) return 'Chest-Supported Machine Row';
          if (has(eq, 'dumbbells')) return 'Chest-Supported Dumbbell Row';
          if (has(eq, 'cables')) return 'Seated Cable Row';
          if (has(eq, 'kettlebells')) return 'Kettlebell Bent-Over Row';
          return 'Band Row';
        },
        leaveTopUpNote: 'Squeeze your shoulder blades together at the top and hold for a second.'
      },
      {
        muscleGroup: 'Back (single arm)',
        slotLabel: 'One-arm row',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (has(eq, 'dumbbells')) return 'Single-Arm Dumbbell Row';
          if (has(eq, 'kettlebells')) return 'Single-Arm Kettlebell Row';
          if (has(eq, 'cables')) return 'Single-Arm Cable Row';
          return 'Single-Arm Band Row';
        },
        leaveTopUpNote: 'Pull towards your hip, not your chest. Keep your back flat.'
      },
      {
        muscleGroup: 'Rear shoulders',
        slotLabel: 'Rear shoulders',
        setsReps: '3 × 12–15',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (has(eq, 'cables')) return 'Cable Face Pull';
          if (has(eq, 'dumbbells')) return 'Dumbbell Rear Delt Fly';
          return 'Band Pull-Apart';
        },
        leaveTopUpNote: 'Light and slow. Good for shoulder health.'
      },
      {
        muscleGroup: 'Biceps',
        slotLabel: 'Biceps',
        setsReps: '3 × 10–12',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (has(eq, 'dumbbells')) return 'Incline Dumbbell Curl';
          if (has(eq, 'cables')) return 'Cable Curl';
          if (has(eq, 'kettlebells')) return 'Kettlebell Hammer Curl';
          return 'Band Curl';
        },
        leaveTopUpNote: 'No swinging. Lower for 2 seconds.'
      },
      SWING
    ]
  },
  {
    id: 'legs',
    title: 'Legs: quads, hamstrings, glutes, calves and core',
    focus: 'Squat first, then hinge, then single-leg work, calves and core',
    exercises: [
      {
        muscleGroup: 'Quads',
        slotLabel: 'Main squat',
        setsReps: '4 × 6–10',
        rest: '2.5 min',
        pickExercise: (eq, jf) => {
          if (has(eq, 'leg_machines')) return 'Hack Squat or 45° Leg Press';
          if (has(eq, 'barbell_rack') && !jf) return 'Barbell Back Squat';
          if (has(eq, 'kettlebells')) return 'Kettlebell Goblet Squat';
          if (has(eq, 'dumbbells')) return 'Heel-Elevated Dumbbell Goblet Squat';
          return 'Bodyweight Split Squat';
        },
        leaveTopUpNote: 'Keep your lower back flat and push through your whole foot.'
      },
      {
        muscleGroup: 'Hamstrings and glutes',
        slotLabel: 'Hip hinge',
        setsReps: '3 × 8–10',
        rest: '2 min',
        pickExercise: (eq) => {
          if (has(eq, 'barbell_rack')) return 'Barbell Romanian Deadlift';
          if (has(eq, 'dumbbells')) return 'Dumbbell Romanian Deadlift';
          if (has(eq, 'kettlebells')) return 'Kettlebell Romanian Deadlift';
          return 'Glute Bridge';
        },
        leaveTopUpNote: 'Push your hips back with soft knees. Stop when you feel a stretch in your hamstrings.'
      },
      {
        muscleGroup: 'Hamstrings',
        slotLabel: 'Leg curl',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq) => (has(eq, 'leg_machines') ? 'Seated or Lying Leg Curl Machine' : 'Sliding Floor Hamstring Curl'),
        leaveTopUpNote: 'Slow on the way back. Hips stay down.'
      },
      {
        muscleGroup: 'Single leg',
        slotLabel: 'Lunge',
        setsReps: '3 × 10/side',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (has(eq, 'kettlebells')) return 'Kettlebell Reverse Lunge';
          if (has(eq, 'dumbbells')) return 'Dumbbell Reverse Lunge';
          return 'Bodyweight Reverse Lunge';
        },
        leaveTopUpNote: 'Step back, front knee over your middle toes, then drive up through the front heel.'
      },
      {
        muscleGroup: 'Calves',
        slotLabel: 'Calves',
        setsReps: '3 × 12–15',
        rest: '60 sec',
        pickExercise: () => 'Standing Calf Raise',
        leaveTopUpNote: 'Pause for a second at the bottom and the top.'
      },
      {
        muscleGroup: 'Core',
        slotLabel: 'Core',
        setsReps: '3 × 10/side',
        rest: '45 sec',
        pickExercise: () => 'Floor Dead Bugs',
        leaveTopUpNote: 'Press your lower back into the floor the whole time.'
      }
    ]
  }
];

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
