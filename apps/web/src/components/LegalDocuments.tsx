type Props = { kind: "privacy" | "terms" };

export function LegalDocuments({ kind }: Props) {
  const isPrivacy = kind === "privacy";
  const version = isPrivacy
    ? import.meta.env.VITE_PRIVACY_POLICY_VERSION
    : import.meta.env.VITE_TERMS_VERSION;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <a href="/" className="text-sm text-teal-800 underline">Back to Ireme Study</a>
      <p className="mt-6 text-xs font-bold uppercase tracking-widest text-amber-800">Draft — requires operator and Rwanda legal review</p>
      <h1 className="mt-2 text-3xl font-bold">{isPrivacy ? "Privacy Notice" : "Terms of Service"}</h1>
      <p className="mt-2 text-sm text-slate-500">Version {version || "2026-01"} · Effective date to be confirmed by the operator</p>

      {isPrivacy ? (
        <div className="mt-8 space-y-6 leading-7 text-slate-700">
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Information and use</h2>
            <p>Ireme Study processes account details (name, email, date of birth and optional phone), education details (institution, level and field), consent records, paper download history, connection requests, reports and security audit events. This information is used to provide accounts, study resources, peer discovery, safety controls and user-requested privacy actions.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Phone sharing and visibility</h2>
            <p>Phone sharing is a separate optional choice. A number is disclosed in peer discovery only when its owner opted in and the viewing student has a verified account. Each disclosure is recorded for security. You can withdraw phone-sharing consent in account settings.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Children and your choices</h2>
            <p>Signup asks for date of birth and requires a parent/guardian consent attestation and contact email for users under 16. The current service does not independently verify the guardian, so the operator must implement and verify an appropriate guardian-confirmation process before enabling accounts for minors. You may request an export or delete your account using the available account controls.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Storage, retention and contact</h2>
            <p>Account records are stored in the operator's PostgreSQL database; papers are stored in configured S3-compatible storage. Account deletion removes account-linked records subject to the configured relationships, while certain security records may remain de-identified. Before launch, the operator must complete the retention schedule, hosting/transfer disclosures, complaint and data-subject request process, and publish its responsible privacy contact and contact details.</p>
          </section>
          <p className="rounded-lg bg-amber-50 p-4 text-sm">This draft is an implementation aid, not legal advice or a final notice of compliance with Rwanda Law N° 058/2021.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-6 leading-7 text-slate-700">
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Using the platform</h2>
            <p>Ireme Study provides study materials, paper search and peer-discovery tools. Keep your credentials private, provide accurate account information and use the platform lawfully and respectfully.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Safety and materials</h2>
            <p>Do not misuse contact details, harass other students, upload material you are not permitted to share, or submit knowingly false reports. Study materials are provided for learning and may contain errors; verify important academic information with your institution.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Operator details</h2>
            <p>The operating entity, support contact, service availability terms and applicable dispute process must be completed and approved before launch.</p>
          </section>
          <p className="rounded-lg bg-amber-50 p-4 text-sm">This draft requires operator and legal review before it is treated as binding terms.</p>
        </div>
      )}
    </main>
  );
}
