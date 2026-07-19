import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  alert,
}: {
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div className={cn("flex-1 rounded-lg bg-white p-4 border", alert ? "border-red-300 bg-red-50" : "border-neutral-200")}>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className={cn("mt-1 text-xl font-semibold", alert ? "text-red-600" : "text-neutral-900")}>{value}</p>
    </div>
  );
}

export function WidgetCard({
  title,
  chip,
  children,
}: {
  title: string;
  chip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
        {chip && (
          <span className="rounded-full border border-neutral-200 px-2 py-0.5 text-[11px] text-neutral-500">
            {chip}
          </span>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function EmptyState({ label }: { label: string }) {
  return <p className="py-6 text-center text-xs text-neutral-400">{label}</p>;
}

export function fmtPct(v: number | null): string {
  return v === null ? "—" : `${v.toFixed(1)}%`;
}

export function fmtNum(v: number | null): string {
  return v === null ? "—" : v.toFixed(1);
}

export function fmtMoney(v: number): string {
  return `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
