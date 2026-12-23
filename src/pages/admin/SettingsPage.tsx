import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import Spinner from "@/components/ui/Spinner";
import { saveSettings } from "@/modules/settings/settingsService";
import { getSiteText } from "@/modules/site/siteService";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

type Form = {
  home_slogan: string;
  home_slogan_highlight: string;
  contact_email: string;
  contact_phone: string;
  contact_tiktok: string;
  contact_telegram: string;
  contact_facebook: string;
  access_expiry_months: string;
  leaderboard_enabled: string;
};

type Key = keyof Form;

const KEYS: Key[] = [
  "home_slogan", "home_slogan_highlight",
  "contact_email", "contact_phone", "contact_tiktok", "contact_telegram", "contact_facebook",
  "access_expiry_months", "leaderboard_enabled",
];

const EMPTY = Object.fromEntries(KEYS.map((k) => [k, ""])) as Form;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ]{9,15}$/;

function check(key: Key, value: string, f: Form): string | null {
  switch (key) {
    case "home_slogan":
      if (!value) return "The slogan cannot be empty.";
      return value.length > 200 ? "The slogan must be 200 characters or fewer." : null;
    case "home_slogan_highlight":
      if (!value) return "The highlighted phrase cannot be empty.";
      return f.home_slogan.toLowerCase().includes(value.toLowerCase())
        ? null
        : "The highlighted phrase must appear inside the slogan.";
    case "contact_email":
      return EMAIL.test(value) ? null : "Enter a valid email address.";
    case "contact_phone":
      return PHONE.test(value) ? null : "Enter a valid phone number (9 to 15 digits).";
    case "contact_tiktok":
    case "contact_telegram":
    case "contact_facebook":
      return /^https:\/\/.+/.test(value) ? null : "Enter a full link that starts with https://";
    case "access_expiry_months": {
      const n = Number(value);
      return Number.isInteger(n) && n >= 1 && n <= 36
        ? null
        : "Access expiry must be a whole number from 1 to 36 months.";
    }
    case "leaderboard_enabled":
      return value === "true" || value === "false" ? null : "Choose On or Off.";
    default:
      return null;
  }
}

export default function SettingsPage() {
  const [saved, setSaved] = useState<Form>(EMPTY);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    getSiteText()
      .then((t) => {
        const f = Object.fromEntries(KEYS.map((k) => [k, t[k] ?? ""])) as Form;
        setForm(f);
        setSaved(f);
      })
      .catch((e) => setError(msg(e)))
      .finally(() => setLoading(false));
  }, []);

  const set = (k: Key, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = (keys: Key[]) => keys.some((k) => form[k] !== saved[k]);

  const saveSection = async (name: string, keys: Key[]) => {
    setError(null);
    setNotice(null);

    const clean: Form = { ...form };
    keys.forEach((k) => { clean[k] = form[k].trim(); });

    for (const k of keys) {
      const problem = check(k, clean[k], clean);
      if (problem) {
        setError(problem);
        return;
      }
    }

    const patch = Object.fromEntries(keys.map((k) => [k, clean[k]])) as Record<string, string>;

    setBusy(name);
    try {
      await saveSettings(patch);
      setForm(clean);
      setSaved((s) => ({ ...s, ...clean }));
      setNotice("Saved. The website shows the new values on the next visit.");
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Spinner label="Loading settings" />;

  const slogan: Key[] = ["home_slogan", "home_slogan_highlight"];
  const contact: Key[] = ["contact_email", "contact_phone", "contact_tiktok", "contact_telegram", "contact_facebook"];
  const access: Key[] = ["access_expiry_months", "leaderboard_enabled"];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted">Change the website text, contact details and access rules from here.</p>
      </div>

      <Button to="/admin/announcements" variant="secondary">Announcements</Button>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">{notice}</p>}

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">1. Homepage slogan</h2>

        <label className="block text-sm font-semibold">
          Slogan
          <textarea className={inputClass} rows={2} value={form.home_slogan} onChange={(e) => set("home_slogan", e.target.value)} />
        </label>

        <label className="block text-sm font-semibold">
          Highlighted in red (must appear inside the slogan)
          <input className={inputClass} value={form.home_slogan_highlight} onChange={(e) => set("home_slogan_highlight", e.target.value)} />
        </label>

        <Button className="w-full" disabled={!dirty(slogan) || busy !== null} onClick={() => saveSection("slogan", slogan)}>
          {busy === "slogan" ? "Saving" : "Save slogan"}
        </Button>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">2. Contact details</h2>

        <label className="block text-sm font-semibold">
          Email
          <input className={inputClass} value={form.contact_email} onChange={(e) => set("contact_email", e.target.value)} />
        </label>

        <label className="block text-sm font-semibold">
          Phone
          <input className={inputClass} inputMode="tel" value={form.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} />
        </label>

        <label className="block text-sm font-semibold">
          TikTok link
          <input className={inputClass} value={form.contact_tiktok} onChange={(e) => set("contact_tiktok", e.target.value)} />
        </label>

        <label className="block text-sm font-semibold">
          Telegram link
          <input className={inputClass} value={form.contact_telegram} onChange={(e) => set("contact_telegram", e.target.value)} />
        </label>

        <label className="block text-sm font-semibold">
          Facebook link
          <input className={inputClass} value={form.contact_facebook} onChange={(e) => set("contact_facebook", e.target.value)} />
        </label>

        <Button className="w-full" disabled={!dirty(contact) || busy !== null} onClick={() => saveSection("contact", contact)}>
          {busy === "contact" ? "Saving" : "Save contact details"}
        </Button>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">3. Access and features</h2>

        <label className="block text-sm font-semibold">
          Access expires after (months)
          <input
            className={inputClass}
            inputMode="numeric"
            value={form.access_expiry_months}
            onChange={(e) => set("access_expiry_months", e.target.value)}
          />
        </label>

        <div>
          <p className="text-sm font-semibold">Leaderboard</p>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {([["true", "On"], ["false", "Off"]] as const).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={form.leaderboard_enabled === value}
                onClick={() => set("leaderboard_enabled", value)}
                className={`rounded-lg border py-2.5 font-semibold min-h-[44px] ${
                  form.leaderboard_enabled === value ? "border-ink bg-ink text-white" : "border-line bg-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <Button className="w-full" disabled={!dirty(access) || busy !== null} onClick={() => saveSection("access", access)}>
          {busy === "access" ? "Saving" : "Save access and features"}
        </Button>
      </Card>
    </div>
  );
}
