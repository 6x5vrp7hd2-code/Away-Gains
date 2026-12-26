/**
 * Every dish in the plan, by slot. The engine picks a different set for each day and resizes it to the person.
 * Weights are raw or dry, as they come out of the packet, so cooking for two days means doubling them.
 * Nutrition values are typical label values per 100 g / 100 ml, or per item where the unit is `each`.
 */
export type FoodId =
  | 'chicken' | 'turkey' | 'mince' | 'beef' | 'pork' | 'salmon' | 'whitefish' | 'tuna' | 'egg' | 'whites'
  | 'oats' | 'granola' | 'bread' | 'wrap' | 'ricecake' | 'rice' | 'pasta' | 'couscous' | 'noodles'
  | 'potato' | 'sweetpotato' | 'berries' | 'banana' | 'apple' | 'greens' | 'pepper' | 'onion' | 'carrot' | 'courgette'
  | 'stirfry' | 'peas' | 'salad' | 'cherry' | 'spinach'
  | 'milk' | 'yogurt' | 'yogpouch'
  | 'whey' | 'pb' | 'almonds' | 'tomatoes' | 'beans' | 'chickpeas' | 'oil' | 'mayo' | 'soy' | 'honey' | 'puree' | 'lemon'
  | 'garlic' | 'curry' | 'chilli' | 'paprika' | 'herbs';

export type Aisle = 'Meat, fish and eggs' | 'Bread, rice and pasta' | 'Fruit and veg' | 'Dairy' | 'Store cupboard';
export const AISLES: Aisle[] = ['Meat, fish and eggs', 'Bread, rice and pasta', 'Dairy', 'Fruit and veg', 'Store cupboard'];

export interface Food {
  /** Text after the amount, e.g. "rolled oats". */
  label: string;
  /** Singular label for countable foods. */
  one?: string;
  /** Name on the shopping list. */
  buy: string;
  aisle: Aisle;
  unit: 'g' | 'ml' | 'each';
  kcal: number;
  p: number;
  c: number;
  f: number;
  /** Shopping list word for countable foods, e.g. "slices". */
  count?: string;
  /** Sold in tins of this many usable grams. */
  tin?: number;
  /** Flavouring: on the shopping list and in the recipe, left off the one-line meal summary. */
  season?: boolean;
}

const M: Aisle = 'Meat, fish and eggs';
const B: Aisle = 'Bread, rice and pasta';
const V: Aisle = 'Fruit and veg';
const D: Aisle = 'Dairy';
const S: Aisle = 'Store cupboard';

