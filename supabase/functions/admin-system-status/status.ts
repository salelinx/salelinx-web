export type ServerLoad = {
  load: number;
  cores: number;
  memory_used: number;
  memory_total: number;
};

export type EmailUsage = {
  month: number;
  // Resend sends a daily figure on its free plan only.
  today: number | null;
};

function samples(text: string, metric: string): string[] {
  return text
    .split("\n")
    .filter((l) => l.startsWith(`${metric}{`) || l.startsWith(`${metric} `));
}

function value(text: string, metric: string): number {
  const line = samples(text, metric)[0];
  const n = line ? parseFloat(line.slice(line.lastIndexOf("}") + 1).replace(metric, "")) : NaN;
  if (!Number.isFinite(n)) throw new Error(`no ${metric} in the metrics`);
  return n;
}

// Load over cores is how Supabase's own Grafana dashboard works out CPU.
export function serverLoad(text: string): ServerLoad {
  const cores = new Set(
    samples(text, "node_cpu_seconds_total").map((l) => l.match(/[{,]cpu="(\d+)"/)?.[1]),
  );
  cores.delete(undefined);
  if (!cores.size) throw new Error("no node_cpu_seconds_total in the metrics");
  const total = value(text, "node_memory_MemTotal_bytes");
  return {
    load: value(text, "node_load15"),
    cores: cores.size,
    memory_used: total - value(text, "node_memory_MemAvailable_bytes"),
    memory_total: total,
  };
}

export function emailUsage(status: number, headers: Headers): EmailUsage {
  const read = (name: string) => {
    const raw = headers.get(name);
    return raw && Number.isFinite(Number(raw)) ? Number(raw) : null;
  };
  const month = read("x-resend-monthly-quota");
  if (month !== null) return { month, today: read("x-resend-daily-quota") };
  throw new Error(
    status === 401
      ? "The Resend key can only send. Set RESEND_STATUS_API_KEY to a full access key"
      : `Resend answered ${status} without its usage`,
  );
}
