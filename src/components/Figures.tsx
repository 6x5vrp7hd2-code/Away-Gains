import type { Macros } from '../lib/engine';

/** Calories large, then protein, carbs and fat, with one bar showing how the calories split. */
export function Figures({ macros, small = false }: { macros: Macros; small?: boolean }) {
  const parts: [string, number, number, string][] = [
    ['Protein', macros.protein, macros.protein * 4, 'bg-amber'],
    ['Carbs', macros.carbs, macros.carbs * 4, 'bg-steel'],
    ['Fat', macros.fat, macros.fat * 9, 'bg-rail']
  ];
  return (
    <div>
      <p className={`display ${small ? 'text-4xl' : 'text-6xl sm:text-7xl'}`}>
        {macros.kcal.toLocaleString('en-GB')} <span className={`font-body font-normal tracking-normal text-dim ${small ? 'text-lg' : 'text-2xl'}`}>kcal</span>
      </p>
      <div className="mt-4 flex h-1 gap-0.5" aria-hidden="true">
        {parts.map(([name, , kcal, colour]) => (
          <span key={name} className={colour} style={{ flex: `${kcal} 1 0` }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3">
        {parts.map(([name, grams]) => (
          <div key={name}>
            <dt className="text-sm text-dim">{name}</dt>
            <dd className={`font-semibold ${small ? '' : 'text-xl'}`}>{grams} g</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
