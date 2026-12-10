export const business = {
  name: 'Pressly Laundry',
  address: 'No. 4 Lemon Close, Lavisa Court Estate, Galadimawa District, Abuja, Nigeria',
  phone: '08163600694',
  phoneHref: 'tel:+2348163600694',
  email: 'admin@presslylaundry.com',
  additionalEmail: 'info@presslylaundry.com',
  instagram: 'https://www.instagram.com/pressly_laundry/',
  website: 'https://presslylaundry.com',
  hours: 'Monday–Saturday, 8:00 AM–5:00 PM. Sunday closed.',
};
export function money(amount: number, currency = 'NGN') {
  return new Intl.NumberFormat('en-NG', {style: 'currency', currency}).format(amount);
}
