import { business as b } from '../lib/business';
import s from './public.module.css';

export function BusinessContact() {
  return (
    <address className={s.contactBlock}>
      <p>{b.address}</p>
      <div className={s.contactLinks}>
        <a href={b.phoneHref}>{b.phone}</a>
        <a href={`mailto:${b.email}`}>{b.email}</a>
        <a href={`mailto:${b.additionalEmail}`}>{b.additionalEmail}</a>
      </div>
      <p>{b.hours}</p>
    </address>
  );
}
