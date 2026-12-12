export default function CulinaryCounters({
  activeArticles,
  wpPreserved,
  categoriesCount,
}: {
  activeArticles: number;
  wpPreserved: number;
  categoriesCount: number;
}) {
  const stats = [
    { value: `${activeArticles}+`, label: "Guías y tablas activas hoy" },
    { value: `${wpPreserved}`, label: "Artículos históricos optimizados" },
    { value: `${categoriesCount}`, label: "Silos temáticos especializados" },
    { value: "100 %", label: "Independiente · ES y USA/Latam" },
  ];

  return (
    <section className="reveal mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[#e7dfd3] bg-white p-5 text-center shadow-sm"
          >
            <span className="block text-2xl sm:text-3xl font-black text-[#c84b21]">{s.value}</span>
            <span className="mt-1 block text-xs sm:text-sm font-semibold text-stone-600">
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
