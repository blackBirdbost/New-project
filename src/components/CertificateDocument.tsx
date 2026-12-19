import { QRCodeSVG } from "qrcode.react";
import { verifyUrl, type CertificateFull } from "@/modules/certificates/certificateService";

export default function CertificateDocument({ cert }: { cert: CertificateFull }) {
  const revoked = cert.status === "revoked";
  const issued = new Date(cert.issued_at).toLocaleDateString(undefined, { dateStyle: "long" });

  return (
    <div className="relative mx-auto w-full max-w-3xl border-4 border-ink bg-white p-2">
      <div className="space-y-4 border border-ink px-5 py-8 text-center sm:px-10">
        <div className="flex items-center justify-center gap-2 font-display text-lg font-bold">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          {cert.school_name ?? "Smart Exam Training"}
        </div>

        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-ink sm:text-3xl">{cert.title}</h1>
        <p className="text-muted">This certifies that</p>
        <p className="font-display text-3xl font-bold sm:text-4xl">{cert.student_name}</p>
        {cert.student_code && <p className="text-sm text-muted">Student ID {cert.student_code}</p>}
        <p className="mx-auto max-w-lg">{cert.achievement}</p>
        <p className="font-semibold">
          {cert.subject_name ? `${cert.subject_name} · ` : ""}Grade {cert.grade_number}
        </p>

        <div className="flex flex-wrap items-end justify-between gap-6 pt-4 text-left">
          <div className="space-y-1 text-sm">
            <p><span className="text-muted">Issued:</span> {issued}</p>
            <p><span className="text-muted">Certificate no.:</span> <span className="font-semibold">{cert.certificate_number}</span></p>
            <p><span className="text-muted">Verification code:</span> <span className="font-semibold">{cert.verification_code}</span></p>
          </div>
          <div className="text-center">
            <QRCodeSVG value={verifyUrl(cert.verification_code)} size={96} level="M" />
            <p className="mt-1 text-xs text-muted">Scan to verify</p>
          </div>
          <div className="min-w-[150px] text-center text-sm">
            <div className="border-b border-text pb-1 font-display text-lg italic">{cert.signatory_name}</div>
            <p className="mt-1 font-semibold">{cert.signatory_name}</p>
            <p className="text-muted">{cert.signatory_title}</p>
          </div>
        </div>

        {revoked && (
          <p className="rounded-lg border-2 border-bad px-3 py-2 font-display text-xl font-bold uppercase text-bad">
            Revoked{cert.revoked_reason ? `: ${cert.revoked_reason}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
