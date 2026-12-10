"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock3, ShieldCheck, Truck } from "lucide-react";
import { PublicLayout, publicStyles as s } from "../components/PublicLayout";
import { api, type Service, money } from "../lib/api";

const SERVICE_HIGHLIGHTS: Record<string, { image: string; bullets: string[] }> = {
  wash: {
    image: "/images/home-everyday.webp",
    bullets: [
      "Sorted by colour and fabric care instructions",
      "Gentle detergents with fresh, hygienic drying",
      "Neatly folded and packaged ready to put away",
    ],
  },
  iron: {
    image: "/images/order-3.webp",
    bullets: [
      "Crisp steam pressing for shirts, trousers, and native wear",
      "Careful temperature control for delicate fabrics",
      "Returned neatly folded or ready to hang",
    ],
  },
};

export default function ServicesPage() {
  const [list, setList] = useState<Service[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Service[]>("/services")
      .then(setList)
      .catch((e) => setError((e as Error).message));
  }, []);

  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>SERVICES &amp; PRICING</span>
        <h1>Care for every kind of laundry.</h1>
        <p>
          Transparent Nigerian naira pricing for washing and ironing in Abuja, with complimentary scheduled pickup and
          delivery right to your doorstep.
        </p>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={s.container}>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <div className={s.grid2}>
            {list.map((item) => {
              const meta = SERVICE_HIGHLIGHTS[item.id] ?? {
                image: item.image || "/images/order-1.webp",
                bullets: ["Carefully processed by our Abuja team", "Tracked end-to-end in My Orders"],
              };
              return (
                <article className={s.card} key={item.id}>
                  <div className={s.serviceMedia}>
                    <img src={meta.image} alt={item.name} />
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <div className={s.priceBadge}>
                    {item.rate === null ? "Custom quote" : money(item.rate)}
                    {item.rate !== null && <span>/ {item.unit}</span>}
                  </div>
                  <ul className={s.featureList}>
                    {meta.bullets.map((b) => (
                      <li key={b}>
                        <Check size={16} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <div style={{ marginTop: "auto" }}>
                    <Link className={s.primary} href="/book-a-pickup">
                      Book {item.name} <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          <div className={s.perkStrip}>
            <div className={s.perkCard}>
              <span className={s.perkIcon}>
                <Truck size={20} />
              </span>
              <div>
                <strong>Free Abuja Pickup &amp; Delivery</strong>
                <p>Zero delivery fee on scheduled pickups and returns across Abuja.</p>
              </div>
            </div>
            <div className={s.perkCard}>
              <span className={s.perkIcon}>
                <Clock3 size={20} />
              </span>
              <div>
                <strong>Flexible Mon–Sat Windows</strong>
                <p>Choose convenient 2-hour windows between 8:00 AM and 5:00 PM WAT.</p>
              </div>
            </div>
            <div className={s.perkCard}>
              <span className={s.perkIcon}>
                <ShieldCheck size={20} />
              </span>
              <div>
                <strong>Pay on Pickup or Delivery</strong>
                <p>Final weight and garment count are verified at collection before payment.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
