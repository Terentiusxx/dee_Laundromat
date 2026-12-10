import { PublicLayout, publicStyles as s } from "../components/PublicLayout";
import { business as b } from "../lib/business";

const sections = [
  {
    title: "1. Information We Collect",
    body: "When you create a Pressly Laundry account or book a pickup, we collect your name, email address, phone number, pickup and delivery addresses, order preferences, and support messages so we can fulfil your laundry orders accurately.",
  },
  {
    title: "2. How We Use Your Information",
    body: "We use your details solely to coordinate collections and deliveries across Abuja, track your orders, respond to support messages, and keep you updated on your bookings. We never sell your personal information.",
  },
  {
    title: "3. Data Storage & Account Control",
    body: "You can update your profile, saved addresses, and communication preferences anytime from Account Settings, or permanently delete your account whenever you choose.",
  },
  {
    title: "4. Contact Us",
    body: `If you have any questions about how your data is handled, please contact Pressly Laundry at ${b.email} or call ${b.phone}.`,
  },
];

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>LEGAL</span>
        <h1>Privacy Policy</h1>
        <p>How Pressly Laundry collects, uses, and protects your personal information.</p>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={s.container}>
          <div className={s.policyStack}>
            {sections.map((sec) => (
              <article className={s.policyCard} key={sec.title}>
                <h2>{sec.title}</h2>
                <p>{sec.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
