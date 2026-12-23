export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "lime",
}) {
  const accents = {
    lime: "bg-limeglow text-oliveink border border-oliveink/15",
    emerald: "bg-limeglow text-oliveink border border-oliveink/15",
    indigo: "bg-limeglow/70 text-oliveink border border-oliveink/15",
    sky: "bg-limeglow/70 text-oliveink border border-oliveink/15",
    amber: "bg-amber-100 text-amber-900 border border-amber-200",
    rose: "bg-rose-50 text-rose-700 border border-rose-200",
  };

  return (
    <div className="rounded-2xl border border-oliveborder bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-oliveink/65">{title}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-oliveink">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-oliveink/60">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accents[accent] || accents.lime}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
