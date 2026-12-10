import type { Metadata } from "next";
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {business as b} from './lib/business';
import "./globals.css";
const hasLogo=existsSync(join(process.cwd(),'public/images/pressly-logo.png'));
export const metadata: Metadata = {
  metadataBase: new URL(b.website),
  title: {default: 'Pressly Laundry | Washing & Ironing in Abuja', template: '%s | Pressly Laundry'},
  description: 'Washing and ironing in Abuja, Nigeria. Free scheduled pickup and delivery. Contact Pressly Laundry in Galadimawa District.',
  openGraph: {title: 'Pressly Laundry', description: 'Washing and ironing with free scheduled pickup and delivery across Abuja.', url: b.website, siteName: b.name, locale: 'en_NG', type: 'website', ...(hasLogo?{images:['/images/pressly-logo.png']}:{})},
  ...(hasLogo?{icons:{icon:'/images/pressly-logo.png',apple:'/images/pressly-logo.png'}}:{}),
};
const structuredData={'@context':'https://schema.org','@type':'LocalBusiness',name:b.name,url:b.website,telephone:'+2348163600694',email:b.email,address:{'@type':'PostalAddress',streetAddress:'No. 4 Lemon Close, Lavisa Court Estate, Galadimawa District',addressLocality:'Abuja',addressCountry:'NG'},areaServed:'Abuja, Nigeria',sameAs:[b.instagram,'https://www.presslylaundry.com'],openingHoursSpecification:[{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],opens:'08:00',closes:'17:00'}]};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en-NG"><body><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData)}}/>{children}</body></html>}
