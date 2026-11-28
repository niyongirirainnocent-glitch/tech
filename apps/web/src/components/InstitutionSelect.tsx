import { useEffect, useState } from "react";
import { apiFetch } from "../api";

type Institution = { id: string; name: string; type: string; district: string | null };

type Props = {
  value: string;
  onChange: (institutionId: string) => void;
};

export function InstitutionSelect({ value, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      apiFetch<{ institutions: Institution[] }>(`/api/institutions?search=${encodeURIComponent(query)}`)
        .then((result) => setInstitutions(result.institutions))
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load institutions"));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  async function addInstitution() {
    const name = query.trim();
    if (name.length < 3) {
      setError("Enter at least 3 characters for the institution name.");
      return;
    }
    try {
      const result = await apiFetch<{ institution: Institution }>("/api/institutions", {
        method: "POST",
        body: JSON.stringify({ name, type: "other" })
      });
      setInstitutions((current) => [result.institution, ...current]);
      onChange(result.institution.id);
      setAdding(false);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add institution");
    }
  }

  return (
    <label className="block text-sm font-medium text-slate-700">
      School or institution
      <div className="mt-1 flex gap-2">
        <select
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2"
          value={adding ? "__add__" : value}
          onChange={(event) => {
            if (event.target.value === "__add__") setAdding(true);
            else onChange(event.target.value);
          }}
        >
          <option value="">Select an institution</option>
          {institutions.map((institution) => (
            <option key={institution.id} value={institution.id}>{institution.name}</option>
          ))}
          <option value="__add__">+ Add new institution</option>
        </select>
        {adding && (
          <button type="button" onClick={addInstitution} className="rounded-lg bg-teal-700 px-3 py-2 text-white">
            Add
          </button>
        )}
      </div>
      {adding && (
        <input
          aria-label="New institution name"
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Institution name"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      )}
      {error && <span role="alert" className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  );
}
