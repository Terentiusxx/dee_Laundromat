import {business as b} from '../lib/business';
export function BusinessContact(){return <address style={{fontStyle:'normal',lineHeight:1.7,overflowWrap:'anywhere'}}>
  <p>{b.address}</p><p><a href={b.phoneHref}>{b.phone}</a><br/>
  <a href={`mailto:${b.email}`}>{b.email}</a><br/><a href={`mailto:${b.additionalEmail}`}>{b.additionalEmail}</a></p>
  <p>{b.hours}</p><a href={b.instagram}>@pressly_laundry</a><br/><a href={b.website}>presslylaundry.com</a>
</address>}
