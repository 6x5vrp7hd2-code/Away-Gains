/**
 * What to eat on a travel day when there is no kitchen: food packed from home, a shop, or a café or takeaway.
 * Shop and café figures are typical for that kind of food, not one brand, so the app always says to check the label.
 */
import { FOODS } from './menus';
import type { FoodId, MealSlot, MenuChoice } from './menus';

export interface Fuel { kcal: number; protein: number; carbs: number; fat: number }
export interface RoadPick extends Fuel { text: string }
export interface RoadPicks { pack: RoadPick & { items: [FoodId, number][] }; shop: RoadPick; cafe: RoadPick }
interface Bought extends RoadPick { fish?: boolean; red?: boolean; at: ('morning' | 'main' | 'snack')[] }

const b = (text: string, kcal: number, protein: number, carbs: number, fat: number, at: Bought['at'], more: { fish?: boolean; red?: boolean } = {}): Bought => ({ text, kcal, protein, carbs, fat, at, ...more });

const SHOP: Bought[] = [
  b('High-protein yogurt pot, banana', 235, 21, 33, 1, ['morning', 'snack']),
  b('Porridge pot, high-protein yogurt pot', 345, 28, 45, 5, ['morning']),
  b('Porridge pot, high-protein yogurt pot, banana', 450, 29, 70, 5, ['morning']),
  b('2 boiled eggs, porridge pot, apple', 445, 21, 58, 14, ['morning']),
  b('Porridge pot, 2 boiled eggs, high-protein yogurt pot, banana', 600, 42, 71, 15, ['morning']),
  b('Chicken salad sandwich, apple', 420, 23, 58, 10, ['main']),
  b('Chicken salad sandwich, high-protein yogurt pot', 470, 43, 46, 10, ['main']),
  b('Chicken salad sandwich, high-protein yogurt pot, banana', 575, 44, 71, 10, ['main']),
  b('Chicken salad sandwich, pack of cooked chicken pieces, high-protein yogurt pot, banana', 690, 68, 72, 13, ['main']),
  b('Pack of cooked chicken pieces, 2 wholemeal rolls, apple', 545, 40, 74, 8, ['main']),
  b('Sushi box, high-protein yogurt pot', 520, 34, 78, 8, ['main'], { fish: true }),
  b('Protein bar', 210, 20, 18, 8, ['snack']),
  b('High-protein yogurt pot', 130, 20, 8, 1, ['snack']),
  b('Small bag of nuts and raisins (50 g), banana', 345, 8, 45, 15, ['snack']),
  b('Beef jerky, apple', 180, 15, 24, 2, ['snack'], { red: true }),
  b('Protein bar, high-protein yogurt pot', 340, 40, 26, 9, ['snack', 'morning']),
  b('Protein bar, high-protein yogurt pot, banana', 445, 41, 51, 9, ['snack', 'morning']),
  b('Protein bar, banana', 315, 21, 43, 8, ['snack', 'morning']),
  b('Banana', 105, 1, 25, 0, ['snack'])
];
const CAFE: Bought[] = [
  b('Porridge made with milk, skinny latte', 380, 20, 58, 7, ['morning', 'snack']),
  b('2 poached eggs on wholemeal toast', 340, 21, 33, 13, ['morning', 'snack']),
  b('2 poached eggs on wholemeal toast, skinny latte', 440, 30, 46, 14, ['morning', 'main']),
  b('Egg roll and a skinny latte', 420, 24, 47, 14, ['morning', 'snack']),
  b('2 poached eggs on wholemeal toast, skinny latte, banana', 545, 31, 71, 14, ['morning']),
  b('2 poached eggs on wholemeal toast, porridge, skinny latte', 720, 41, 91, 20, ['morning']),
  b('Grilled chicken burger, no mayo, side salad', 420, 33, 44, 12, ['main']),
  b('Grilled chicken wrap, side salad, skinny latte', 520, 41, 56, 14, ['main']),
  b('Jacket potato with tuna, no butter, side salad', 490, 33, 72, 7, ['main'], { fish: true }),
  b('Jacket potato with beans, no butter, chicken breast', 590, 47, 85, 7, ['main']),
  b('Chicken burrito bowl, no cheese or soured cream', 610, 45, 72, 14, ['main']),
  b('Chicken burrito bowl with double chicken, no cheese or soured cream', 760, 73, 73, 18, ['main']),
  b('Grilled quarter chicken without skin, rice and peas', 520, 46, 55, 11, ['main']),
  b('Skinny latte', 100, 9, 13, 1, ['snack']),
  b('Skinny latte, banana', 205, 10, 38, 1, ['snack']),
  b('Skinny latte, 2 poached eggs', 250, 22, 14, 11, ['snack'])
];

