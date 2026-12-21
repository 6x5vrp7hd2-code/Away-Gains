export type EquipmentItem =
  | 'barbell_rack'
  | 'dumbbells'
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
  pickExercise: (eq: EquipmentItem[], jointFriendly: boolean) => string;
  leaveTopUpNote: string;
}

export type SessionId = 'lower_a' | 'upper_a' | 'lower_b' | 'upper_b';

export interface WorkoutTemplate {
  id: SessionId;
  title: string;
  focus: string;
  exercises: BodyPartExercise[];
}

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'lower_a',
    title: 'Lower Body A — Quads, Glutes & Core',
    focus: 'Knee-friendly compound & isolation leg volume',
    exercises: [
      {
        muscleGroup: 'Quads (Primary)',
        slotLabel: '1. Main Quad Builder',
        setsReps: '4 × 8–10',
        rest: '2.5 min',
        pickExercise: (eq, jf) => {
          if (eq.includes('leg_machines')) return 'Hack Squat or 45° Leg Press (High Foot Placement)';
          if (eq.includes('barbell_rack') && !jf) return 'Barbell Back Squat';
          if (eq.includes('dumbbells')) return 'Heel-Elevated Dumbbell Goblet Squat';
          return 'Bulgarian Split Squat (Bodyweight or Bag/Dumbbell)';
        },
        leaveTopUpNote: 'Keep your lower back flat and push through your whole foot.'
      },
      {
        muscleGroup: 'Hamstrings',
        slotLabel: '2. Knee-Cushioning Curl',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (eq.includes('leg_machines')) return 'Seated or Lying Leg Curl Machine';
          if (eq.includes('dumbbells')) return 'Dumbbell Lying Leg Curl (DB Between Feet on Bench)';
          return 'Sliding Floor Hamstring Curl (Towel/Socks) or Band Curl';
        },
        leaveTopUpNote: 'Done before the quad work to warm up and cushion your knees.'
      },
      {
        muscleGroup: 'Quads (Isolation)',
        slotLabel: '3. Controlled Quad Finisher',
        setsReps: '3 × 12–15',
        rest: '90 sec',
        pickExercise: (eq, jf) => {
          if (eq.includes('leg_machines')) return 'Leg Extension Machine (3-Sec Lowering Phase)';
          if (eq.includes('dumbbells')) return 'Dumbbell Reverse Lunges (Short Step, Upright Torso)';
          return jf ? 'Spanish Squat (Band Behind Knees)' : 'Spanish Squat (Band Behind Knees) or Reverse Nordic';
        },
        leaveTopUpNote: 'Focus on slow 3-second lowering to spare knees.'
      },
      {
        muscleGroup: 'Calves & Deep Core',
        slotLabel: '4. Calves + Spine-Safe Core',
        setsReps: '4 × 12–15',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (eq.includes('leg_machines') || eq.includes('dumbbells'))
            return 'Single-Leg Dumbbell or Machine Calf Raise + Floor Dead Bugs';
          return 'Single-Leg Stair Calf Raise + Floor Dead Bugs';
        },
        leaveTopUpNote: 'Keep lower back pressed flat into floor during Dead Bugs.'
      }
    ]
  },
  {
    id: 'upper_a',
    title: 'Upper Body A — Chest, Back & Shoulders Strength',
    focus: 'Elbow- & lower-back-safe upper body pressing and rowing',
    exercises: [
      {
        muscleGroup: 'Chest',
        slotLabel: '1. Horizontal Press',
        setsReps: '4 × 8–10',
        rest: '2 min',
        pickExercise: (eq, jf) => {
          if (eq.includes('upper_machines') && jf) return 'Neutral-Grip Machine Chest Press';
          if (eq.includes('dumbbells')) return 'Flat Dumbbell Bench Press (45° Neutral Grip)';
          if (eq.includes('barbell_rack') && !jf) return 'Flat Barbell Bench Press';
          if (eq.includes('upper_machines')) return 'Neutral-Grip Machine Chest Press';
          return 'Elevated or Band-Resisted Push-Ups';
        },
        leaveTopUpNote: 'Neutral grip (palms angled in) protects elbow tendons.'
      },
      {
        muscleGroup: 'Upper/Mid Back',
        slotLabel: '2. Back-Supported Row',
        setsReps: '4 × 8–10',
        rest: '2 min',
        pickExercise: (eq, jf) => {
          if (eq.includes('upper_machines')) return 'Chest-Supported Row Machine';
          if (eq.includes('dumbbells')) return 'Chest-Supported Incline Dumbbell Row';
          if (eq.includes('cables')) return 'Seated Cable Row (Neutral V-Grip)';
          if (eq.includes('barbell_rack') && !jf) return 'Bent-Over Barbell Row';
          return 'Single-Arm Supported Row or Heavy Band Row';
        },
        leaveTopUpNote: 'Chest support removes fatigue from a tired lower back.'
      },
      {
        muscleGroup: 'Lats (Width)',
        slotLabel: '3. Vertical Pull',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (eq.includes('cables') || eq.includes('upper_machines')) return 'Neutral-Grip Lat Pulldown (V-Bar)';
          if (eq.includes('pullup_dip')) return 'Neutral-Grip Pull-Ups (or Band-Assisted Pull-Ups)';
          if (eq.includes('dumbbells')) return 'Dumbbell Pullover on Bench';
          return 'Overhead Resistance Band Lat Pulldown';
        },
        leaveTopUpNote: 'Pull with your elbows and keep your chest up.'
      },
      {
        muscleGroup: 'Shoulders & Arms',
        slotLabel: '4. Overhead Press + Elbow-Safe Arms',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq, jf) => {
          if (eq.includes('upper_machines') && eq.includes('cables')) return 'Machine Shoulder Press + Cable Rope Hammer Curls';
          if (eq.includes('upper_machines') && eq.includes('dumbbells')) return 'Machine Shoulder Press + DB Hammer Curls';
          if (eq.includes('upper_machines')) return 'Machine Shoulder Press + Band Hammer Curls';
          if (eq.includes('dumbbells')) return 'Seated Dumbbell Shoulder Press + DB Hammer Curls';
          if (eq.includes('barbell_rack') && !jf) return 'Standing Overhead Barbell Press + Barbell Curls';
          return 'Pike Push-Ups + Band Curls & Triceps Pressdowns';
        },
        leaveTopUpNote: 'Hammer/rope grips prevent inner/outer elbow flare-ups.'
      }
    ]
  },
  {
    id: 'lower_b',
    title: 'Lower Body B — Glutes, Hamstrings & Posterior Chain',
    focus: 'Strengthens weak lower back & posterior chain safely',
    exercises: [
      {
        muscleGroup: 'Glutes & Hamstrings',
        slotLabel: '1. Hip Hinge / Thrust',
        setsReps: '4 × 8–12',
        rest: '2 min',
        pickExercise: (eq) => {
          if (eq.includes('barbell_rack') || eq.includes('leg_machines')) return 'Barbell or Machine Hip Thrust';
          if (eq.includes('dumbbells')) return 'Dumbbell Romanian Deadlift (RDL) or DB Hip Thrust';
          return 'Single-Leg Elevated Glute Bridge (Foot on Bench/Bed)';
        },
        leaveTopUpNote: 'Builds heavy glute/hamstring size with minimal knee shear.'
      },
      {
        muscleGroup: 'Lower Back & Erectors',
        slotLabel: '2. Spine-Safe Back Builder',
        setsReps: '3 × 12–15',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (eq.includes('leg_machines') || eq.includes('barbell_rack')) return '45° Back Extension (Bodyweight, Then Hold a Plate)';
          if (eq.includes('dumbbells')) return 'Single-Leg Dumbbell RDL (Hand Supported)';
          return 'Floor Bird-Dogs + Glute-Focused Superman Holds';
        },
        leaveTopUpNote: 'Squeeze glutes to initiate every rep; never hyperextend.'
      },
      {
        muscleGroup: 'Anti-Rotation Core',
        slotLabel: '3. Deep Core Stability',
        setsReps: '3 × 12/side',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (eq.includes('cables')) return 'Cable Pallof Press (Anti-Rotation)';
          return 'Resistance Band Pallof Press or Side Plank with Reach';
        },
        leaveTopUpNote: 'Builds core bracing without aggravating lower back discs.'
      }
    ]
  },
  {
    id: 'upper_b',
    title: 'Upper Body B — Full Upper Hypertrophy & Weak-Point Pump',
    focus: 'Incline chest, upper back thickness, side/rear delts & arms',
    exercises: [
      {
        muscleGroup: 'Upper Chest',
        slotLabel: '1. Incline Press',
        setsReps: '3 × 10–12',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (eq.includes('dumbbells')) return 'Incline Dumbbell Press (30–45° Bench, Neutral Grip)';
          if (eq.includes('upper_machines') || eq.includes('barbell_rack')) return 'Incline Smith or Machine Chest Press';
          return 'Decline Push-Ups (Feet Elevated on Bench/Bed)';
        },
        leaveTopUpNote: 'Great priority movement for upper-chest fullness.'
      },
      {
        muscleGroup: 'Lats & Upper Back',
        slotLabel: '2. Unilateral Row',
        setsReps: '3 × 10–12/arm',
        rest: '90 sec',
        pickExercise: (eq) => {
          if (eq.includes('cables')) return 'Single-Arm Seated Cable Row';
          if (eq.includes('dumbbells')) return 'Single-Arm Dumbbell Row (Hand Supported on Bench)';
          return 'Single-Arm Resistance Band Row';
        },
        leaveTopUpNote: 'Brace free hand firmly on bench to protect lower back.'
      },
      {
        muscleGroup: 'Side & Rear Delts',
        slotLabel: '3. Shoulder Width & Posture',
        setsReps: '4 × 12–15',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (eq.includes('cables')) return 'Cable Lateral Raise + Cable Face Pull';
          if (eq.includes('dumbbells')) return 'Dumbbell Lateral Raise + Chest-Supported Rear Delt Fly';
          return 'Resistance Band Lateral Raise + Band Pull-Aparts';
        },
        leaveTopUpNote: 'High-rep lateral & rear delt work recovers fast even on shift.'
      },
      {
        muscleGroup: 'Biceps & Triceps',
        slotLabel: '4. Joint-Safe Arm Superset',
        setsReps: '3 × 12–15',
        rest: '60 sec',
        pickExercise: (eq) => {
          if (eq.includes('cables')) return 'Cable Rope Hammer Curl + Overhead Rope Triceps Extension';
          if (eq.includes('dumbbells')) return 'Incline Dumbbell Curl + DB Hammer Curl / Overhead Ext';
          return 'Band Bicep Curl + Close-Grip Push-Ups / Bench Dips';
        },
        leaveTopUpNote: 'Use smooth 2-second lowering; avoid heavy straight-bar curls.'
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
