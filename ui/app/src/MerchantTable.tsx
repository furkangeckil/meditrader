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
import { type StateView, type Merchant, STATE_NAMES, fmtNum, goodName } from "./view";
import { goodColor } from "./StateMap";

/** Row = merchant + values derived for display; undefined sorts last. */
export interface MRow {
  m: Merchant;
  id: number;
  state: string;
  where: string;
  daysLeft?: number;
  goods: string;
  cargo?: number;
  cash: number;
  equity: number;
  debt?: number;
  shipAge?: number;
  voyages: number;
  netOnCargo?: number;
  profit: number;
  level: number;
  risk: number;
  home: string;
  ageYears: number;
}

export function merchantRow(v: StateView, m: Merchant): MRow {
  const day = v.meta.day;
  const cargo = m.lots.reduce((a, l) => a + l.cost, 0);
  return {
    m,
    id: m.id,
    state: STATE_NAMES[m.state],
    where: m.state === "sailing" ? `${m.loc} → ${m.dest}` : m.loc,
    daysLeft: m.state === "sailing" && m.arrive_day !== null ? m.arrive_day - day : undefined,
    goods: m.lots.map((l) => l.good).join(" "),
    cargo: m.lots.length ? cargo : undefined,
    cash: m.cash,
    equity: m.equity,
    debt: m.debt?.principal,
    shipAge: m.ship_built_day !== null ? (day - m.ship_built_day) / 365 : undefined,
    voyages: m.voyages.n,
    netOnCargo: m.voyages.net_on_cargo ?? undefined,
    profit: m.voyages.profit,
    level: m.traits.level,
    risk: m.traits.risk_aversion,
    home: m.home,
    ageYears: (day - m.born_day) / 365,
  };
}

const col = createColumnHelper<MRow>();
const num = (x: number | undefined, d = 1) => (x === undefined ? "—" : x.toFixed(d));
const pct = (x: number | undefined) => (x === undefined ? "—" : (x * 100).toFixed(1) + "%");

export function MerchantTable({
  rows,
  selected,
  onSelect,
}: {
  rows: MRow[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "equity", desc: true }]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<MRow, any>[]>(
    () => [
      col.accessor("id", {
        header: "#",
        cell: (c) => (
          <>
            {c.getValue()}
            {c.row.original.m.bot && <span className="tag" title="ölçüm botu (greedy), NPC değil">bot</span>}
          </>
        ),
      }),
      col.accessor("state", { header: "Durum" }),
      col.accessor("where", { header: "Konum" }),
      col.accessor("daysLeft", { header: "Varışa gün" }),
      col.accessor("goods", {
        header: "Yük",
        cell: (c) =>
          c.row.original.m.lots.map((l, i) => (
            <span key={i} className="chip" style={{ background: goodColor(l.good), color: "#fff", opacity: l.active ? 1 : 0.65 }}>
              {goodName(l.good)}
            </span>
          )),
      }),
      col.accessor("cargo", { header: "Yük maliyeti", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("cash", { header: "Nakit", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("equity", { header: "Öz sermaye", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("debt", { header: "Borç", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("shipAge", { header: "Gemi yaşı", cell: (c) => num(c.getValue()) }),
      col.accessor("voyages", { header: "Sefer" }),
      col.accessor("netOnCargo", {
        header: "Net kâr / yük",
        cell: (c) => {
          const x = c.getValue() as number | undefined;
          return <span className={x !== undefined && x < 0 ? "neg" : undefined}>{pct(x)}</span>;
        },
      }),
      col.accessor("profit", { header: "Toplam net kâr", cell: (c) => fmtNum(c.getValue()) }),
      col.accessor("level", { header: "Düzey" }),
      col.accessor("risk", { header: "Risk kaçınma", cell: (c) => num(c.getValue(), 2) }),
      col.accessor("home", { header: "Ev" }),
      col.accessor("ageYears", { header: "Yaş (yıl)", cell: (c) => num(c.getValue()) }),
    ],
    [],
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

  return (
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
            <tr
              key={r.id}
              className={r.original.id === selected ? "sel" : undefined}
              onClick={() => onSelect(r.original.id === selected ? null : r.original.id)}
            >
              {r.getVisibleCells().map((c) => (
                <td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
