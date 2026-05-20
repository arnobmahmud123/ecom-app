export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 max-w-3xl space-y-2">
      <div className="section-kicker">Storefront</div>
      <h2 className="headline-display text-2xl font-extrabold text-slate-950 sm:text-[2rem] dark:text-white">{title}</h2>
      <div className="h-1 w-16 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
      {subtitle ? <p className="max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">{subtitle}</p> : null}
    </div>
  );
}
