/**
 * Menu templates A, B and C plus the leave-day menu.
 * Nutrition values are typical label values per 100 g / 100 ml, or per item where `each` is set.
 */
export type FoodId =
  | 'oats' | 'milk' | 'whey' | 'berries' | 'chicken' | 'rice' | 'veg' | 'oil' | 'ricecake' | 'pb'
  | 'banana' | 'mince' | 'potato' | 'greens' | 'yogurt' | 'granola' | 'egg' | 'whites' | 'bread'
  | 'yogpouch' | 'apple' | 'almonds' | 'sweetpotato' | 'turkey' | 'pasta' | 'passata' | 'tomatoes'
  | 'tuna' | 'mayo' | 'salmon' | 'asparagus';

export type Aisle = 'Protein' | 'Carbs' | 'Fruit and veg' | 'Dairy and extras';

export interface Food {
  /** Text after the amount, e.g. "rolled oats". */
  label: string;
  /** Singular label for countable foods. */
  one?: string;
  buy: string;
  aisle: Aisle;
  unit: 'g' | 'ml' | 'each';
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** Multiply the eaten amount by this to get the amount to buy (cooked to raw). */
  buyFactor?: number;
}

export const FOODS: Record<FoodId, Food> = {
  oats: { label: 'rolled oats', buy: 'Rolled oats', aisle: 'Carbs', unit: 'g', kcal: 375, p: 12, c: 60, f: 7 },
  milk: { label: 'semi-skimmed milk', buy: 'Semi-skimmed milk', aisle: 'Dairy and extras', unit: 'ml', kcal: 47, p: 3.5, c: 4.8, f: 1.7 },
  whey: { label: 'whey protein', buy: 'Whey protein', aisle: 'Dairy and extras', unit: 'g', kcal: 400, p: 80, c: 8, f: 6 },
  berries: { label: 'berries', buy: 'Berries (frozen is fine)', aisle: 'Fruit and veg', unit: 'g', kcal: 45, p: 1, c: 10, f: 0 },
  chicken: { label: 'cooked chicken breast', buy: 'Chicken breast (raw)', aisle: 'Protein', unit: 'g', kcal: 160, p: 31, c: 0, f: 3.6, buyFactor: 1.38 },
  rice: { label: 'cooked basmati rice', buy: 'Basmati rice (dry)', aisle: 'Carbs', unit: 'g', kcal: 130, p: 2.7, c: 28, f: 0.3, buyFactor: 0.36 },
  veg: { label: 'mixed veg', buy: 'Mixed vegetables', aisle: 'Fruit and veg', unit: 'g', kcal: 45, p: 2.5, c: 7, f: 0.5 },
  oil: { label: 'tsp olive oil', buy: 'Olive oil (tsp)', aisle: 'Dairy and extras', unit: 'each', kcal: 40, p: 0, c: 0, f: 4.5 },
  ricecake: { label: 'rice cakes', one: 'rice cake', buy: 'Plain rice cakes', aisle: 'Carbs', unit: 'each', kcal: 30, p: 0.6, c: 6.3, f: 0.2 },
  pb: { label: 'smooth peanut butter', buy: 'Peanut butter', aisle: 'Dairy and extras', unit: 'g', kcal: 600, p: 25, c: 12, f: 50 },
  banana: { label: 'bananas', one: 'banana', buy: 'Bananas', aisle: 'Fruit and veg', unit: 'each', kcal: 105, p: 1, c: 25, f: 0 },
  mince: { label: '5% beef mince (raw weight)', buy: '5% fat beef mince', aisle: 'Protein', unit: 'g', kcal: 125, p: 21, c: 0, f: 4.5 },
  potato: { label: 'baby potatoes', buy: 'Baby potatoes', aisle: 'Carbs', unit: 'g', kcal: 75, p: 2, c: 16, f: 0 },
  greens: { label: 'green beans or broccoli', buy: 'Green beans or broccoli', aisle: 'Fruit and veg', unit: 'g', kcal: 32, p: 2.8, c: 3.5, f: 0.4 },
  yogurt: { label: '0% Greek yogurt', buy: '0% fat Greek yogurt', aisle: 'Dairy and extras', unit: 'g', kcal: 57, p: 10, c: 4, f: 0 },
  granola: { label: 'granola', buy: 'Granola', aisle: 'Carbs', unit: 'g', kcal: 450, p: 9, c: 62, f: 16 },
  egg: { label: 'whole eggs', one: 'whole egg', buy: 'Eggs', aisle: 'Protein', unit: 'each', kcal: 75, p: 6.5, c: 0, f: 5 },
  whites: { label: 'liquid egg whites', buy: 'Liquid egg whites', aisle: 'Protein', unit: 'ml', kcal: 50, p: 10.5, c: 1, f: 0 },
  bread: { label: 'slices wholemeal bread', one: 'slice wholemeal bread', buy: 'Wholemeal bread (slices)', aisle: 'Carbs', unit: 'each', kcal: 95, p: 4, c: 16, f: 1 },
  yogpouch: { label: 'high-protein yogurt pouches', one: 'high-protein yogurt pouch', buy: 'High-protein yogurt pouches', aisle: 'Dairy and extras', unit: 'each', kcal: 130, p: 20, c: 10, f: 0.5 },
  apple: { label: 'apples', one: 'apple', buy: 'Apples', aisle: 'Fruit and veg', unit: 'each', kcal: 80, p: 0, c: 20, f: 0 },
  almonds: { label: 'almonds', buy: 'Almonds', aisle: 'Dairy and extras', unit: 'g', kcal: 600, p: 21, c: 7, f: 51 },
  sweetpotato: { label: 'sweet potato wedges', buy: 'Sweet potatoes', aisle: 'Carbs', unit: 'g', kcal: 86, p: 1.6, c: 20, f: 0 },
  turkey: { label: 'cooked turkey breast mince', buy: 'Turkey breast mince (raw)', aisle: 'Protein', unit: 'g', kcal: 150, p: 30, c: 0, f: 3, buyFactor: 1.38 },
  pasta: { label: 'wholewheat pasta (dry weight)', buy: 'Wholewheat pasta', aisle: 'Carbs', unit: 'g', kcal: 350, p: 13, c: 64, f: 2.5 },
  passata: { label: 'tomato passata and spinach', buy: 'Passata and spinach', aisle: 'Fruit and veg', unit: 'g', kcal: 32, p: 1.4, c: 5.5, f: 0.2 },
  tomatoes: { label: 'chopped tomatoes with chilli spices', buy: 'Chopped tomatoes (tinned)', aisle: 'Fruit and veg', unit: 'g', kcal: 22, p: 1.1, c: 3.6, f: 0.1 },
  tuna: { label: 'tins tuna in spring water', one: 'tin tuna in spring water', buy: 'Tuna in spring water (tins)', aisle: 'Protein', unit: 'each', kcal: 110, p: 25, c: 0, f: 1 },
  mayo: { label: 'tbsp light mayo', buy: 'Light mayo (tbsp)', aisle: 'Dairy and extras', unit: 'each', kcal: 45, p: 0, c: 1, f: 4.5 },
  salmon: { label: 'salmon fillet (raw weight)', buy: 'Salmon fillets', aisle: 'Protein', unit: 'g', kcal: 205, p: 20, c: 0, f: 14 },
  asparagus: { label: 'asparagus or peas', buy: 'Asparagus or peas', aisle: 'Fruit and veg', unit: 'g', kcal: 45, p: 4, c: 6, f: 0.5 }
};

