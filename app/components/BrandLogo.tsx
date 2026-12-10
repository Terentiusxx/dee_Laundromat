"use client";
import {useState} from 'react';
export function BrandLogo({darkBackground=false}:{darkBackground?:boolean}) {
  const [missing, setMissing] = useState(false);
  return missing ? <strong className="pressly-wordmark">Pressly Laundry</strong> :
    <span className="pressly-logo-frame"><img className="pressly-logo" src={darkBackground?"/images/Pressly-logo-white.png":"/images/pressly-logo.png"} alt="Pressly Laundry" onError={()=>setMissing(true)}/></span>;
}
