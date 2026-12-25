import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { verifyResult, type VerifiedResult } from "@/modules/results/studentOfficialService";

export default function VerifyResultPage() {
  const { code = "" } = useParams();
  const [result, setResult] = useState<VerifiedResult | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    verifyResult(code)
      .then(setResult)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not check this certificate."));
  }, [code]);

  if (error) {
    return <p role="alert" className="mx-auto max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>;
  }
  if (result === undefined) return <Spinner label="Checking certificate" />;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Certificate check</h1>

      {result === null ? (
        <Card className="space-y-2">
          <Badge tone="danger">Not valid</Badge>
          <p className="text-sm">No released certificate matches this code.</p>
        </Card>
      ) : (
        <Card className="space-y-3">
          <Badge tone="success">Valid certificate</Badge>
          <p className="font-display text-lg font-bold">{result.student_name}</p>
          <p className="text-sm text-muted">Student ID: {result.student_code ?? "-"}</p>
          <p className="text-sm">Subject: <span className="font-semibold">{result.subject}</span></p>
          <p className="text-sm">Grade {result.grade}</p>
          <p className="text-sm">Score: {Number(result.percentage).toFixed(1)}% · {result.passed ? "Pass" : "Fail"}</p>
          <p className="text-sm text-muted">Certificate ID: {result.certificate_code}</p>
        </Card>
      )}
    </div>
  );
}