export const FOODS: Record<FoodId, Food> = {
  chicken: { label: 'chicken breast', buy: 'Chicken breast', aisle: M, unit: 'g', kcal: 106, p: 24, c: 0, f: 1.1 },
  turkey: { label: 'turkey breast mince', buy: 'Turkey breast mince', aisle: M, unit: 'g', kcal: 112, p: 24, c: 0, f: 1.8 },
  mince: { label: '5% beef mince', buy: '5% fat beef mince', aisle: M, unit: 'g', kcal: 125, p: 21, c: 0, f: 4.5 },
  beef: { label: 'lean beef strips', buy: 'Lean beef stir-fry strips', aisle: M, unit: 'g', kcal: 125, p: 22.5, c: 0, f: 3.8 },
  pork: { label: 'lean pork loin', buy: 'Pork loin steaks, fat trimmed', aisle: M, unit: 'g', kcal: 122, p: 22, c: 0, f: 3.8 },
  salmon: { label: 'salmon fillet', buy: 'Salmon fillets', aisle: M, unit: 'g', kcal: 205, p: 20, c: 0, f: 14 },
  whitefish: { label: 'cod or haddock', buy: 'Cod or haddock fillets', aisle: M, unit: 'g', kcal: 78, p: 18, c: 0, f: 0.7 },
  tuna: { label: 'drained tuna', buy: 'Tuna in spring water', aisle: S, unit: 'g', kcal: 110, p: 25, c: 0, f: 1, tin: 102 },
  egg: { label: 'eggs', one: 'egg', buy: 'Eggs', aisle: M, unit: 'each', kcal: 75, p: 6.5, c: 0, f: 5 },
  whites: { label: 'liquid egg whites', buy: 'Liquid egg whites', aisle: M, unit: 'ml', kcal: 50, p: 10.5, c: 1, f: 0 },

  oats: { label: 'rolled oats', buy: 'Rolled oats', aisle: B, unit: 'g', kcal: 375, p: 12, c: 60, f: 7 },
  granola: { label: 'granola', buy: 'Granola', aisle: B, unit: 'g', kcal: 450, p: 9, c: 62, f: 16 },
  bread: { label: 'slices wholemeal bread', one: 'slice wholemeal bread', buy: 'Wholemeal bread', aisle: B, unit: 'each', kcal: 95, p: 4, c: 16, f: 1, count: 'slices' },
  wrap: { label: 'wholemeal wraps', one: 'wholemeal wrap', buy: 'Wholemeal wraps', aisle: B, unit: 'each', kcal: 185, p: 5.5, c: 30, f: 4 },
  ricecake: { label: 'rice cakes', one: 'rice cake', buy: 'Plain rice cakes', aisle: B, unit: 'each', kcal: 30, p: 0.6, c: 6.3, f: 0.2 },
  rice: { label: 'dry basmati rice', buy: 'Basmati rice', aisle: B, unit: 'g', kcal: 352, p: 8.5, c: 77, f: 0.9 },
  pasta: { label: 'dry wholewheat pasta', buy: 'Wholewheat pasta', aisle: B, unit: 'g', kcal: 350, p: 13, c: 64, f: 2.5 },
  couscous: { label: 'dry couscous', buy: 'Couscous', aisle: B, unit: 'g', kcal: 355, p: 12, c: 70, f: 1.5 },
  noodles: { label: 'dry egg noodles', buy: 'Egg noodles', aisle: B, unit: 'g', kcal: 352, p: 12, c: 70, f: 2 },

  potato: { label: 'baby potatoes', buy: 'Baby potatoes', aisle: V, unit: 'g', kcal: 75, p: 2, c: 16, f: 0 },
  sweetpotato: { label: 'sweet potato', buy: 'Sweet potatoes', aisle: V, unit: 'g', kcal: 86, p: 1.6, c: 19, f: 0 },
  berries: { label: 'berries', buy: 'Berries (frozen is fine)', aisle: V, unit: 'g', kcal: 45, p: 1, c: 10, f: 0 },
  banana: { label: 'bananas', one: 'banana', buy: 'Bananas', aisle: V, unit: 'each', kcal: 105, p: 1, c: 25, f: 0 },
  apple: { label: 'apples', one: 'apple', buy: 'Apples', aisle: V, unit: 'each', kcal: 80, p: 0, c: 20, f: 0 },
  greens: { label: 'broccoli or green beans', buy: 'Broccoli or green beans', aisle: V, unit: 'g', kcal: 32, p: 2.8, c: 3.5, f: 0.4 },
  pepper: { label: 'peppers', one: 'pepper', buy: 'Peppers', aisle: V, unit: 'each', kcal: 45, p: 1.5, c: 8, f: 0.4 },
  onion: { label: 'onion', buy: 'Onions', aisle: V, unit: 'g', kcal: 38, p: 1, c: 8, f: 0.1 },
  carrot: { label: 'carrots', buy: 'Carrots', aisle: V, unit: 'g', kcal: 42, p: 0.5, c: 8, f: 0.4 },
  courgette: { label: 'courgette', buy: 'Courgettes', aisle: V, unit: 'g', kcal: 20, p: 1.8, c: 1.8, f: 0.4 },
  stirfry: { label: 'stir-fry veg', buy: 'Stir-fry vegetables', aisle: V, unit: 'g', kcal: 35, p: 2.3, c: 5, f: 0.4 },
  peas: { label: 'frozen peas', buy: 'Frozen peas', aisle: V, unit: 'g', kcal: 77, p: 5.5, c: 9.5, f: 1 },
  salad: { label: 'mixed salad', buy: 'Mixed salad leaves', aisle: V, unit: 'g', kcal: 18, p: 1.2, c: 2, f: 0.3 },
  cherry: { label: 'cherry tomatoes', buy: 'Cherry tomatoes', aisle: V, unit: 'g', kcal: 20, p: 0.9, c: 3.2, f: 0.3 },
  spinach: { label: 'spinach', buy: 'Spinach', aisle: V, unit: 'g', kcal: 24, p: 2.8, c: 1.6, f: 0.6 },

  milk: { label: 'semi-skimmed milk', buy: 'Semi-skimmed milk', aisle: D, unit: 'ml', kcal: 47, p: 3.5, c: 4.8, f: 1.7 },
  yogurt: { label: '0% Greek yogurt', buy: '0% fat Greek yogurt', aisle: D, unit: 'g', kcal: 57, p: 10, c: 4, f: 0 },
  yogpouch: { label: 'high-protein yogurts', one: 'high-protein yogurt', buy: 'High-protein yogurts (20 g)', aisle: D, unit: 'each', kcal: 130, p: 20, c: 10, f: 0.5 },

  whey: { label: 'whey protein', buy: 'Whey protein', aisle: S, unit: 'g', kcal: 400, p: 80, c: 8, f: 6 },
  pb: { label: 'peanut butter', buy: 'Peanut butter', aisle: S, unit: 'g', kcal: 600, p: 25, c: 12, f: 50 },
  almonds: { label: 'almonds', buy: 'Almonds', aisle: S, unit: 'g', kcal: 600, p: 21, c: 7, f: 51 },
  tomatoes: { label: 'chopped tomatoes', buy: 'Chopped tomatoes', aisle: S, unit: 'g', kcal: 22, p: 1.1, c: 3.6, f: 0.1, tin: 400 },
  beans: { label: 'drained kidney beans', buy: 'Kidney beans', aisle: S, unit: 'g', kcal: 105, p: 7.5, c: 14.5, f: 0.6, tin: 240 },
  chickpeas: { label: 'drained chickpeas', buy: 'Chickpeas', aisle: S, unit: 'g', kcal: 120, p: 7, c: 16, f: 2.4, tin: 240 },
  oil: { label: 'tsp olive oil', buy: 'Olive oil', aisle: S, unit: 'each', kcal: 40, p: 0, c: 0, f: 4.5, count: 'tsp' },
  mayo: { label: 'tbsp light mayo', buy: 'Light mayo', aisle: S, unit: 'each', kcal: 45, p: 0, c: 1, f: 4.5, count: 'tbsp' },
  soy: { label: 'tbsp soy sauce', buy: 'Soy sauce', aisle: S, unit: 'each', kcal: 9, p: 1.2, c: 1, f: 0, count: 'tbsp', season: true },
  honey: { label: 'tsp honey', buy: 'Honey', aisle: S, unit: 'each', kcal: 22, p: 0, c: 5.5, f: 0, count: 'tsp', season: true },
  puree: { label: 'tbsp tomato purée', buy: 'Tomato purée', aisle: S, unit: 'each', kcal: 14, p: 0.7, c: 2.5, f: 0, count: 'tbsp', season: true },
  lemon: { label: 'tbsp lemon juice', buy: 'Lemon juice', aisle: S, unit: 'each', kcal: 3, p: 0, c: 0.5, f: 0, count: 'tbsp', season: true },
  garlic: { label: 'garlic cloves', one: 'garlic clove', buy: 'Garlic', aisle: V, unit: 'each', kcal: 4, p: 0.2, c: 0.8, f: 0, count: 'cloves', season: true },
  curry: { label: 'tsp curry powder', buy: 'Curry powder', aisle: S, unit: 'each', kcal: 7, p: 0.3, c: 0.8, f: 0.3, count: 'tsp', season: true },
  chilli: { label: 'tsp mild chilli powder', buy: 'Mild chilli powder', aisle: S, unit: 'each', kcal: 7, p: 0.3, c: 0.8, f: 0.3, count: 'tsp', season: true },
  paprika: { label: 'tsp smoked paprika', buy: 'Smoked paprika', aisle: S, unit: 'each', kcal: 7, p: 0.3, c: 0.8, f: 0.3, count: 'tsp', season: true },
  herbs: { label: 'tsp dried mixed herbs', buy: 'Dried mixed herbs', aisle: S, unit: 'each', kcal: 3, p: 0.1, c: 0.4, f: 0.1, count: 'tsp', season: true }
};

