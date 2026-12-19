import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CertificateDocument from "@/components/CertificateDocument";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { getCertificate, type CertificateFull } from "@/modules/certificates/certificateService";

export default function CertificatePage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [cert, setCert] = useState<CertificateFull | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCertificate(id).then(setCert).catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load the certificate."));
  }, [id]);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
          <ArrowLeft size={16} aria-hidden /> Back
        </button>
        {cert && <Button className="ml-auto" onClick={() => window.print()}>Print or save as PDF</Button>}
      </div>
      {error && <p role="alert" className="no-print rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {!cert && !error && <Spinner label="Loading certificate" />}
      {cert && <div className="print-area"><CertificateDocument cert={cert} /></div>}
    </div>
  );
}
