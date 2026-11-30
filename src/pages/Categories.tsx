import { FormEvent, useState } from "react";
import { api, Category } from "../api";
import { useLoad } from "../util";

/** The categories volunteers pick as interests and opportunities are posted in.
 *  They mirror volunteerkc.com's event categories: the calendar sync adds any new ones it finds. */
export default function Categories() {
  const { data: categories, error, loading, reload } = useLoad(() => api.categories());
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    setAddError(null);
    try {
      await api.createCategory(name.trim());
      setName("");
      reload();
    } catch (err) {
      setAddError((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="page">
      <h1>Categories</h1>
      <p className="muted">
        Volunteers pick these as interests, and each opportunity is "posted in" one or more of them. They should match the
        event categories on volunteerkc.com. Syncing the calendar adds any new website category automatically, and
        imported opportunities take their categories from the website.
      </p>

      <form className="row wrap" onSubmit={add}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" maxLength={100} />
        <button type="submit" disabled={adding || !name.trim()}>
          {adding ? "Adding…" : "+ Add category"}
        </button>
      </form>
      {addError && <div className="alert error">{addError}</div>}
      {error && <div className="alert error">{error}</div>}
      {loading && !categories && <p className="muted">Loading…</p>}

      {categories && (
        <div className="card flush" style={{ marginTop: "1rem" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Name ({categories.length})</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <CategoryRow key={c.id} cat={c} onChanged={reload} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CategoryRow({ cat, onChanged }: { cat: Category; onChanged: () => void }) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [name, setName] = useState(cat.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode("view");
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setMode("view");
    setName(cat.name);
    setError(null);
  };

  return (
    <tr style={{ cursor: "default" }}>
      <td>
        {mode === "rename" ? (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && name.trim() !== cat.name) run(() => api.renameCategory(cat.id, name.trim()));
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus />
            <button type="submit" className="small-btn" disabled={busy || !name.trim() || name.trim() === cat.name}>
              Save
            </button>
            <button type="button" className="small-btn" onClick={cancel} disabled={busy}>
              Cancel
            </button>
          </form>
        ) : (
          cat.name
        )}
        {mode === "delete" && (
          <div className="small" style={{ marginTop: ".35rem" }}>
            Delete "{cat.name}"? It's removed from every volunteer's interests and every opportunity. If volunteerkc.com
            still has this category, the next sync adds it back.
          </div>
        )}
        {error && <div className="alert error">{error}</div>}
      </td>
      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
        {mode === "view" && (
          <>
            <button className="small-btn" onClick={() => setMode("rename")}>Rename</button>
            <button className="small-btn danger-outline" onClick={() => setMode("delete")}>Delete</button>
          </>
        )}
        {mode === "delete" && (
          <>
            <button className="small-btn danger" onClick={() => run(() => api.deleteCategory(cat.id))} disabled={busy}>
              {busy ? "Deleting…" : "Delete"}
            </button>
            <button className="small-btn" onClick={cancel} disabled={busy}>
              Cancel
            </button>
          </>
        )}
      </td>
    </tr>
  );
}
