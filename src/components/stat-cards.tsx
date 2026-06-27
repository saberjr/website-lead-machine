import { Card } from "@/components/ui/card";

export interface Stat {
  key: string;
  label: string;
  value: number;
  delta: number; // new in the last 7 days
}

export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {stats.map((s) => (
        <Card key={s.key} className="gap-1 p-4">
          <div className="text-xs font-medium text-muted-foreground">
            {s.label}
          </div>
          <div className="text-2xl font-semibold tabular-nums">{s.value}</div>
          <div className="text-xs text-muted-foreground">
            {s.delta > 0 ? (
              <span className="text-emerald-600 dark:text-emerald-400">
                +{s.delta}
              </span>
            ) : (
              <span>0</span>
            )}{" "}
            this week
          </div>
        </Card>
      ))}
    </div>
  );
}