/** p = resized to hit the protein target, c = to hit the calories, f = to hit the fat, x = fixed amount. */
export type Scale = 'p' | 'c' | 'f' | 'x';
export type MenuItem = [food: FoodId, amount: number, scale: Scale];
export type MealSlot = 'Breakfast' | 'Break' | 'Lunch' | 'Snack' | 'Dinner' | 'Evening';

export interface Dish {
  id: string;
  name: string;
  items: MenuItem[];
  steps: string[];
  /** Main meals: the protein, so lunch and dinner on the same day differ. */
  main?: 'chicken' | 'turkey' | 'beef' | 'pork' | 'fish';
  /** Lunches. rice = 24 hours in the fridge, two = 2 days. */
  keep?: 'rice' | 'two';
}

export const DISHES: Record<MealSlot, Dish[]> = {
  Breakfast: [
    {
      id: 'porridge', name: 'Protein porridge with berries', items: [['oats', 70, 'c'], ['milk', 250, 'c'], ['whey', 25, 'p'], ['berries', 100, 'x'], ['almonds', 10, 'f']],
      steps: ['Put the oats and milk in a deep bowl.', 'Microwave for 2 to 3 minutes, stirring halfway.', 'Leave it for a minute, then stir in the whey until smooth.', 'Top with the berries and almonds.']
    },
    {
      id: 'eggs', name: 'Scrambled eggs on toast', items: [['egg', 3, 'p'], ['whites', 120, 'p'], ['bread', 2, 'c'], ['banana', 1, 'x']],
      steps: ['Whisk the eggs and egg whites with a pinch of salt and pepper.', 'Toast the bread.', 'Stir the eggs in a non-stick pan over a low heat for 3 to 4 minutes, until just set.', 'Serve on the toast, with the banana after.']
    },
    {
      id: 'yogbowl', name: 'Yogurt, granola and apple bowl', items: [['yogurt', 250, 'p'], ['whey', 15, 'p'], ['granola', 60, 'c'], ['apple', 1, 'x']],
      steps: ['Stir the whey into the yogurt until smooth.', 'Chop the apple.', 'Top the yogurt with the granola and apple.']
    },
    {
      id: 'overnight', name: 'Peanut butter and banana overnight oats', items: [['oats', 60, 'c'], ['milk', 200, 'c'], ['whey', 25, 'p'], ['pb', 15, 'f'], ['banana', 1, 'x']],
      steps: ['The night before, mix the oats, milk, whey and peanut butter in a tub.', 'Put the lid on and chill overnight.', 'Slice the banana on top and eat cold.']
    }
  ],
  Break: [
    { id: 'pouch', name: 'Protein yogurt and an apple', items: [['yogpouch', 1, 'x'], ['apple', 1, 'x']], steps: ['Nothing to make. Keep the yogurt cold until you eat it.'] },
    { id: 'nuts', name: 'Banana and almonds', items: [['banana', 1, 'x'], ['almonds', 20, 'f']], steps: ['Nothing to make. Weigh the almonds into a small bag or pot.'] },
    { id: 'yogberry', name: 'Greek yogurt and berries', items: [['yogurt', 150, 'x'], ['berries', 80, 'x']], steps: ['Spoon the yogurt into a tub.', 'Add the berries. Frozen ones will thaw by your break. Keep it cold.'] },
    {
      id: 'boiled', name: 'Boiled eggs and an apple', items: [['egg', 2, 'x'], ['apple', 1, 'x']],
      steps: ['Boil the eggs for 8 to 9 minutes.', 'Cool them quickly under cold water.', 'Keep them in the fridge in their shells and eat within 2 days.']
    }
  ],
  Lunch: [
    {
      id: 'burrito', name: 'Chicken burrito bowl', main: 'chicken', keep: 'rice',
      items: [['chicken', 160, 'p'], ['rice', 70, 'c'], ['beans', 60, 'x'], ['tomatoes', 100, 'x'], ['pepper', 1, 'x'], ['oil', 1, 'x'], ['paprika', 1, 'x'], ['chilli', 1, 'x']],
      steps: ['Cook the rice to the packet instructions.', 'Dice the chicken and pepper. Fry in the oil with the paprika and chilli powder for 8 to 10 minutes, until there is no pink in the chicken.', 'Add the tomatoes and beans and simmer for 5 minutes.', 'Serve over the rice.']
    },
    {
      id: 'turkeybol', name: 'Turkey bolognese pasta', main: 'turkey', keep: 'two',
      items: [['turkey', 160, 'p'], ['pasta', 80, 'c'], ['tomatoes', 200, 'x'], ['onion', 60, 'x'], ['oil', 1, 'x'], ['garlic', 1, 'x'], ['puree', 1, 'x'], ['herbs', 1, 'x']],
      steps: ['Chop the onion and garlic and fry in the oil for 5 minutes.', 'Add the turkey mince and brown it for 6 to 8 minutes, until there is no pink.', 'Stir in the tomatoes, purée and herbs. Simmer for 15 minutes.', 'Cook the pasta to the packet instructions, drain and mix together.']
    },
    {
      id: 'tunapotato', name: 'Tuna, egg and potato salad', main: 'fish', keep: 'two',
      items: [['tuna', 110, 'p'], ['potato', 280, 'c'], ['egg', 1, 'x'], ['greens', 80, 'x'], ['cherry', 80, 'x'], ['mayo', 1, 'x'], ['lemon', 1, 'x']],
      steps: ['Halve the potatoes and boil for 15 minutes. Add the egg for the last 9 minutes and the greens for the last 3.', 'Drain and cool under cold water. Peel and quarter the egg.', 'Mix the mayo and lemon juice, then stir through the potatoes, greens, tomatoes and tuna.', 'Top with the egg. Eat cold.']
    },
    {
      id: 'chilli', name: 'Beef chilli and rice', main: 'beef', keep: 'rice',
      items: [['mince', 150, 'p'], ['rice', 65, 'c'], ['tomatoes', 200, 'x'], ['beans', 60, 'x'], ['onion', 60, 'x'], ['garlic', 1, 'x'], ['chilli', 1, 'x'], ['puree', 1, 'x']],
      steps: ['Chop the onion and garlic. Fry with the mince for 8 to 10 minutes, until browned all over.', 'Stir in the chilli powder, tomatoes, purée and beans.', 'Simmer for 20 minutes until thick.', 'Cook the rice to the packet instructions and serve.']
    },
    {
      id: 'couscous', name: 'Chicken and roast veg couscous', main: 'chicken', keep: 'two',
      items: [['chicken', 160, 'p'], ['couscous', 70, 'c'], ['pepper', 1, 'x'], ['courgette', 100, 'x'], ['oil', 1, 'x'], ['paprika', 1, 'x'], ['lemon', 1, 'x']],
      steps: ['Heat the oven to 200°C. Chop the pepper and courgette.', 'Put the veg and chicken on a tray with the oil and paprika. Roast for 20 to 25 minutes, until there is no pink in the chicken.', 'Cover the couscous with the same volume of boiling water, put a lid on and leave for 5 minutes.', 'Fluff with a fork, slice the chicken and mix everything with the lemon juice.']
    },
    {
      id: 'keema', name: 'Turkey keema, peas and rice', main: 'turkey', keep: 'rice',
      items: [['turkey', 160, 'p'], ['rice', 70, 'c'], ['tomatoes', 100, 'x'], ['peas', 80, 'x'], ['onion', 60, 'x'], ['oil', 1, 'x'], ['garlic', 1, 'x'], ['curry', 2, 'x']],
      steps: ['Chop the onion and garlic and fry in the oil for 5 minutes.', 'Add the turkey mince and curry powder. Cook for 6 to 8 minutes, until there is no pink.', 'Add the tomatoes and simmer for 10 minutes. Add the peas for the last 3.', 'Cook the rice to the packet instructions and serve.']
    },
    {
      id: 'noodlebox', name: 'Chicken noodle box', main: 'chicken', keep: 'two',
      items: [['chicken', 160, 'p'], ['noodles', 70, 'c'], ['stirfry', 160, 'x'], ['oil', 1, 'x'], ['garlic', 1, 'x'], ['soy', 1, 'x'], ['honey', 1, 'x']],
      steps: ['Cook the noodles to the packet instructions, drain and rinse in cold water.', 'Slice the chicken thinly. Fry in the oil over a high heat for 6 to 8 minutes, until there is no pink.', 'Add the garlic and veg and fry for 3 minutes.', 'Add the noodles, soy sauce and honey and toss for a minute.']
    },
    {
      id: 'cottage', name: 'Cottage pie', main: 'beef', keep: 'two',
      items: [['mince', 150, 'p'], ['potato', 300, 'c'], ['carrot', 80, 'x'], ['peas', 60, 'x'], ['onion', 60, 'x'], ['milk', 30, 'x'], ['puree', 1, 'x'], ['herbs', 1, 'x']],
      steps: ['Boil the potatoes for 15 to 20 minutes, then mash with the milk.', 'Chop the onion and carrots. Fry with the mince for 10 minutes, until browned.', 'Add the purée, herbs, peas and a splash of water. Simmer for 10 minutes.', 'Put the mince in an ovenproof dish, top with the mash and bake at 200°C for 20 minutes.']
    }
  ],
  Snack: [
    { id: 'cakes', name: 'Peanut butter rice cakes and banana', items: [['ricecake', 3, 'c'], ['pb', 20, 'f'], ['banana', 1, 'x']], steps: ['Spread the peanut butter on the rice cakes.', 'Eat with the banana.'] },
    { id: 'shake', name: 'Whey shake and an apple', items: [['whey', 25, 'p'], ['milk', 250, 'c'], ['apple', 1, 'x']], steps: ['Shake the whey with the milk until smooth.', 'Eat with the apple. Keep the milk cold until you need it.'] },
    { id: 'tunasand', name: 'Tuna sandwich', items: [['bread', 2, 'c'], ['tuna', 70, 'p'], ['mayo', 1, 'x'], ['salad', 30, 'x']], steps: ['Mix the tuna and mayo.', 'Fill the bread with the tuna and salad. Keep it cold until you eat it.'] },
    { id: 'pouchnuts', name: 'Protein yogurt, banana and almonds', items: [['yogpouch', 1, 'x'], ['banana', 1, 'x'], ['almonds', 15, 'f']], steps: ['Nothing to make. Keep the yogurt cold until you eat it.'] }
  ],
  Dinner: [
    {
      id: 'salmonpot', name: 'Baked salmon, potatoes and greens', main: 'fish',
      items: [['salmon', 150, 'p'], ['potato', 300, 'c'], ['greens', 150, 'x'], ['lemon', 1, 'x'], ['herbs', 1, 'x']],
      steps: ['Heat the oven to 200°C. Boil the potatoes for 15 to 20 minutes.', 'Put the salmon on a lined tray with the lemon juice and herbs. Bake for 12 to 15 minutes, until it flakes.', 'Steam the greens for 4 minutes and serve.']
    },
    {
      id: 'beefnoodle', name: 'Beef and vegetable noodles', main: 'beef',
      items: [['beef', 160, 'p'], ['noodles', 70, 'c'], ['stirfry', 180, 'x'], ['oil', 1, 'f'], ['garlic', 1, 'x'], ['soy', 1, 'x'], ['honey', 1, 'x']],
      steps: ['Cook the noodles to the packet instructions and drain.', 'Heat the oil in a large pan until very hot. Fry the beef for 3 minutes, until browned.', 'Add the garlic and veg and fry for 3 minutes.', 'Add the noodles, soy sauce and honey and toss together.']
    },
    {
      id: 'curry', name: 'Chicken curry and rice', main: 'chicken',
      items: [['chicken', 160, 'p'], ['rice', 70, 'c'], ['tomatoes', 200, 'x'], ['spinach', 60, 'x'], ['onion', 60, 'x'], ['yogurt', 40, 'x'], ['oil', 1, 'f'], ['garlic', 1, 'x'], ['curry', 2, 'x']],
      steps: ['Chop the onion and garlic and fry in the oil for 5 minutes.', 'Dice the chicken, add it with the curry powder and fry for 5 minutes.', 'Add the tomatoes and simmer for 12 minutes, until there is no pink in the chicken. Meanwhile, cook the rice.', 'Stir in the spinach for a minute. Take it off the heat, stir in the yogurt and serve.']
    },
    {
      id: 'porkwedge', name: 'Pork steak, sweet potato wedges and greens', main: 'pork',
      items: [['pork', 160, 'p'], ['sweetpotato', 280, 'c'], ['greens', 150, 'x'], ['oil', 1, 'f'], ['paprika', 1, 'x']],
      steps: ['Heat the oven to 200°C. Cut the sweet potato into wedges, toss in the oil and paprika and roast for 30 minutes.', 'Fry or grill the pork for 5 to 6 minutes each side, until the juices run clear.', 'Steam the greens for 4 minutes and serve.']
    },
    {
      id: 'burgers', name: 'Turkey burgers, potato wedges and salad', main: 'turkey',
      items: [['turkey', 160, 'p'], ['potato', 320, 'c'], ['salad', 60, 'x'], ['cherry', 80, 'x'], ['oil', 1, 'f'], ['paprika', 1, 'x'], ['garlic', 1, 'x']],
      steps: ['Heat the oven to 200°C. Halve the potatoes, toss in the oil and roast for 35 minutes.', 'Mix the turkey mince with the crushed garlic, paprika, salt and pepper. Shape into two burgers.', 'Fry or grill for 6 to 7 minutes each side, until there is no pink inside.', 'Serve with the salad and tomatoes.']
    },
    {
      id: 'fajitas', name: 'Beef fajita wraps', main: 'beef',
      items: [['beef', 160, 'p'], ['wrap', 2, 'c'], ['beans', 60, 'c'], ['pepper', 1, 'x'], ['onion', 80, 'x'], ['salad', 30, 'x'], ['yogurt', 50, 'x'], ['oil', 1, 'f'], ['paprika', 1, 'x'], ['chilli', 1, 'x']],
      steps: ['Slice the pepper and onion. Fry in the oil over a high heat for 5 minutes.', 'Add the beef, paprika and chilli powder. Fry for 3 to 4 minutes, until browned. Stir in the beans to heat through.', 'Warm the wraps for 20 seconds in the microwave.', 'Fill with the beef, veg and salad and top with the yogurt.']
    },
    {
      id: 'codbake', name: 'Cod, tomato and potato traybake', main: 'fish',
      items: [['whitefish', 190, 'p'], ['potato', 320, 'c'], ['cherry', 150, 'x'], ['courgette', 100, 'x'], ['oil', 2, 'f'], ['herbs', 1, 'x'], ['lemon', 1, 'x']],
      steps: ['Heat the oven to 200°C. Halve the potatoes, toss in the oil and herbs and roast for 25 minutes.', 'Add the sliced courgette, tomatoes and fish. Pour over the lemon juice.', 'Bake for 12 to 15 minutes, until the fish flakes.']
    },
    {
      id: 'spagbol', name: 'Beef bolognese', main: 'beef',
      items: [['mince', 160, 'p'], ['pasta', 80, 'c'], ['tomatoes', 200, 'x'], ['onion', 60, 'x'], ['carrot', 60, 'x'], ['garlic', 1, 'x'], ['puree', 1, 'x'], ['herbs', 1, 'x']],
      steps: ['Finely chop the onion, carrot and garlic. Fry with the mince for 10 minutes, until browned.', 'Add the tomatoes, purée and herbs and simmer for 20 minutes.', 'Cook the pasta to the packet instructions, drain and serve with the sauce.']
    },
    {
      id: 'salmonrice', name: 'Sticky soy salmon rice bowl', main: 'fish',
      items: [['salmon', 150, 'p'], ['rice', 70, 'c'], ['stirfry', 160, 'x'], ['soy', 1, 'x'], ['honey', 1, 'x'], ['garlic', 1, 'x']],
      steps: ['Heat the oven to 200°C. Cook the rice.', 'Mix the soy sauce, honey and crushed garlic and brush over the salmon. Bake for 12 to 15 minutes, until it flakes.', 'Steam or stir-fry the veg for 4 minutes.', 'Serve the salmon and veg over the rice, with any juices from the tray.']
    },
    {
      id: 'chickenmash', name: 'Chicken, sweet potato mash and greens', main: 'chicken',
      items: [['chicken', 170, 'p'], ['sweetpotato', 300, 'c'], ['greens', 150, 'x'], ['oil', 1, 'f'], ['herbs', 1, 'x'], ['garlic', 1, 'x']],
      steps: ['Peel and dice the sweet potato and boil for 12 to 15 minutes. Mash with salt and pepper.', 'Rub the chicken with the oil, herbs and crushed garlic. Fry for 6 to 8 minutes each side, until there is no pink inside.', 'Steam the greens for 4 minutes and serve.']
    },
    {
      id: 'porkrice', name: 'Pork stir-fry and rice', main: 'pork',
      items: [['pork', 160, 'p'], ['rice', 70, 'c'], ['stirfry', 180, 'x'], ['oil', 1, 'f'], ['garlic', 1, 'x'], ['soy', 1, 'x']],
      steps: ['Cook the rice to the packet instructions.', 'Slice the pork thinly. Fry in the oil over a high heat for 5 to 6 minutes, until cooked through.', 'Add the garlic and veg and fry for 3 minutes.', 'Stir in the soy sauce and serve over the rice.']
    },
    {
      id: 'meatballs', name: 'Turkey meatballs and pasta', main: 'turkey',
      items: [['turkey', 160, 'p'], ['pasta', 80, 'c'], ['tomatoes', 200, 'x'], ['spinach', 60, 'x'], ['oil', 1, 'f'], ['garlic', 1, 'x'], ['herbs', 1, 'x']],
      steps: ['Mix the turkey mince with half the herbs, salt and pepper. Roll into 8 balls.', 'Fry in the oil for 8 minutes, turning, until browned.', 'Add the garlic, tomatoes and the rest of the herbs. Simmer for 12 minutes, until there is no pink inside.', 'Cook the pasta. Stir the spinach into the sauce for a minute and serve.']
    },
    {
      id: 'fishcurry', name: 'Cod curry, peas and rice', main: 'fish',
      items: [['whitefish', 190, 'p'], ['rice', 75, 'c'], ['tomatoes', 200, 'x'], ['peas', 80, 'x'], ['onion', 60, 'x'], ['oil', 2, 'f'], ['garlic', 1, 'x'], ['curry', 2, 'x']],
      steps: ['Cook the rice to the packet instructions.', 'Chop the onion and garlic and fry in the oil for 5 minutes. Stir in the curry powder.', 'Add the tomatoes and simmer for 8 minutes.', 'Add the fish in chunks and the peas. Cover and simmer for 5 to 6 minutes, until the fish flakes.']
    },
    {
      id: 'chickentray', name: 'Chicken, chickpea and potato traybake', main: 'chicken',
      items: [['chicken', 160, 'p'], ['potato', 260, 'c'], ['chickpeas', 60, 'x'], ['pepper', 1, 'x'], ['onion', 60, 'x'], ['oil', 1, 'f'], ['paprika', 1, 'x'], ['lemon', 1, 'x']],
      steps: ['Heat the oven to 200°C. Halve the potatoes, toss in the oil and roast for 15 minutes.', 'Add the chicken, sliced pepper, onion, chickpeas and paprika.', 'Roast for 20 to 25 minutes, until there is no pink in the chicken.', 'Squeeze over the lemon juice and serve.']
    }
  ],
  Evening: [
    { id: 'evegranola', name: 'Yogurt and granola', items: [['yogurt', 200, 'p'], ['whey', 10, 'p'], ['granola', 30, 'c']], steps: ['Stir the whey into the yogurt until smooth.', 'Sprinkle the granola on top.'] },
    { id: 'evecakes', name: 'Yogurt, berries and rice cakes', items: [['yogurt', 200, 'p'], ['whey', 10, 'p'], ['berries', 80, 'x'], ['ricecake', 2, 'c'], ['almonds', 10, 'f']], steps: ['Stir the whey into the yogurt and top with the berries and almonds.', 'Eat with the rice cakes.'] },
    { id: 'eveoats', name: 'Warm protein oats', items: [['oats', 35, 'c'], ['milk', 150, 'c'], ['whey', 25, 'p']], steps: ['Microwave the oats and milk for 90 seconds.', 'Leave for a minute, then stir in the whey until smooth.'] }
  ]
};

