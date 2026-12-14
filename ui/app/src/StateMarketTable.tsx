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
import { type StateView, goodName, fmtNum, fmtRatio, ratioColor, ratioInk } from "./view";
import type { MarketRow } from "./stateMarkets";

const col = createColumnHelper<MarketRow>();
const ratio = (x: number | undefined) => (
  <span className="ratio" style={{ background: ratioColor(x), color: ratioInk(x) }}>
    {fmtRatio(x)}
  </span>
);
const days = (x: number | undefined) =>
  x === undefined ? "—" : <span className={x < 7 ? "warn" : undefined}>{x >= 1000 ? "1000+" : x.toFixed(0)}</span>;

/** Every market of the day: kapan, retail, who holds the goods (shops, storers, farmers), who is coming. */
export function StateMarketTable({
  view,
  rows,
  selected,
  onPick,
}: {
  view: StateView;
  rows: MarketRow[];
  selected: number | null;
  onPick: (r: MarketRow) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "kapan", desc: true }]);
  const names = useMemo(() => new Map(view.map.ports.map((p) => [p.id, p.name])), [view]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<MarketRow, any>[]>(
    () => [
      col.accessor((r) => names.get(r.port) ?? r.port, { id: "port", header: "Liman" }),
      col.accessor("good", { header: "Mal", cell: (c) => goodName(c.getValue()) }),
      col.accessor("kapan", { header: "Kapan", cell: (c) => ratio(c.getValue()) }),
      col.accessor("today", { header: "Bugün işlem", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("retail", { header: "Perakende", cell: (c) => ratio(c.getValue()) }),
      col.accessor("demand", { header: "Talep/gün", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("coverDays", { header: "Kentteki stok (gün)", cell: (c) => days(c.getValue()) }),
      col.accessor("shops", {
        header: "Dükkân",
        cell: (c) => (
          <>
            {c.getValue()}
            {c.row.original.shopsOut > 0 && <span className="tag neg" title="stoku tükenmiş dükkân">{c.row.original.shopsOut} boş</span>}
          </>
        ),
      }),
      col.accessor("shopStock", { header: "Dükkân stoku", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("storers", { header: "Depocu" }),
      col.accessor("storerStock", { header: "Depo stoku", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("farmSellable", { header: "Köylü satılabilir", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("poolOutput", { header: "Atölye stoku", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("buying", { header: "Alan tüccar" }),
      col.accessor("selling", { header: "Satan tüccar" }),
      col.accessor("inbound", {
        header: "Gelen yük",
        cell: (c) => (c.getValue() ? `${c.getValue()} (${fmtNum(c.row.original.inboundQty)})` : "—"),
      }),
    ],
    [names],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    defaultColumn: { sortUndefined: "last" },
  });

  if (!view.market_detail)
    return <p className="muted">Bu dosyada pazar ayrıntısı yok (şema {view.schema_version}); `tools/view.sh` ile yeniden üret.</p>;

  return (
    <>
      <p className="muted small">
        Fiyatlar referansa oranla. <b>Kapan</b>: toptan pazarın son işlem fiyatı. <b>Perakende</b>: dükkânların pazar payıyla ağırlıklı satış fiyatı
        (kentlinin ödediği). <b>Kentteki stok</b>: dükkân + depocu stoku, kaç günlük kent talebi (referans fiyatta); 7 günün altı turuncu. <b>Alan /
        satan tüccar</b>: bu limanda bu malı almayı planlayan / satan tüccar. <b>Gelen yük</b>: bu limana bu malı taşıyan gemi (miktar).
      </p>
      <div className="table-wrap tall">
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
              <tr key={r.id} className={r.original.i === selected ? "sel" : undefined} onClick={() => onPick(r.original)}>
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
