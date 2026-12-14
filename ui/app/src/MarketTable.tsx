import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
  type ColumnDef,
} from "@tanstack/react-table";
import { type RunView, type GoodId, type PortId, marketStats, fmtRatio, ratioColor, ratioInk, goodName } from "./view";

interface Row {
  port: PortId;
  portName: string;
  good: GoodId;
  now?: number;
  median?: number;
  max?: number;
  maxMonth: string | null;
  over3: number;
  empty: number;
  frozen: number;
  bMax?: number;
  bOver3?: number;
}

const col = createColumnHelper<Row>();

const ratioCell = (x: number | null | undefined) => (
  <span className="ratio" style={{ background: ratioColor(x), color: ratioInk(x) }}>
    {fmtRatio(x)}
  </span>
);

/** Every market (port × good): this month, median, max and the number of months above 3× reference. */
export function MarketTable({
  view,
  viewB,
  month,
  good,
  onPick,
}: {
  view: RunView;
  viewB: RunView | null;
  month: number;
  good: GoodId | "ALL";
  onPick: (port: PortId, good: GoodId) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "max", desc: true }]);
  const names = useMemo(() => new Map(view.map.ports.map((p) => [p.id, p.name])), [view]);

  const data = useMemo<Row[]>(() => {
    const b = viewB ? new Map(marketStats(viewB, 0).map((s) => [`${s.port}|${s.good}`, s])) : null;
    return marketStats(view, month)
      .filter((s) => good === "ALL" || s.good === good)
      .map((s) => {
        const sb = b?.get(`${s.port}|${s.good}`);
        const u = (x: number | null | undefined) => x ?? undefined; // undefined sorts last (sortUndefined)
        return {
          ...s,
          now: u(s.now),
          median: u(s.median),
          max: u(s.max),
          portName: names.get(s.port) ?? s.port,
          bMax: u(sb?.max),
          bOver3: sb?.over3,
        };
      });
  }, [view, viewB, month, good, names]);

  const columns = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cs: ColumnDef<Row, any>[] = [
      col.accessor("portName", { header: "Liman" }),
      col.accessor("good", { header: "Mal", cell: (c) => goodName(c.getValue()) }),
      col.accessor("now", { header: "Bu ay", cell: (c) => ratioCell(c.getValue()) }),
      col.accessor("median", { header: "Medyan", cell: (c) => ratioCell(c.getValue()) }),
      col.accessor("max", { header: "Maks", cell: (c) => ratioCell(c.getValue()) }),
      col.accessor("maxMonth", { header: "Maks ayı" }),
      col.accessor("over3", { header: ">3× ay" }),
      col.accessor("empty", { header: "Fiyatsız ay" }),
      col.accessor("frozen", {
        header: "Değişmeyen ay",
        cell: (c) => {
          const n = c.getValue();
          const total = Math.max(view.px?.length ?? 1, 1) - 1;
          return <span className={n / total > 0.5 ? "warn" : undefined}>{n}</span>;
        },
      }),
    ];
    if (viewB) {
      cs.push(
        col.accessor("bMax", {
          header: `${viewB.meta.name ?? "B"}: maks`,
          cell: (c) => ratioCell(c.getValue()),
        }),
        col.accessor("bOver3", { header: `${viewB.meta.name ?? "B"}: >3× ay` }),
      );
    }
    return cs;
  }, [view, viewB]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    defaultColumn: { sortUndefined: "last" },
  });

  if (!view.px) return <p className="muted">Bu koşuda aylık fiyat kaydı (`px_log`) yok.</p>;

  return (
    <>
    <p className="muted small">
      Değer: ayın 1'indeki kapan fiyatı / referans fiyat. <b>Fiyatsız ay</b>: kapan fiyatı yok. <b>Değişmeyen ay</b>: bir önceki ayla aynı
      fiyat; çoğu ay değişmiyorsa (turuncu) kapan'da işlem olmuyor olabilir, seri donmuş fiyatı gösteriyor.
    </p>
    <div className="table-wrap">
      <table className="grid">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => (
                <th key={h.id} onClick={h.column.getToggleSortingHandler()}>
                  {flexRender(h.column.columnDef.header, h.getContext())}
                  {{ asc: " ▲", desc: " ▼" }[h.column.getIsSorted() as string] ?? ""}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id} onClick={() => onPick(r.original.port, r.original.good)}>
              {r.getVisibleCells().map((c) => (
                <td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
