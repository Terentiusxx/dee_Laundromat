import { BrandLogo } from './BrandLogo';
import { BusinessContact } from './BusinessContact';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './public.module.css';

export { styles as publicStyles };

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo} aria-label="Pressly Laundry home">
          <BrandLogo />
        </Link>
        <nav className={styles.links} aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services &amp; Pricing</Link>
          <Link href="/how-it-works">How It Works</Link>
          <Link href="/about">About</Link>
          <Link href="/locations">Locations</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/login">Log in</Link>
          <Link className={styles.primary} href="/book-a-pickup">
            Book a Pickup
          </Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div>
            <BrandLogo darkBackground />
            <p style={{ marginTop: 14, maxWidth: 300 }}>
              Thoughtful laundry and garment care in Abuja, with free scheduled pickup &amp; delivery and in-store drop-off.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <Link className={styles.footerColLink} href="/services">Services &amp; Pricing</Link>
            <Link className={styles.footerColLink} href="/how-it-works">How It Works</Link>
            <Link className={styles.footerColLink} href="/about">About Us</Link>
            <Link className={styles.footerColLink} href="/corporate">Business Services</Link>
          </div>
          <div>
            <h3>Help</h3>
            <Link className={styles.footerColLink} href="/contact">Contact Us</Link>
            <Link className={styles.footerColLink} href="/locations">Store Location</Link>
            <Link className={styles.footerColLink} href="/faq">FAQ</Link>
            <Link className={styles.footerColLink} href="/privacy">Privacy Policy</Link>
            <Link className={styles.footerColLink} href="/terms">Terms of Service</Link>
          </div>
          <div>
            <h3>Visit &amp; Contact</h3>
            <BusinessContact />
          </div>
        </div>
        <small>© {new Date().getFullYear()} Pressly Laundry · Galadimawa District, Abuja, Nigeria.</small>
      </footer>
    </div>
  );
}
