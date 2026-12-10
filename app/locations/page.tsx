import Link from "next/link";
import { ArrowRight, Check, MapPin, Store, Truck } from "lucide-react";
import { PublicLayout, publicStyles as s } from "../components/PublicLayout";
import { ContactHelpCard } from "../components/ContactHelpCard";
import { business as b } from "../lib/business";

export default function Locations() {
  return (
    <PublicLayout>
      <section className={`${s.pageHero} ${s.container}`}>
        <span className={s.eyebrow}>VISIT US IN ABUJA</span>
        <h1>Our Galadimawa store &amp; Abuja coverage.</h1>
        <p>
          Drop off your laundry in person at our Galadimawa District store, or schedule complimentary door-to-door pickup
          and delivery across Abuja.
        </p>
      </section>
      <section className={`${s.section} ${s.sectionBlue}`}>
        <div className={`${s.container} ${s.splitLayout}`}>
          <article className={s.card}>
            <div className={s.storeImage} role="img" aria-label="Pressly Laundry garment care station" />
            <h3>Pressly Laundry — Galadimawa Flagship</h3>
            <p>{b.address}</p>
            <ul className={s.featureList}>
              <li>
                <Store size={16} />
                <span>Walk-in drop-off &amp; collection Monday–Saturday, 8:00 AM–5:00 PM</span>
              </li>
              <li>
                <Truck size={16} />
                <span>Free scheduled pickup &amp; delivery across Abuja neighbourhoods</span>
              </li>
              <li>
                <MapPin size={16} />
                <span>Easy access inside Lavisa Court Estate, Galadimawa District</span>
              </li>
              <li>
                <Check size={16} />
                <span>Order progress tracked online in your customer account</span>
              </li>
            </ul>
            <div className={s.actions} style={{ marginTop: 10 }}>
              <Link href="/book-a-pickup" className={s.primary}>
                Book a Pickup or Drop-off <ArrowRight size={16} />
              </Link>
              <Link href="/contact" className={s.secondary}>
                Message Our Team
              </Link>
            </div>
          </article>
          <ContactHelpCard />
        </div>
      </section>
    </PublicLayout>
  );
}
