type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const toneClasses: Record<Tone, string> = {
  neutral: "border-[#d8ccbd] bg-[#ede4d6] text-[#554d46]",
  success: "border-[#b9d0c0] bg-[#e7f0e9] text-[#28583f]",
  warning: "border-[#e1c77f] bg-[#f7ebcb] text-[#76500f]",
  danger: "border-[#dfb3ac] bg-[#f5e3df] text-[#87362f]",
  info: "border-[#bdccd3] bg-[#e4ebee] text-[#425664]",
};

export function PageHeader({
  title,
  description,
  eyebrow,
  action,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[#d8ccbd] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#7a6f65]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#292521]">
          {title}
        </h1>
        <p className="mt-2 max-w-[70ch] text-sm leading-6 text-[#6f665d]">
          {description}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-semibold leading-4 ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  tone = "neutral",
}: {
  label: string;
  value: string;
  detail: string;
  tone?: Tone;
}) {
  return (
    <div className="rounded-lg border border-[#d8ccbd] bg-[#fffcf7] p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6f665d]">
          {label}
        </p>
        <StatusBadge tone={tone}>{detail}</StatusBadge>
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-[#292521]">
        {value}
      </p>
    </div>
  );
}

export function SectionPanel({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border border-[#d8ccbd] bg-[#fffcf7] p-4 sm:p-5">
      {eyebrow ? (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#7a6f65]">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-base font-semibold text-[#292521]">{title}</h2>
      <div className="mt-4 min-w-0">{children}</div>
    </section>
  );
}

export function RecordList({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-[#d8ccbd] overflow-hidden rounded-lg border border-[#d8ccbd] bg-[#fffcf7]">
      {children}
    </div>
  );
}

export function RecordItem({
  title,
  subtitle,
  meta,
  status,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  status?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="p-4 transition-colors hover:bg-[#f8f2e9] sm:p-5">
      <div className="flex flex-col gap-3 border-b border-[#e6ddd1] pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-5 text-[#292521]">{title}</h3>
          {subtitle ? (
            <p className="mt-1 text-sm leading-5 text-[#6f665d]">{subtitle}</p>
          ) : null}
          {meta ? <div className="mt-2">{meta}</div> : null}
        </div>
        {status ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{status}</div>
        ) : null}
      </div>
      <div className="mt-4">{children}</div>
    </article>
  );
}

export function RecordFields({
  items,
}: {
  items: {
    label: string;
    value: React.ReactNode;
    mono?: boolean;
    wide?: boolean;
    emphasis?: boolean;
  }[];
}) {
  return (
    <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className={item.wide ? "sm:col-span-2 lg:col-span-4" : undefined}
        >
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7a6f65]">
            {item.label}
          </dt>
          <dd
            className={[
              "mt-1 break-words text-sm leading-5",
              item.emphasis ? "font-semibold text-[#292521]" : "text-[#554d46]",
              item.mono ? "mono-value" : "",
            ].join(" ")}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="responsive-table overflow-hidden rounded-lg border border-[#d8ccbd]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#d8ccbd] text-left text-sm">
          <thead className="bg-[#ede4d6] text-[11px] uppercase tracking-[0.08em] text-[#6f665d]">
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col" className="px-4 py-3 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6ddd1] bg-[#fffcf7] text-[#554d46]">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-[#f8f2e9]">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    data-label={columns[cellIndex]}
                    className="max-w-[24rem] whitespace-nowrap px-4 py-3 align-top last:whitespace-normal"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
