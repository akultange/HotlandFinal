// The answer to the 18+ question (AgeGate.astro): a cookie kept for a year from the last visit, so that a guest who has answered is not
// asked again. Where the browser keeps no cookies, the answer is good for this visit.
const COOKIE = 'hotland_18';
const YEAR = 365 * 24 * 60 * 60;

export function answered() {
  if (document.cookie.split('; ').includes(`${COOKIE}=yes`)) return true;
  try {
    return Boolean(sessionStorage.getItem('age_ok'));
  } catch {
    return false;
  }
}

/** Kept, or kept for longer: Safari gives a cookie set by a page a week, so every visit begins the count again. */
export function keep() {
  const safe = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE}=yes; Path=/; Max-Age=${YEAR}; SameSite=Lax${safe}`;
  try {
    sessionStorage.setItem('age_ok', '1');
  } catch {
    /* the cookie is enough */
  }
}
