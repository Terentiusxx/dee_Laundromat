import Link from 'next/link';
import {Phone, Mail, Clock3, MapPin, Instagram, ArrowUpRight, Headphones} from 'lucide-react';
import {business as b} from '../lib/business';
import s from './contact-help.module.css';

export function ContactHelpCard({compact=false}:{compact?:boolean}) {
  if(compact)return <section className={s.compact} aria-label="Booking help">
    <div className={s.compactHeading}><Headphones size={18}/><h3>Need a hand?</h3></div>
    <p>Our team can help with your pickup.</p>
    <div className={s.actions}><a href={b.phoneHref}><Phone size={14}/>Call us</a><Link href="/support">Message us<ArrowUpRight size={14}/></Link></div>
    <small>Mon–Sat · 8am–5pm</small>
  </section>;
  return <aside className={s.card} aria-labelledby="contact-help-title">
    <span className={s.eyebrow}>HERE TO HELP</span><h2 id="contact-help-title">Get in touch</h2>
    <p className={s.intro}>Prefer a call or email? Reach our team directly.</p>
    <div className={s.row}><span className={s.icon}><Phone size={18}/></span><div><span className={s.label}>Call us</span><a href={b.phoneHref}>{b.phone}</a></div></div>
    <div className={s.row}><span className={s.icon}><Mail size={18}/></span><div><span className={s.label}>Email us</span><a href={`mailto:${b.email}`}>{b.email}</a><a href={`mailto:${b.additionalEmail}`}>{b.additionalEmail}</a></div></div>
    <div className={s.divider}/>
    <div className={s.row}><span className={s.icon}><Clock3 size={18}/></span><div><span className={s.label}>Opening hours</span><p>Monday–Saturday<br/>8:00 AM–5:00 PM</p><small>Sunday closed</small></div></div>
    <div className={s.row}><span className={s.icon}><MapPin size={18}/></span><div><span className={s.label}>Find us in Abuja</span><p>{b.address}</p></div></div>
    <a className={s.social} href={b.instagram}><Instagram size={16}/>@pressly_laundry<ArrowUpRight size={15}/></a>
  </aside>;
}
