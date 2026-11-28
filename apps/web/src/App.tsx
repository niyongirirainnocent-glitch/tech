import { useEffect, useState } from "react";
import { apiFetch } from "./api";
import { AuthPanel } from "./components/AuthPanel";
import { ExamCountdown } from "./components/ExamCountdown";
import { InstitutionSelect } from "./components/InstitutionSelect";
import { LegalDocuments } from "./components/LegalDocuments";
import { PaperDownload } from "./components/PaperDownload";
import { PeerDiscovery } from "./components/PeerDiscovery";

type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  institutionId: string | null;
  phone: string | null;
  sharePhone: boolean;
};

export default function App() {
  if (window.location.pathname === "/privacy") return <LegalDocuments kind="privacy" />;
  if (window.location.pathname === "/terms") return <LegalDocuments kind="terms" />;
  return <Dashboard />;
}

function Dashboard() {
  const [institutionId, setInstitutionId] = useState("");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileMessage, setProfileMessage] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [loadError, setLoadError] = useState("");

  async function loadUser() {
    try {
      const result = await apiFetch<{ user: UserProfile }>("/api/auth/me");
      setUser(result.user);
      setInstitutionId(result.user.institutionId ?? "");
      setPhoneInput(result.user.phone ?? "");
      setLoadError("");
    } catch (cause) {
      setUser(null);
      if (!(cause instanceof Error) || !cause.message.includes("Authentication required")) {
        setLoadError(cause instanceof Error ? cause.message : "Could not load your account");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadUser(); }, []);

  async function saveInstitution() {
    try {
      await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ institutionId: institutionId || null })
      });
      setUser((current) => current ? { ...current, institutionId: institutionId || null } : current);
      setProfileMessage("Institution saved.");
    } catch (cause) {
      setProfileMessage(cause instanceof Error ? cause.message : "Could not save institution");
    }
  }

  async function savePhone() {
    try {
      await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ phone: phoneInput || null })
      });
      setUser((current) => current ? { ...current, phone: phoneInput || null } : current);
      setProfileMessage("Phone number saved.");
    } catch (cause) {
      setProfileMessage(cause instanceof Error ? cause.message : "Could not save phone number");
    }
  }

  async function updatePhoneSharing(sharePhone: boolean) {
    try {
      if (sharePhone) {
        await apiFetch("/api/auth/profile", {
          method: "PATCH",
          body: JSON.stringify({ sharePhone: true })
        });
      } else {
        await apiFetch("/api/privacy/consents/phone/withdraw", {
          method: "POST",
          body: JSON.stringify({ confirm: true })
        });
      }
      setUser((current) => current ? { ...current, sharePhone } : current);
      setProfileMessage(sharePhone ? "Phone sharing enabled." : "Phone sharing consent withdrawn.");
    } catch (cause) {
      setProfileMessage(cause instanceof Error ? cause.message : "Could not update phone sharing consent");
    }
  }

  async function signOut() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  async function deleteAccount() {
    if (!user || !window.confirm("Permanently delete your account and associated profile data?")) return;
    const confirmEmail = window.prompt("Enter your account email to confirm deletion:");
    if (!confirmEmail) return;
    try {
      await apiFetch("/api/privacy/delete", { method: "DELETE", body: JSON.stringify({ confirmEmail }) });
      setUser(null);
    } catch (cause) {
      setProfileMessage(cause instanceof Error ? cause.message : "Could not delete account");
    }
  }

  if (loading) return <main className="mx-auto max-w-6xl px-4 py-12 text-slate-600">Loading your account…</main>;
  if (!user) {
    return (
      <main className="min-h-screen px-4 py-12">
        <header className="mx-auto mb-8 max-w-md text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-800">Ireme Study · Rwanda</p>
          <h1 className="mt-2 text-3xl font-bold">Learn together. Go further.</h1>
        </header>
        {loadError && <p role="alert" className="mx-auto mb-4 max-w-md text-sm text-red-700">{loadError}</p>}
        <AuthPanel onSignedIn={() => { void loadUser(); }} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-800">Ireme Study</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Learn together. Go further.</h1>
          <p className="mt-2 text-slate-600">Study tools and peer connections for Rwanda · {user.fullName}</p>
        </div>
        <div className="w-full max-w-sm space-y-2">
          <InstitutionSelect value={institutionId} onChange={setInstitutionId} />
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={saveInstitution} className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white">Save school</button>
            <a className="text-sm text-teal-800 underline" href="/api/privacy/export">Export my data</a>
            <button onClick={deleteAccount} className="text-sm text-red-700 underline">Delete account</button>
            <button onClick={signOut} className="text-sm text-slate-600 underline">Sign out</button>
          </div>
          {profileMessage && <p role="status" className="text-xs text-slate-600">{profileMessage}</p>}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-xl font-semibold">Past papers</h2>
            <PaperDownload />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Study peers</h2>
            <PeerDiscovery />
          </section>
        </div>
        <aside className="space-y-5">
          <ExamCountdown examName="National examinations" examDate="2026-11-30T00:00:00+02:00" />
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            <div>
              <h2 className="mb-1 font-semibold text-slate-900">Your privacy matters</h2>
              Phone numbers are only shown when the owner opted in and your account is verified.
            </div>
            <label className="block font-medium text-slate-700">
              Your phone number
              <input type="tel" maxLength={32} value={phoneInput} onChange={(event) => setPhoneInput(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <button onClick={savePhone} className="rounded-lg border border-slate-300 px-3 py-2">Save phone number</button>
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={user.sharePhone} disabled={!user.phone} onChange={(event) => { void updatePhoneSharing(event.target.checked); }} className="mt-1" />
              I separately opt in to sharing my phone with verified students.
            </label>
            {!user.phone && <p className="text-xs">Add a phone number before opting in.</p>}
          </div>
        </aside>
      </div>
      <footer className="mt-12 border-t border-slate-200 pt-5 text-xs text-slate-500">
        Ireme Study · Rwanda · Keep learning, keep growing.
      </footer>
    </main>
  );
}
