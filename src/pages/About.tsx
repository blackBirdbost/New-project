import { useEffect, useState } from "react";
import { ArrowRight, Check, Facebook, Mail, Music2, Phone, Presentation, Send, Target } from "lucide-react";
import { PrimaryLink } from "@/components/public/PublicParts";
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
    audience: "For Teachers & Administrators",
    heading: "Full Curriculum Control",
    text: "Manage subjects, chapters, question banks, and PDF learning materials seamlessly from an administrative dashboard.",
    chips: ["Curriculum Management", "Question Banks", "PDF Study Guides"],
  },
  {
    icon: Target,
    audience: "For Students",
    heading: "Personalized Exam Pathways",
    text: "Get a clear, tailored path from your first practice question to the final exam, with complete academic history kept securely from Grade 9 through Grade 12.",
    chips: ["Practice Analytics", "Mock Exams", "Grade 9–12 History"],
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
      <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[#D71920]">
        <span className="h-2 w-2 rounded-full bg-[#D71920]" aria-hidden />
        Overview & contact
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">About the platform</h1>

      <blockquote className="mt-8 rounded-xl border-2 border-[#D71920] bg-white px-6 py-5">
        <p className="text-lg font-semibold">&ldquo;{site.quote}&rdquo;</p>
        <p className="mt-2 text-sm text-zinc-600">— Founder {site.founder}</p>
      </blockquote>

      <h2 className="mt-12 text-2xl font-bold">Platform capabilities & value</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {capabilities.map(({ icon: Icon, audience, heading, text, chips }) => (
          <div
            key={heading}
            className="relative overflow-hidden rounded-xl border-2 border-[#111114] bg-white p-6 shadow-[4px_4px_0_#111114]"
          >
            <span aria-hidden className="absolute right-0 top-0 h-12 w-16 -translate-y-1/2 translate-x-1/3 rotate-45 bg-[#D71920]" />
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg border-2 border-[#D71920] bg-[#111114] text-white">
                <Icon size={22} aria-hidden />
              </span>
              <p className="font-display text-lg font-bold leading-tight">{audience}</p>
            </div>
            <p className="mt-4 font-semibold">{heading}</p>
            <p className="mt-2 text-zinc-700">{text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm">
                  <Check size={14} className="text-[#D71920]" aria-hidden />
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
        <ul className="mt-4 divide-y divide-zinc-200 rounded-xl border-2 border-[#111114] bg-white px-5">
          {contacts.map(({ icon: Icon, label, value, href }) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="flex items-center gap-4 py-4 hover:text-[#D71920]"
              >
                <Icon size={20} className="shrink-0 text-[#D71920]" aria-hidden />
                <span className="min-w-0 break-all">
                  <span className="font-semibold">{label}:</span> {value}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 rounded-xl bg-[#111114] p-8 text-center text-white">
        <h2 className="font-display text-3xl font-bold">Ready to solve problems?</h2>
        <p className="mt-2 text-zinc-300">Join {site.name} today and master your national examinations.</p>
        <div className="mt-6">
          <PrimaryLink to="/register">
            Create Your Free Account <ArrowRight size={18} aria-hidden />
          </PrimaryLink>
        </div>
        <p className="mt-4 text-sm text-zinc-400">
          Register, then wait for the administrator to approve your account.
        </p>
      </section>
    </div>
  );
}
