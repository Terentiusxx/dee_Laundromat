import Link from "next/link";
import { ArrowRight, Building2, CalendarClock, Sparkles } from "lucide-react";
import { PublicLayout, publicStyles as s } from "../components/PublicLayout";

const sectors = [
  {
    icon: Building2,
    title: "Offices & Staff Uniforms",
    desc: "Scheduled weekly collection and crisp pressing for corporate teams, clinics, and front-of-house staff across Abuja.",
  },
  {
    icon: Sparkles,
    title: "Short-Lets & Hospitality",
    desc: "Reliable, hygienic turnaround for serviced apartments, boutique guesthouses, and hospitality linens.",
  },
  {
    icon: CalendarClock,
    title: "Dedicated Account Support",
    desc: "Custom pickup schedules, consolidated invoicing, and direct coordination with our Galadimawa operations team.",
  },
];

export default function Corporate() {
  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>PRESSLY FOR BUSINESS</span>
        <h1>Reliable garment care for your team and guests.</h1>
        <p>
          Partner with Pressly Laundry for recurring washing and ironing across Abuja, tailored to your schedule and
          volume.
        </p>
        <div className={s.actions}>
          <Link className={s.primary} href="/contact?category=corporate">
            Request a Business Quote <ArrowRight size={16} />
          </Link>
          <Link className={s.secondary} href="/services">
            View Standard Services
          </Link>
        </div>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={s.container}>
          <div className={s.grid3}>
            {sectors.map(({ icon: Icon, title, desc }) => (
              <article className={s.card} key={title}>
                <span className={s.perkIcon} style={{ marginBottom: 16 }}>
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
