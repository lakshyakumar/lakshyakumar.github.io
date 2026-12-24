// Single source of truth for links and contact details used across the site.
export const SITE = {
  name: 'Lakshya Kumar',
  title: 'Lakshya Kumar: scaling and production-readiness for backend systems',
  description:
    'Engineering leader and hands-on backend engineer. I get called in when a system has to scale, or has to be audited before it goes to production. Payments, AI and Web3, 8 years.',
  email: 'lklsquare@gmail.com',
  location: 'Bengaluru, India',
  github: 'https://github.com/lakshyakumar',
  linkedin: 'https://linkedin.com/in/lakshya-kumar-52735737',
  medium: 'https://medium.com/@lklsquare',
  cv: 'Lakshya_Kumar.pdf',
}

/** Prefix a site-relative path with the configured base, e.g. url('blog/') → /lakshyakumar/blog/ */
export function url(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}/${path.replace(/^\//, '')}`
}
