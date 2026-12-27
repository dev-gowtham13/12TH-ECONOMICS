export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-40 rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="skeleton h-44 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card-surface space-y-5 p-6 sm:p-8">
      <div className="flex gap-2">
        <div className="skeleton h-6 w-20 rounded-lg" />
        <div className="skeleton h-6 w-28 rounded-lg" />
      </div>
      <div className="skeleton h-7 w-4/5 rounded-lg" />
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-14 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
