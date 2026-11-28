import { useEffect, useState } from "react";
import { apiFetch } from "../api";

type Peer = {
  id: string;
  fullName: string;
  institution: string | null;
  fieldOfStudy: string | null;
  educationLevel: string | null;
  phone: string | null;
};

export function PeerDiscovery() {
  const [peers, setPeers] = useState<Peer[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ peers: Peer[] }>("/api/peers")
      .then((result) => setPeers(result.peers))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load peers"));
  }, []);

  async function connect(peerId: string) {
    try {
      await apiFetch("/api/peers/connections", { method: "POST", body: JSON.stringify({ recipientId: peerId }) });
      window.alert("Connection request sent.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send request");
    }
  }

  async function report(peerId: string) {
    const reason = window.prompt("Why are you reporting this user?");
    if (!reason) return;
    try {
      await apiFetch(`/api/peers/${peerId}/report`, { method: "POST", body: JSON.stringify({ reason }) });
      window.alert("Report submitted for review.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit report");
    }
  }

  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (peers.length === 0) return <p className="text-sm text-slate-600">No matching peers found yet.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {peers.map((peer) => (
        <article key={peer.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-semibold">{peer.fullName}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {[peer.institution, peer.fieldOfStudy, peer.educationLevel].filter(Boolean).join(" · ")}
          </p>
          {peer.phone && <p className="mt-3 text-sm">Phone: <a className="text-teal-800 underline" href={`tel:${peer.phone}`}>{peer.phone}</a></p>}
          <div className="mt-4 flex gap-2">
            <button onClick={() => connect(peer.id)} className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white">Connect</button>
            <button onClick={() => report(peer.id)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Report</button>
          </div>
        </article>
      ))}
    </div>
  );
}
