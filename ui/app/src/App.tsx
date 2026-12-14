import { useEffect, useState } from "react";
import { type AnyView, type RunView, checkView, checkRun } from "./view";
import { RunExplorer } from "./RunExplorer";
import { StateExplorer } from "./StateExplorer";
import { peekInitial, updateQuery } from "./url";

async function fetchView(file: string): Promise<AnyView> {
  const r = await fetch(`/api/runs/${file}`);
  if (!r.ok) throw new Error(`${file}: ${r.status}`);
  return checkView(await r.json());
}

const isState = (f: string) => f.endsWith(".state.view.json");

/** Loads view files (dev server: `../data/*.view.json`, or a local file) and opens the explorer for their kind. */
export function App() {
  const [files, setFiles] = useState<string[]>([]);
  const [fileA, setFileA] = useState<string>(peekInitial("a") ?? "");
  const [fileB, setFileB] = useState<string>(peekInitial("b") ?? "");
  const [view, setView] = useState<AnyView | null>(null);
  const [viewB, setViewB] = useState<RunView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/runs")
      .then((r) => r.json())
      .then((fs: string[]) => {
        setFiles(fs);
        if (fs.length) setFileA((a) => a || fs.find((f) => !isState(f)) || fs[0]);
      })
      .catch(() => setError("Dosya listesi alınamadı. Dosyayı elle seçebilirsin."));
  }, []);

  useEffect(() => {
    if (!fileA) return;
    fetchView(fileA)
      .then((v) => {
        setView(v);
        setError(null);
      })
      .catch((e) => setError(String(e.message ?? e)));
  }, [fileA]);

  useEffect(() => {
    if (!fileB) return setViewB(null);
    fetchView(fileB)
      .then((v) => setViewB(checkRun(v)))
      .catch((e) => setError(String(e.message ?? e)));
  }, [fileB]);

  useEffect(() => updateQuery({ a: fileA, b: view?.kind === "run" ? fileB : null }), [fileA, fileB, view]);

  const loadLocal = (f: File | undefined) => {
    if (!f) return;
    f.text()
      .then((t) => {
        setView(checkView(JSON.parse(t)));
        setFileA("");
        setError(null);
      })
      .catch((e) => setError(String(e.message ?? e)));
  };

  const runs = files.filter((f) => !isState(f));
  const states = files.filter(isState);

  return (
    <div className="app">
      <header className="top">
        <h1>Medi · {view?.kind === "state" ? "durum gezgini" : "koşu gezgini"}</h1>
        <label>
          Dosya{" "}
          <select value={fileA} onChange={(e) => setFileA(e.target.value)}>
            {!fileA && <option value="">{view?.meta.source ?? "—"}</option>}
            <optgroup label="Koşular (zaman içinde)">
              {runs.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </optgroup>
            <optgroup label="Durumlar (tek gün)">
              {states.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {view?.kind === "run" && (
          <label>
            Karşılaştır{" "}
            <select value={fileB} onChange={(e) => setFileB(e.target.value)}>
              <option value="">—</option>
              {runs.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
        )}
        <label className="file">
          Dosya aç… <input type="file" accept=".json" onChange={(e) => loadLocal(e.target.files?.[0])} />
        </label>
        {view?.kind === "run" && (
          <span className="muted">
            {view.meta.name} · seed {view.meta.seed} · {view.meta.t0_date} → {view.meta.end_date} · veri: {view.meta.available.join(", ")}
          </span>
        )}
        {view?.kind === "state" && (
          <span className="muted">
            {view.meta.source} · seed {view.meta.seed} · {view.meta.date} (gün {view.meta.day}) · {view.merchants.length} tüccar
          </span>
        )}
      </header>

      {error && <div className="error">{error}</div>}
      {!view && !error && <p className="muted pad">Yükleniyor… (`data/` boşsa: `tools/view.sh` ile bir view üret)</p>}

      {view?.kind === "run" && <RunExplorer view={view} viewB={viewB} />}
      {view?.kind === "state" && <StateExplorer key={fileA || view.meta.source} view={view} />}
    </div>
  );
}
