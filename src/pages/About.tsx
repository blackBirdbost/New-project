import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Facebook, Mail, Music2, Phone, Presentation, Send, Target } from "lucide-react";
import { site } from "@/config/site";
import { getSiteText } from "@/modules/site/siteService";

interface Contact {
  email: string;
  phone: string;
  tiktok: string;
  telegram: string;
  facebook: string;
}

// Used until the saved values load, or if they cannot be loaded.
const fallback: Contact = {
  email: site.contact.email,
  phone: site.contact.phone,
  tiktok: site.contact.tiktok,
  telegram: site.contact.telegram,
  facebook: site.contact.facebook,
};

const capabilities = [
  {
    icon: Presentation,
    audience: "For teachers and administrators",
    heading: "Full curriculum control",
    text: "Manage subjects, chapters, question banks, and PDF learning materials from one administrative dashboard.",
    chips: ["Curriculum management", "Question banks", "PDF study guides"],
  },
  {
    icon: Target,
    audience: "For students",
    heading: "Personalized exam pathways",
    text: "Get a clear path from your first practice question to the final exam, with your academic history kept securely from Grade 9 through Grade 12.",
    chips: ["Practice analytics", "Mock exams", "Grade 9 to 12 history"],
  },
];

const shortLink = (url: string) => url.replace(/^https?:\/\//, "");

function phoneLink(phone: string): string {
  if (phone.startsWith("+")) return `tel:${phone.replace(/\s/g, "")}`;
  const digits = phone.replace(/\D/g, "").replace(/^0/, "");
  return `tel:+251${digits}`;
}

export default function AboutPage() {
  const [contact, setContact] = useState<Contact>(fallback);

  useEffect(() => {
    getSiteText()
      .then((t) => {
        setContact({
          email: t.contact_email || fallback.email,
          phone: t.contact_phone || fallback.phone,
          tiktok: t.contact_tiktok || fallback.tiktok,
          telegram: t.contact_telegram || fallback.telegram,
          facebook: t.contact_facebook || fallback.facebook,
        });
      })
      .catch(() => {
        // Keep the fallback values if the settings cannot be loaded.
      });
  }, []);

  const contacts = [
    { icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { icon: Phone, label: "Phone", value: contact.phone, href: phoneLink(contact.phone) },
    { icon: Music2, label: "TikTok", value: shortLink(contact.tiktok), href: contact.tiktok },
    { icon: Send, label: "Telegram", value: shortLink(contact.telegram), href: contact.telegram },
    { icon: Facebook, label: "Facebook", value: "Open our Facebook page", href: contact.facebook },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-10">
      <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[#0F5132]">
        <span className="h-2 w-2 rounded-full bg-[#0F5132]" aria-hidden />
        Overview and contact
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">About the platform</h1>
      <p className="mt-4 max-w-2xl text-zinc-600">
        Aroon Academy is a secure learning and examination platform for students in Grades 9 to 12.
      </p>

      <h2 className="mt-12 text-2xl font-bold">What the platform offers</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {capabilities.map(({ icon: Icon, audience, heading, text, chips }) => (
          <div key={heading} className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg bg-[#0F5132] text-white">
                <Icon size={22} aria-hidden />
              </span>
              <p className="font-display text-lg font-bold leading-tight">{audience}</p>
            </div>
            <p className="mt-4 font-semibold">{heading}</p>
            <p className="mt-2 text-zinc-700">{text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm"
                >
                  <Check size={14} className="text-[#0F5132]" aria-hidden />
                  {c}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <section id="contact" className="mt-12 scroll-mt-24">
        <h2 className="text-2xl font-bold">Contact us</h2>
        <p className="mt-1 text-zinc-600">Get in touch with the school administrator or support team.</p>
        <ul className="mt-4 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white px-5">
          {contacts.map(({ icon: Icon, label, value, href }) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="flex items-center gap-4 py-4 hover:text-[#0F5132]"
              >
                <Icon size={20} className="shrink-0 text-[#0F5132]" aria-hidden />
                <span className="min-w-0 break-all">
                  <span className="font-semibold">{label}:</span> {value}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 rounded-xl bg-[#0B3D26] p-8 text-center text-white">
        <h2 className="font-display text-3xl font-bold">Start your learning journey</h2>
        <p className="mt-2 text-white/80">Join Aroon Academy and prepare for your national examinations.</p>
        <div className="mt-6">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-[#0F5132] transition hover:bg-zinc-100"
          >
            Create your account <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <p className="mt-4 text-sm text-white/70">
          Register, then wait for the administrator to approve your account.
        </p>
      </section>
    </div>
  );
}