/** p = resized to hit the protein target, c = resized to hit the calorie target, x = fixed amount. */
export type Scale = 'p' | 'c' | 'x';
export type MenuItem = [food: FoodId, amount: number, scale: Scale];

export type MealSlot = 'Breakfast' | 'Break' | 'Lunch' | 'Snack' | 'Dinner' | 'Evening';
export interface MenuMeal {
  slot: MealSlot;
  items: MenuItem[];
}
export type MenuId = 'A' | 'B' | 'C' | 'leave';

export const MENUS: Record<MenuId, { name: string; meals: MenuMeal[] }> = {
  A: {
    name: 'Chicken and basmati rice',
    meals: [
      { slot: 'Breakfast', items: [['oats', 100, 'c'], ['milk', 250, 'c'], ['whey', 30, 'p'], ['berries', 100, 'x']] },
      { slot: 'Break', items: [['yogpouch', 1, 'x'], ['apple', 1, 'x']] },
      { slot: 'Lunch', items: [['chicken', 200, 'p'], ['rice', 250, 'c'], ['veg', 150, 'x'], ['oil', 1, 'x']] },
      { slot: 'Snack', items: [['ricecake', 3, 'c'], ['pb', 20, 'c'], ['banana', 1, 'x']] },
      { slot: 'Dinner', items: [['mince', 200, 'p'], ['potato', 350, 'c'], ['greens', 100, 'x']] },
      { slot: 'Evening', items: [['yogurt', 250, 'p'], ['whey', 15, 'p'], ['granola', 40, 'c']] }
    ]
  },
  B: {
    name: 'Beef chilli and sweet potatoes',
    meals: [
      { slot: 'Breakfast', items: [['egg', 4, 'p'], ['whites', 150, 'p'], ['bread', 3, 'c'], ['banana', 1, 'x']] },
      { slot: 'Break', items: [['yogurt', 150, 'x'], ['berries', 80, 'x']] },
      { slot: 'Lunch', items: [['mince', 200, 'p'], ['tomatoes', 150, 'x'], ['rice', 250, 'c'], ['greens', 100, 'x']] },
      { slot: 'Snack', items: [['yogpouch', 1, 'x'], ['apple', 1, 'x'], ['almonds', 25, 'c']] },
      { slot: 'Dinner', items: [['chicken', 200, 'p'], ['sweetpotato', 350, 'c'], ['veg', 150, 'x'], ['oil', 1, 'x']] },
      { slot: 'Evening', items: [['yogurt', 250, 'p'], ['whey', 15, 'p'], ['berries', 100, 'x'], ['ricecake', 2, 'c']] }
    ]
  },
  C: {
    name: 'Turkey, salmon and wholewheat pasta',
    meals: [
      { slot: 'Breakfast', items: [['yogurt', 300, 'p'], ['whey', 30, 'p'], ['granola', 80, 'c'], ['apple', 1, 'x']] },
      { slot: 'Break', items: [['banana', 1, 'x'], ['almonds', 20, 'x']] },
      { slot: 'Lunch', items: [['turkey', 200, 'p'], ['pasta', 110, 'c'], ['passata', 150, 'x']] },
      { slot: 'Snack', items: [['bread', 2, 'c'], ['tuna', 1, 'x'], ['mayo', 1, 'x']] },
      { slot: 'Dinner', items: [['salmon', 220, 'p'], ['rice', 250, 'c'], ['asparagus', 150, 'x']] },
      { slot: 'Evening', items: [['whey', 45, 'p'], ['oats', 40, 'c']] }
    ]
  },
  leave: {
    name: 'Home-day menu',
    meals: [
      { slot: 'Breakfast', items: [['egg', 3, 'p'], ['whites', 150, 'p'], ['bread', 2, 'c']] },
      { slot: 'Lunch', items: [['chicken', 200, 'p'], ['rice', 150, 'c'], ['veg', 200, 'x'], ['oil', 2, 'c']] },
      { slot: 'Dinner', items: [['mince', 200, 'p'], ['potato', 250, 'c'], ['greens', 150, 'x'], ['oil', 1, 'c']] },
      { slot: 'Evening', items: [['yogurt', 250, 'p'], ['whey', 20, 'p'], ['berries', 100, 'x'], ['almonds', 20, 'c']] }
    ]
  }
};

