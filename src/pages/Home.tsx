import { Check, Dumbbell, ClipboardCheck, TrendingUp } from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { academicsPreview } from "@/config/academicsPreview";

function SampleQuestion() {
  const options = ["Mitochondria", "Ribosome", "Nucleus", "Chloroplast"];
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm" aria-label="Example practice question">
      <div className="mb-3 flex items-center justify-between text-sm text-muted">
        <span>Grade 10 · Biology</span><Badge>Easy</Badge>
      </div>
      <p className="font-display text-lg font-bold">Which organelle produces most of the cell's ATP?</p>
      <ul className="mt-4 space-y-2">
        {options.map((o, i) => {
          const picked = i === 0;
          return (
            <li key={o} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${picked ? "border-ink bg-ink-tint" : "border-line"}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full border text-xs font-bold ${picked ? "border-ink bg-ink text-white" : "border-line text-muted"}`}>{"ABCD"[i]}</span>
              <span className="flex-1">{o}</span>
              {picked && <Check size={18} className="text-ok" aria-label="Correct" />}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 rounded-lg bg-marker/40 px-3 py-2 text-sm">Mitochondria carry out cellular respiration, which is where most ATP is made.</p>
    </div>
  );
}

export default function Home() {
  const features = [
    { icon: Dumbbell, title: "Practice", text: "Work through questions by chapter or subject and see the explanation after every answer." },
    { icon: ClipboardCheck, title: "Sit exams", text: "Timed examinations with automatic grading for objective questions and teacher feedback on written ones." },
    { icon: TrendingUp, title: "See where you stand", text: "Track scores by subject and chapter, and find the topics that need another look." },
  ];
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">Practice the questions. Sit the exam. Know where you stand.</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">An online exam training platform for students in Grades 9 to 12, built around your grade, your stream and your subjects.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button to="/register">Create your account</Button>
            <Button to="/login" variant="secondary">Log in</Button>
          </div>
        </div>
        <SampleQuestion />
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="text-ink" aria-hidden />
              <h2 className="mt-3 text-xl font-bold">{title}</h2>
              <p className="mt-1 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="streams" className="mx-auto max-w-6xl px-4 py-12 scroll-mt-20">
        <h2 className="text-3xl font-bold">Grades and streams</h2>
        <p className="mt-2 max-w-prose text-muted">Grades 9 and 10 share one set of subjects. From Grade 11, students follow the Social Science or Natural Science stream.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {academicsPreview.map((g) => (
            <div key={g.tag} className="rounded-xl border border-line bg-white p-5">
              <h3 className="text-lg font-bold">{g.title}</h3>
              <div className="mt-1 flex items-center gap-2"><Badge>{g.tag}</Badge><span className="text-sm text-muted">{g.subjects.length} subjects</span></div>
              <ul className="mt-3 space-y-1 text-sm">
                {g.subjects.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="border-t border-line bg-white scroll-mt-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">About the platform</h2>
            <p className="mt-2 text-muted">Teachers and administrators manage subjects, chapters, question banks and PDF materials. Students get a clear path from first practice question to final exam, with their academic history kept from Grade 9 through Grade 12.</p>
          </div>
          <div id="contact" className="scroll-mt-20">
            <h2 className="text-3xl font-bold">Contact</h2>
            <p className="mt-2 text-muted">Contact details for your school will appear here. Replace this text with the school's email, phone number and address.</p>
          </div>
        </div>
      </section>
    </>
  );
          }
