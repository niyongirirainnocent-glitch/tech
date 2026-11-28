import { FormEvent, useState } from "react";
import { apiFetch } from "../api";

type Props = { onSignedIn: () => void };

function isUnderSixteen(dateOfBirth: string): boolean {
  if (!dateOfBirth) return false;
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  const sixteenthBirthday = new Date(birth);
  sixteenthBirthday.setFullYear(sixteenthBirthday.getFullYear() + 16);
  return Date.now() < sixteenthBirthday.getTime();
}

export function AuthPanel({ onSignedIn }: Props) {
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [sharePhone, setSharePhone] = useState(false);
  const [parentGuardianConsent, setParentGuardianConsent] = useState(false);
  const [parentGuardianEmail, setParentGuardianEmail] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await apiFetch(signup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(signup ? {
          email,
          password,
          fullName,
          phone: phone || undefined,
          dateOfBirth,
          sharePhone,
          privacyConsent: privacyAccepted,
          termsConsent: termsAccepted,
          parentGuardianConsent,
          parentGuardianEmail: parentGuardianEmail || undefined
        } : { email, password })
      });
      onSignedIn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{signup ? "Create your account" : "Welcome back"}</h2>
      <p className="mt-1 text-sm text-slate-600">{signup ? "Join Ireme Study to find learning resources and peers." : "Sign in to continue to Ireme Study."}</p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        {signup && (
          <>
            <label className="block text-sm font-medium">
              Full name
              <input required minLength={2} maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium">
              Date of birth
              <input required type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium">
              Phone number (optional)
              <input type="tel" maxLength={32} value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={sharePhone} onChange={(event) => setSharePhone(event.target.checked)} className="mt-1" />
              I separately opt in to sharing my phone number with verified students.
            </label>
            {isUnderSixteen(dateOfBirth) && (
              <div className="space-y-3 rounded-lg bg-amber-50 p-3">
                <p className="text-sm text-amber-950">A parent or guardian must provide consent for users under 16.</p>
                <label className="block text-sm font-medium">
                  Parent/guardian email
                  <input required type="email" value={parentGuardianEmail} onChange={(event) => setParentGuardianEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input required type="checkbox" checked={parentGuardianConsent} onChange={(event) => setParentGuardianConsent(event.target.checked)} className="mt-1" />
                  My parent/guardian has given permission for me to use Ireme Study.
                </label>
              </div>
            )}
            <label className="flex items-start gap-2 text-sm">
              <input required type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-1" />
              I have read and consent to the <a href="/privacy" target="_blank" rel="noreferrer" className="text-teal-800 underline">Privacy Notice</a>.
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input required type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1" />
              I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="text-teal-800 underline">Terms of Service</a>.
            </label>
            <p className="text-xs leading-5 text-slate-500">
              Your consent and the applicable policy versions are recorded with a timestamp.
            </p>
          </>
        )}
        <label className="block text-sm font-medium">
          Email
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input required type="password" minLength={signup ? 10 : 1} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-teal-800 px-4 py-2.5 font-semibold text-white disabled:opacity-60">
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>
      <button type="button" className="mt-4 text-sm text-teal-800 underline" onClick={() => { setSignup(!signup); setError(""); }}>
        {signup ? "Already have an account? Sign in" : "New to Ireme Study? Create an account"}
      </button>
    </section>
  );
}
