"use client";
import {useState} from 'react';
export function BrandLogo() {
  const [missing, setMissing] = useState(false);
  return missing ? <strong className="pressly-wordmark">Pressly Laundry</strong> :
    <span className="pressly-logo-frame"><img className="pressly-logo" src="/images/pressly-logo.png" alt="Pressly Laundry" onError={()=>setMissing(true)}/></span>;
}
