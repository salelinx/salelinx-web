import type { ReactNode } from 'react';

// Docs and blog MDX have no remark-gfm, so pipe tables render as raw text.
// Posts pass the table as props instead:
//
//   <CompareTable
//     caption="Depop and Vinted fees at a glance"
//     columns={['', 'Depop', 'Vinted']}
//     rows={[['Selling fee', 'None', 'None'], ...]}
//   />
//
// The first cell of each row is its header. Keep cells to plain facts a
// reader could check at the source; the `note` is the place to say where
// the figures come from and when they were last checked.
export function CompareTable({
  caption,
  columns,
  rows,
  note,
}: {
  caption: string;
  columns: string[];
  rows: ReactNode[][];
  note?: ReactNode;
}) {
  return (
    <figure className="my-8">
      <div role="group" aria-label={caption} className="divide-y divide-ink/10 rounded-2xl bg-cream text-sm sm:hidden">
        {rows.map(([label, ...cells], r) => (
          <dl key={r} className="px-4 py-3">
            <div className="font-semibold text-ink">{label}</div>
            {cells.map((cell, c) => (
              <div key={c} className="mt-2">
                <dt className="text-xs text-muted">
                  {columns[c + 1]}
                </dt>
                <dd className="text-ink/80">{cell}</dd>
              </div>
            ))}
          </dl>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl bg-cream sm:block">
        <table className="w-full min-w-[34rem] border-collapse text-start text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th
                  key={`${col}-${i}`}
                  scope="col"
                  className="px-4 py-3 text-start font-medium text-muted"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...cells], r) => (
              <tr key={r} className="border-t border-ink/10 align-top">
                <th
                  scope="row"
                  className="px-4 py-3 text-start font-semibold text-ink"
                >
                  {label}
                </th>
                {cells.map((cell, c) => (
                  <td key={c} className="px-4 py-3 text-ink/80">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note ? (
        <figcaption className="mt-3 text-xs leading-relaxed text-muted">
          {note}
        </figcaption>
      ) : null}
    </figure>
  );
}