type Part = [FoodId, number[]];
const seq = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
/** Food that travels: made or packed before you leave. */
const PACK: { at: Bought['at']; fish?: boolean; parts: Part[]; say: (n: number[]) => string }[] = [
  { at: ['morning'], parts: [['oats', seq(30, 100, 10)], ['whey', seq(10, 50, 5)], ['milk', [200, 250, 300]], ['banana', [0, 1]]], say: ([o, w, m, a]) => `Overnight oats in a tub: ${o} g oats, ${w} g whey, ${m} ml milk${a ? ', 1 banana' : ''}` },
  { at: ['main'], fish: true, parts: [['tuna', seq(80, 220, 10)], ['wrap', [1, 2, 3]], ['mayo', [0, 1, 2]], ['apple', [0, 1]]], say: ([t, w, m, a]) => `${w} tuna wrap${w > 1 ? 's' : ''}: ${t} g drained tuna, ${w} wholemeal wrap${w > 1 ? 's' : ''}${m ? `, ${m} tbsp light mayo` : ''}, salad${a ? ', 1 apple' : ''}` },
  { at: ['main'], parts: [['chicken', seq(80, 280, 10)], ['wrap', [1, 2, 3]], ['mayo', [0, 1, 2]], ['apple', [0, 1]]], say: ([t, w, m, a]) => `${w} chicken wrap${w > 1 ? 's' : ''}: ${t} g chicken (raw weight, cooked the day before), ${w} wholemeal wrap${w > 1 ? 's' : ''}${m ? `, ${m} tbsp light mayo` : ''}, salad${a ? ', 1 apple' : ''}` },
  { at: ['snack'], parts: [['whey', seq(0, 50, 5)], ['ricecake', [0, 1, 2, 3, 4]], ['banana', [0, 1]], ['almonds', [0, 10, 20, 30]]], say: ([w, r, a, n]) => [w ? `${w} g whey in a dry shaker` : '', r ? `${r} rice cake${r > 1 ? 's' : ''}` : '', a ? '1 banana' : '', n ? `${n} g almonds` : ''].filter(Boolean).join(', ') }
];

const add = (list: [FoodId, number][]): Fuel =>
  list.reduce(
    (s, [id, n]) => {
      const f = FOODS[id];
      const k = f.unit === 'each' ? n : n / 100;
      return { kcal: s.kcal + f.kcal * k, protein: s.protein + f.p * k, carbs: s.carbs + f.c * k, fat: s.fat + f.f * k };
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
/** How far a choice is from what the meal should give. Calories and protein matter most. */
const miss = (a: Fuel, aim: Fuel) => Math.abs(a.kcal - aim.kcal) / Math.max(150, aim.kcal) + 0.9 * (Math.abs(a.protein - aim.protein) / Math.max(12, aim.protein)) + 0.25 * (Math.abs(a.fat - aim.fat) / 20);
const kindOf = (slot: MealSlot) => (slot === 'Breakfast' ? 'morning' : slot === 'Lunch' || slot === 'Dinner' ? 'main' : 'snack');

/** The closest match of each sort for one meal. `skip` moves lunch and dinner on to different choices. */
export function roadPicks(slot: MealSlot, aim: Fuel, menu: MenuChoice, skip = 0): RoadPicks {
  const kind = kindOf(slot);
  const bought = (list: Bought[]): RoadPick => {
    const fit = list.filter((x) => x.at.includes(kind) && !(menu === 'no_fish' && x.fish) && !(menu === 'no_red' && x.red)).sort((p, q) => miss(p, aim) - miss(q, aim));
    const x = fit[Math.min(skip, fit.length - 1)];
    return { text: x.text, kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat };
  };
  const packs = PACK.filter((x) => x.at.includes(kind) && !(menu === 'no_fish' && x.fish)).map((t) => {
    let best: { n: number[]; m: Fuel; e: number } | null = null;
    const walk = (i: number, n: number[]) => {
      if (i === t.parts.length) {
        const m = add(n.map((v, k) => [t.parts[k][0], v] as [FoodId, number]));
        const e = m.kcal ? miss(m, aim) : 99;
        if (!best || e < best.e) best = { n, m, e };
        return;
      }
      t.parts[i][1].forEach((v) => walk(i + 1, [...n, v]));
    };
    walk(0, []);
    const x = best as unknown as { n: number[]; m: Fuel };
    return { items: x.n.map((v, k) => [t.parts[k][0], v] as [FoodId, number]).filter((q) => q[1] > 0), text: t.say(x.n), kcal: Math.round(x.m.kcal), protein: Math.round(x.m.protein), carbs: Math.round(x.m.carbs), fat: Math.round(x.m.fat) };
  });
  return { pack: packs[Math.min(skip, packs.length - 1)], shop: bought(SHOP), cafe: bought(CAFE) };
}

export const ROAD_RULES = [
  'Choose protein first: chicken, fish, eggs, yogurt or a shake.',
  'Leave out chips, crisps, creamy sauces and sugary drinks. That is where most of the extra calories hide.',
  'Keep chilled food in a cool bag with an ice pack. Eat it within 4 hours if it is not kept cold.',
  'Flying? Take an empty shaker through security and add water on the other side.',
  'Missed a meal? Carry on with the next one. Do not double up.'
];
