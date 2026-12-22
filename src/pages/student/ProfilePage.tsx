import { useEffect, useState, type ChangeEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import {
  getMyProfile, photoUrl, saveContactDetails, uploadPhoto,
  type MyPlacement, type MyProfile,
} from "@/modules/profile/profileService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const PHONE_PATTERN = /^\+?[0-9 ]{9,15}$/;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function validate(phone: string, school: string): string | null {
  if (phone && !PHONE_PATTERN.test(phone)) {
    return "Enter a valid phone number: 9 to 15 digits, optionally starting with +.";
  }
  if (school && (school.length < 3 || school.length > 120)) {
    return "School name must be between 3 and 120 characters.";
  }
  return null;
}

const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

const statusTone = (s: string): "success" | "warning" | "danger" =>
  s === "approved" ? "success" : s === "pending" ? "warning" : "danger";

export default function ProfilePage() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [placement, setPlacement] = useState<MyPlacement>({ grade: null, stream: null });
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    getMyProfile()
      .then(({ profile: p, placement: pl }) => {
        setProfile(p);
        setPlacement(pl);
        setPhone(p.phone ?? "");
        setSchool(p.school_name ?? "");
      })
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    const cleanPhone = phone.trim();
    const cleanSchool = school.trim();
    const problem = validate(cleanPhone, cleanSchool);
    if (problem) {
      setError(problem);
      setNotice(null);
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const patch = { phone: cleanPhone || null, school_name: cleanSchool || null };
      await saveContactDetails(patch);
      setProfile((p) => (p ? { ...p, ...patch } : p));
      setPhone(cleanPhone);
      setSchool(cleanSchool);
      setNotice("Your details are saved.");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  };

  const changePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!PHOTO_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      setNotice(null);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("The photo must be smaller than 2 MB.");
      setNotice(null);
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const path = await uploadPhoto(file, profile?.photo_path ?? null);
      setProfile((p) => (p ? { ...p, photo_path: path } : p));
      setNotice("Your photo is updated.");
    } catch (err) {
      setError(msg(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading your profile" />;

  if (!profile) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
        {error ?? "Your profile could not be loaded."}
      </p>
    );
  }

  const photo = profile.photo_path ? photoUrl(profile.photo_path) : null;
  const placementText = [
    placement.grade ? `Grade ${placement.grade}` : null,
    placement.stream,
  ].filter(Boolean).join(" · ") || "Not assigned yet";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">My profile</h1>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        {photo ? (
          <img src={photo} alt="Your profile photo" className="h-24 w-24 shrink-0 rounded-full object-cover" />
        ) : (
          <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-ink-tint font-display text-2xl font-bold text-ink-dark">
            {initials(profile.full_name)}
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate font-display text-xl font-bold">{profile.full_name}</p>
          <p className="truncate text-sm text-muted">{profile.email}</p>
          <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
            <Badge tone={statusTone(profile.account_status)}>{profile.account_status}</Badge>
            <Badge>{placementText}</Badge>
          </div>
        </div>

        <label className="w-full sm:w-auto">
          <span className="sr-only">Change photo</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={changePhoto}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-4 file:py-2 file:font-semibold file:text-white"
          />
        </label>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Contact details</h2>

        <label className="block text-sm font-semibold">
          Phone
          <input
            className={inputClass}
            value={phone}
            inputMode="tel"
            placeholder="For example: 0917542256"
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>

        <label className="block text-sm font-semibold">
          School
          <input
            className={inputClass}
            value={school}
            placeholder="Your school name"
            onChange={(e) => setSchool(e.target.value)}
          />
        </label>

        <Button className="w-full" disabled={busy} onClick={save}>
          {busy ? "Saving" : "Save details"}
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Account information</h2>
        <p className="text-sm text-muted">
          These details are managed by the school administrator. Contact support if they need to change.
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted">Full name</dt>
          <dd className="font-semibold">{profile.full_name}</dd>
          <dt className="text-muted">Student ID</dt>
          <dd className="font-semibold">{profile.student_id ?? "—"}</dd>
          <dt className="text-muted">Email</dt>
          <dd className="truncate font-semibold">{profile.email}</dd>
          <dt className="text-muted">Registered</dt>
          <dd className="font-semibold">{new Date(profile.created_at).toLocaleDateString()}</dd>
        </dl>
      </Card>
    </div>
  );
}
