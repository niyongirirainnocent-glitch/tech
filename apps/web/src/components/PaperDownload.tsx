import { useEffect, useState } from "react";
import { apiFetch } from "../api";

type Paper = { id: string; title: string; subject: string; educationLevel: string; year: number; type: string };

export function PaperDownload() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (level) params.set("level", level);
    if (subject) params.set("subject", subject);
    apiFetch<{ papers: Paper[] }>(`/api/papers?${params.toString()}`)
      .then((result) => setPapers(result.papers))
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not load papers"));
  }, [level, subject]);

  async function download(paper: Paper) {
    try {
      const { url } = await apiFetch<{ url: string }>(`/api/papers/${paper.id}/download`);
      window.location.assign(url);
      setMessage("Download started. The paper remains available offline in your device's downloads.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Download failed");
    }
  }

  return (
    <section>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <input aria-label="Filter by level" value={level} onChange={(event) => setLevel(event.target.value)} placeholder="Level (e.g. S6)" className="rounded-lg border border-slate-300 px-3 py-2" />
        <input aria-label="Filter by subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" className="rounded-lg border border-slate-300 px-3 py-2" />
      </div>
      {message && <p role="status" className="mb-3 text-sm text-slate-600">{message}</p>}
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {papers.map((paper) => (
          <li key={paper.id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{paper.title}</p>
              <p className="text-sm text-slate-600">{paper.subject} · {paper.educationLevel} · {paper.year} · {paper.type}</p>
            </div>
            <button onClick={() => download(paper)} className="shrink-0 rounded-lg bg-teal-700 px-3 py-2 text-sm text-white">Download</button>
          </li>
        ))}
        {papers.length === 0 && <li className="p-4 text-sm text-slate-600">No papers match those filters.</li>}
      </ul>
    </section>
  );
}
