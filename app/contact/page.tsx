"use client";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { PublicLayout, publicStyles as s } from "../components/PublicLayout";
import { ContactHelpCard } from "../components/ContactHelpCard";
import { send } from "../lib/api";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [notice, setNotice] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("category") === "corporate") {
      setCategory("corporate");
    }
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    setIsError(false);
    setBusy(true);
    try {
      await send("/inquiries", "POST", { name, email, category, message });
      setNotice("Thanks for reaching out — our Abuja team has received your message and will follow up shortly.");
      setMessage("");
    } catch (e) {
      setIsError(true);
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>CONTACT PRESSLY</span>
        <h1>How can we help?</h1>
        <p>
          Have a question about pickups, garment care, or recurring business laundry in Abuja? Send us a message or
          reach our team directly.
        </p>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={`${s.container} ${s.splitLayout}`}>
          <div className={s.formCard}>
            <form className={s.form} onSubmit={submit}>
              <label>
                Your name
                <input required placeholder="Enter your full name" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label>
                Email address
                <input
                  required
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Inquiry type
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="general">General enquiry</option>
                  <option value="corporate">Corporate / recurring laundry</option>
                </select>
              </label>
              <label>
                Message
                <textarea
                  required
                  minLength={10}
                  placeholder="Tell us how we can help with your laundry…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
              <div>
                <button className={s.primary} disabled={busy}>
                  {busy ? "Sending…" : "Send Inquiry"} <ArrowRight size={16} />
                </button>
              </div>
              {notice && (
                <p role="status" className={isError ? s.error : s.statusOk}>
                  {notice}
                </p>
              )}
            </form>
          </div>
          <ContactHelpCard />
        </div>
      </section>
    </PublicLayout>
  );
}
