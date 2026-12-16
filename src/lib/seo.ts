export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://annlights.com'
).replace(/\/+$/, '');

export function getPageAlternates(locale: string, pathname: string = '') {
  const cleanPath = pathname
    ? pathname.startsWith('/')
      ? pathname
      : `/${pathname}`
    : '';

  return {
    canonical: `${SITE_URL}/${locale}${cleanPath}`,
    languages: {
      he: `${SITE_URL}/he${cleanPath}`,
      en: `${SITE_URL}/en${cleanPath}`,
      'x-default': `${SITE_URL}/he${cleanPath}`,
    },
  };
}
