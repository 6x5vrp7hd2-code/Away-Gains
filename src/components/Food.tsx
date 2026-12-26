/** What has been eaten today against the target, and food added on top of the plan. */
import { useState } from 'react';
import { FOODS } from '../data/menus';
import type { FoodId } from '../data/menus';
import { foodMacros } from '../lib/engine';
import type { FoodEntry, Macros } from '../lib/engine';
import { Icon } from './Art';
import { Choice, MealMacros, Sheet, cleanLong, num } from './ui';

export const addMacros = (list: Macros[]): Macros => list.reduce((s, m) => ({ kcal: s.kcal + m.kcal, protein: s.protein + m.protein, carbs: s.carbs + m.carbs, fat: s.fat + m.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });

/** Calories left and three bars. */
export function DayTotals({ eaten, target, small = false }: { eaten: Macros; target: Macros; small?: boolean }) {
  const left = Math.round(target.kcal - eaten.kcal);
  const bars: [string, number, number][] = [['Protein', eaten.protein, target.protein], ['Carbs', eaten.carbs, target.carbs], ['Fat', eaten.fat, target.fat]];
  return (
    <div>
      <p aria-live="polite" className="flex items-baseline justify-between gap-3">
        <span><span className={`display ${small ? 'text-3xl' : 'text-4xl'}`}>{num(Math.abs(left))}</span> <span className="font-semibold">kcal {left >= 0 ? 'left' : 'over'}</span></span>
        <span className="text-sm tabular-nums text-dim">{num(Math.round(eaten.kcal))} of {num(target.kcal)}</span>
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {bars.map(([n, have, want]) => (
          <div key={n}>
            <dt className="text-sm text-dim">{n}</dt>
            <dd className="text-sm font-semibold tabular-nums">{Math.round(have)} of {want} g</dd>
            <dd className="mt-1 h-1.5 rounded-full bg-rail"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${Math.min(100, want ? (have / want) * 100 : 0)}%` }} /></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Add a food from the plan's list, one eaten before, or the figures on a label. */
export function AddFood({ recent, onAdd, onClose }: { recent: FoodEntry[]; onAdd: (f: FoodEntry) => void; onClose: () => void }) {
  const [way, setWay] = useState<'list' | 'label'>('list');
  const [text, setText] = useState('');
  const [pick, setPick] = useState<FoodId | ''>('');
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '' });
  const list = (Object.keys(FOODS) as FoodId[]).filter((id) => `${FOODS[id].label} ${FOODS[id].buy}`.toLowerCase().includes(text.toLowerCase().trim())).sort((a, b) => FOODS[a].buy.localeCompare(FOODS[b].buy));
  const old = recent.filter((r) => r.name.toLowerCase().includes(text.toLowerCase().trim()));
  const food = pick ? FOODS[pick] : null;
  const each = food?.unit === 'each';
  const n = Number(amount);
  const m = pick && n > 0 && n <= 5000 ? foodMacros(pick, n) : null;
  const ready = label.name.trim() && Number(label.kcal) > 0 && Number(label.kcal) <= 5000;
  const add = (f: FoodEntry) => {
    onAdd({ name: f.name, kcal: Math.round(f.kcal), protein: Math.round(f.protein), carbs: Math.round(f.carbs), fat: Math.round(f.fat) });
    onClose();
  };
  const main = 'min-h-[56px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white disabled:opacity-40';
  return (
    <Sheet
      title="Add food"
      onClose={() => (pick ? setPick('') : onClose())}
      foot={
        pick && food ? (
          <button type="button" disabled={!m} onClick={() => m && add({ name: `${cap(food.label)}, ${n}${each ? '' : ` ${food.unit}`}`, ...m })} className={main}>Add</button>
        ) : way === 'label' ? (
          <button type="button" disabled={!ready} onClick={() => add({ name: label.name.trim(), kcal: Number(label.kcal), protein: Number(label.protein) || 0, carbs: Number(label.carbs) || 0, fat: Number(label.fat) || 0 })} className={main}>Add</button>
        ) : undefined
      }
    >
      {pick && food ? (
        <>
          <h2 className="text-2xl">{food.buy}</h2>
          <label className="mt-4 block text-dim">
            <span className="mb-1 block">{each ? 'How many' : `How much (${food.unit})`}</span>
            <input className="field" autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(cleanLong(e.target.value, true))} />
          </label>
          {m && <div className="mt-4"><MealMacros m={m} /></div>}
          {!each && <p className="mt-3 text-sm text-dim">Weigh meat, fish, rice, pasta and oats raw or dry.</p>}
        </>
      ) : (
        <>
          <Choice<'list' | 'label'> label="How to add" value={way} options={[{ id: 'list', label: 'Search' }, { id: 'label', label: 'From a label' }]} onChange={setWay} />
          {way === 'list' ? (
            <>
              <input className="field mt-4" type="search" aria-label="Search foods" placeholder="Search" value={text} onChange={(e) => setText(e.target.value)} />
              {old.length > 0 && (
                <>
                  <p className="mb-1 mt-5 text-sm text-dim">Added before</p>
                  <ul className="divide-y divide-rail">
                    {old.slice(0, 8).map((f) => (
                      <li key={f.name}><button type="button" onClick={() => add(f)} className="flex min-h-[52px] w-full items-center justify-between gap-4 text-left"><span className="font-semibold">{f.name}</span><span className="shrink-0 text-sm text-dim">{num(f.kcal)} kcal</span></button></li>
                    ))}
                  </ul>
                </>
              )}
              <p className="mb-1 mt-5 text-sm text-dim">Foods</p>
              <ul className="divide-y divide-rail">
                {list.map((id) => (
                  <li key={id}><button type="button" onClick={() => { setAmount(''); setPick(id); }} className="flex min-h-[52px] w-full items-center justify-between gap-4 text-left"><span className="font-semibold">{FOODS[id].buy}</span><span className="shrink-0 text-sm text-dim">{FOODS[id].kcal} kcal {FOODS[id].unit === 'each' ? 'each' : `per 100 ${FOODS[id].unit}`}</span></button></li>
                ))}
              </ul>
              {!list.length && <p>Not in the list. Tap From a label and copy the figures from the packet.</p>}
            </>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="col-span-2 block text-dim"><span className="mb-1 block">Name</span><input className="field" maxLength={60} value={label.name} onChange={(e) => setLabel({ ...label, name: e.target.value })} /></label>
              {([['kcal', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)']] as const).map(([k, t]) => (
                <label key={k} className="block text-dim"><span className="mb-1 block">{t}</span><input className="field" inputMode="decimal" value={label[k]} onChange={(e) => setLabel({ ...label, [k]: cleanLong(e.target.value, true) })} /></label>
              ))}
              <p className="col-span-2 text-sm text-dim">Enter the amounts for the portion you ate.</p>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}

/** Foods added today, each with a remove button. */
export const Added = ({ list, onRemove }: { list: FoodEntry[]; onRemove: (i: number) => void }) => (
  <ul className="card divide-y divide-rail px-4">
    {list.map((f, i) => (
      <li key={i} className="flex items-center gap-3 py-2">
        <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{f.name}</span><span className="text-sm text-dim">{num(f.kcal)} kcal · {f.protein} g protein</span></span>
        <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onRemove(i)} className="grid h-11 w-11 shrink-0 place-items-center rounded text-dim hover:text-white"><Icon name="trash" /></button>
      </li>
    ))}
  </ul>
);
