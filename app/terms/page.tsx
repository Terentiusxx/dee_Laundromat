import { PublicLayout, publicStyles as s } from "../components/PublicLayout";
import { business as b } from "../lib/business";

const sections = [
  {
    title: "1. Bookings & Scheduling",
    body: "Pickups, deliveries, and in-store drop-offs operate Monday–Saturday between 8:00 AM and 5:00 PM (WAT). Orders can be cancelled online from My Orders before collection.",
  },
  {
    title: "2. Pricing & Payment",
    body: "Estimated totals are displayed in Nigerian naira (NGN) during booking. Final garment weights and item counts are verified at collection. Payment is settled via bank transfer or cash on pickup or delivery.",
  },
  {
    title: "3. Garment Care",
    body: "Please empty all pockets before collection and note any delicate fabrics, loose trim, or specific stain instructions when placing your booking so our team can give your garments the right care.",
  },
  {
    title: "4. Support & Questions",
    body: `Need help with an order or have feedback on our service? Reach Pressly Laundry at ${b.email}, call ${b.phone}, or message us directly in Support.`,
  },
];

export default function TermsPage() {
  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>LEGAL</span>
        <h1>Terms of Service</h1>
        <p>Key terms governing bookings, garment care, and pickup &amp; delivery with Pressly Laundry.</p>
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