export interface Supplement {
  id: 'creatine' | 'vitd' | 'omega3' | 'caffeine' | 'whey';
  name: string;
  dose: string;
  when: string;
}

/** Only supplements with good evidence. Whey is food, and is already counted in the menus. */
export const SUPPLEMENTS: Supplement[] = [
  { id: 'creatine', name: 'Creatine monohydrate', dose: '3–5 g a day', when: 'With breakfast, every day, including rest days' },
  { id: 'vitd', name: 'Vitamin D3', dose: '10 micrograms (400 IU) a day', when: 'With breakfast. The NHS advises it for everyone in the UK from October to March' },
  { id: 'omega3', name: 'Omega-3 fish oil (optional)', dose: 'About 1 g EPA and DHA', when: 'With breakfast, if you eat oily fish less than once a week' },
  { id: 'caffeine', name: 'Caffeine (optional)', dose: '3 mg per kg of body weight, no more than 200 mg', when: '30 to 60 minutes before training, and never within 8 hours of bed' },
  { id: 'whey', name: 'Whey protein', dose: 'As listed in your meals', when: 'Already counted in your food' }
];

/** How to make each meal. Amounts come from the day's scaled menu. */
export const RECIPES: Record<MenuId, Partial<Record<MealSlot, string[]>>> = {
  A: {
    Breakfast: ['Mix the oats and milk in a bowl.', 'Microwave for 2 to 3 minutes, stirring halfway.', 'Let it cool for a minute, stir in the whey, then top with the berries.'],
    Break: ['Eat the yogurt pouch and the apple. Nothing to cook.'],
    Lunch: ['Batch cook: bake the chicken at 200°C for 20 to 25 minutes, until no pink is left inside.', 'Cook the rice and steam or microwave the veg.', 'Portion into tubs with the oil drizzled over. Chill within 1 to 2 hours. Eat chilled rice within 24 hours, and freeze the rest.'],
    Snack: ['Spread the peanut butter on the rice cakes. Eat with the banana.'],
    Dinner: ['Brown the mince in a non-stick pan for 8 to 10 minutes and season.', 'Boil the baby potatoes for 15 to 20 minutes.', 'Steam the greens for 4 minutes and serve together.'],
    Evening: ['Stir the whey into the yogurt until smooth. Sprinkle the granola on top.']
  },
  B: {
    Breakfast: ['Whisk the eggs and egg whites.', 'Scramble in a non-stick pan over a low heat for 3 to 4 minutes.', 'Serve on the toast with the banana on the side.'],
    Break: ['Spoon the yogurt into a tub and top with the berries.'],
    Lunch: ['Brown the mince, add the chopped tomatoes and chilli spices.', 'Simmer for 15 minutes until thick.', 'Serve with the rice and greens. If you batch cook, eat chilled rice within 24 hours and freeze the rest.'],
    Snack: ['Eat the yogurt pouch, the apple and the almonds.'],
    Dinner: ['Cut the sweet potato into wedges and roast at 200°C for 30 minutes.', 'Bake the chicken alongside for 20 to 25 minutes.', 'Steam the veg and drizzle the oil over before serving.'],
    Evening: ['Mix the whey into the yogurt. Top with the berries and eat with the rice cakes.']
  },
  C: {
    Breakfast: ['Stir the whey into the yogurt.', 'Top with the granola and chopped apple.'],
    Break: ['Eat the banana and the almonds.'],
    Lunch: ['Cook the pasta for 10 to 12 minutes.', 'Brown the turkey mince, then add the passata and spinach and simmer for 5 minutes.', 'Stir through the pasta. If you batch cook, chill it, eat within 2 days and freeze the rest.'],
    Snack: ['Mix the tuna with the mayo and make a sandwich with the bread.'],
    Dinner: ['Bake the salmon at 200°C for 12 to 15 minutes.', 'Cook the rice and steam the asparagus or peas for 4 minutes.'],
    Evening: ['Mix the oats and whey with water or milk into a thick porridge. Microwave for 90 seconds.']
  },
  leave: {
    Breakfast: ['Whisk the eggs and egg whites and scramble over a low heat.', 'Serve on the toast.'],
    Lunch: ['Pan-fry the chicken in the oil for 6 to 7 minutes each side.', 'Serve with the rice and veg.'],
    Dinner: ['Brown the mince in the oil and season.', 'Boil the potatoes for 15 to 20 minutes and steam the greens. Serve together.'],
    Evening: ['Mix the whey into the yogurt. Top with the berries and almonds.']
  }
};

export const SUPPLEMENT_SAFETY =
  'Supplements are optional. Check with a pharmacist or doctor first if you take medication, are pregnant, or have a kidney, heart or other medical condition.';

export const HEALTH_NOTE =
  'General fitness information, not medical advice. Speak to a doctor before starting if you have an injury, a medical condition or have been inactive. Stop if an exercise causes pain.';
