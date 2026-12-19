import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { verifyCertificate, type VerifyResult } from "@/modules/certificates/certificateService";

export default function VerifyPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(code ?? "");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    if (!code) return;
    setLoading(true);
    verifyCertificate(code)
      .then(setResult)
      .catch(() => setError("Could not check the certificate. Try again in a moment."))
      .finally(() => setLoading(false));
  }, [code]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (clean) navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-10">
      <div>
        <h1 className="text-2xl font-bold">Verify a certificate</h1>
        <p className="text-muted">Scan the QR code on the certificate, or type the verification code printed on it.</p>
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input className={`${inputClass} mt-0`} placeholder="Verification code" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Verification code" />
        <Button type="submit" disabled={!input.trim()}>Check</Button>
      </form>

      {loading && <Spinner label="Checking" />}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}

      {result && !result.found && (
        <Card className="space-y-1 border-bad bg-red-50">
          <p className="font-display text-lg font-bold text-bad">Certificate not found</p>
          <p className="text-sm">No certificate matches this code. Check the code and try again.</p>
        </Card>
      )}

      {result?.found && (
        <Card className={`space-y-3 ${result.status === "valid" ? "border-ok bg-green-50" : "border-bad bg-red-50"}`}>
          <Badge tone={result.status === "valid" ? "success" : "danger"}>{result.status === "valid" ? "Valid certificate" : "Revoked certificate"}</Badge>
          <p className="font-display text-2xl font-bold">{result.student_name}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Certificate</dt><dd>{result.title}</dd>
            {result.subject && (<><dt className="text-muted">Subject</dt><dd>{result.subject}</dd></>)}
            <dt className="text-muted">Grade</dt><dd>{result.grade}</dd>
            <dt className="text-muted">Issued</dt><dd>{result.issued_at ? new Date(result.issued_at).toLocaleDateString(undefined, { dateStyle: "long" }) : ""}</dd>
            <dt className="text-muted">Number</dt><dd>{result.certificate_number}</dd>
            {result.school_name && (<><dt className="text-muted">Issued by</dt><dd>{result.school_name}</dd></>)}
          </dl>
          {result.status === "revoked" && <p className="text-sm text-bad">This certificate has been revoked and is no longer valid.</p>}
        </Card>
      )}
    </div>
  );
}