/** What to leave out of the plan. */
export type MenuChoice = 'mixed' | 'no_fish' | 'no_red';
const AVOID: Record<MenuChoice, FoodId[]> = { mixed: [], no_fish: ['salmon', 'whitefish', 'tuna'], no_red: ['mince', 'beef', 'pork'] };
export const dishesFor = (slot: MealSlot, choice: MenuChoice): Dish[] => DISHES[slot].filter((d) => !d.items.some(([f]) => AVOID[choice].includes(f)));

export const KEEP_TEXT: Record<'rice' | 'two', string> = {
  rice: 'Making two? Cool within 1 to 2 hours. Eat one within 24 hours and freeze the other the same day, because cooked rice only keeps for 24 hours in the fridge. Defrost overnight in the fridge and reheat until steaming hot.',
  two: 'Making two? Cool within 1 to 2 hours, then keep in the fridge and eat within 2 days. If you reheat it, do it once, until steaming hot.'
};
export const ALLERGENS = 'The meals contain milk, eggs, fish, gluten, soya, peanuts and tree nuts. Check every label if you have an allergy.';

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

export const SUPPLEMENT_SAFETY =
  'Supplements are optional. Check with a pharmacist or doctor first if you take medication, are pregnant, or have a kidney, heart or other medical condition.';

export const HEALTH_NOTE =
  'General fitness information, not medical advice. Speak to a doctor before starting if you have an injury, a medical condition or have been inactive. Stop if an exercise causes pain.';
