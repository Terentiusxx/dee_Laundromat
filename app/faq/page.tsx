import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { PublicLayout, publicStyles as s } from "../components/PublicLayout";

const faqs = [
  [
    "What services does Pressly Laundry offer?",
    "We provide professional washing (priced per kg) and crisp steam ironing (priced per item) for everyday clothes, office wear, and household garments across Abuja.",
  ],
  [
    "How much does pickup and delivery cost?",
    "Scheduled pickup and return delivery across Abuja are completely free (₦0). Simply select your preferred pickup and return windows when booking.",
  ],
  [
    "What are your operating hours and pickup windows?",
    "We are open Monday–Saturday from 8:00 AM to 5:00 PM (WAT), and closed on Sundays. You can book convenient time windows throughout our operating hours.",
  ],
  [
    "How are my laundry charges calculated?",
    "You'll see an instant estimate in Nigerian naira while booking. Final garment weight and item counts are verified at collection so you only pay for what we clean.",
  ],
  [
    "How do I pay for my order?",
    "Pay conveniently via bank transfer or cash on pickup or delivery. Online card and instant transfer checkout are coming soon.",
  ],
  [
    "Can I choose when my clean laundry is returned?",
    "Yes. During booking you choose both your pickup window and your preferred return delivery date and time window (Monday–Saturday).",
  ],
  [
    "How do I track my laundry order?",
    "Sign in to your account and open My Orders to follow every stage from collection and cleaning to delivery. You can also message our team directly through Support.",
  ],
];

export default function FAQ() {
  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>HELP CENTER</span>
        <h1>Frequently asked questions.</h1>
        <p>Clear answers about pickups, pricing, turnaround scheduling, and garment care with Pressly Laundry.</p>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={s.container} style={{ maxWidth: 880 }}>
          <div className={s.faqList}>
            {faqs.map(([q, a]) => (
              <details className={s.faq} key={q}>
                <summary>
                  <span>{q}</span>
                  <ChevronDown size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <div className={s.actions} style={{ justifyContent: "center", marginTop: 34 }}>
            <Link className={s.primary} href="/book-a-pickup">
              Book a Pickup <ArrowRight size={16} />
            </Link>
            <Link className={s.secondary} href="/contact">
              Still have questions? Contact us
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
