import { prisma } from '@/lib/prisma';
import { getTranslations } from 'next-intl/server';
import { Tinos, Playfair_Display, Assistant } from 'next/font/google';
import Footer from '@/components/Footer';
import AboutSection from '@/components/AboutSection';
import ScrollIndicator from '@/components/ScrollIndicator';
import { Link } from '@/i18n/routing';
import HomeHero from '@/components/HomeHero';
import HomeSecond from '@/components/HomeSecond';
import { SITE_URL, getPageAlternates } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<import('next').Metadata> {
  const { locale } = await params;
  let defaultOgImage = '/favicon.ico';
  const baseUrl = SITE_URL;
  
  try {
    const setting = await prisma.siteSetting.findUnique({ where: { key: 'homepage_wallpaper' }});
    if (setting?.value) {
      let ogImage = setting.value;
      if (ogImage.includes('cloudinary.com') && ogImage.includes('/upload/')) {
        defaultOgImage = ogImage.replace('/upload/', '/upload/c_scale,w_1200,q_auto/');
      } else if (ogImage.startsWith('http')) {
        defaultOgImage = ogImage;
      } else {
        defaultOgImage = `${baseUrl}${ogImage}`;
      }
    }
  } catch(e) {}

  const pageTitle =
    locale === 'he'
      ? 'Ann Light | תאורה אדריכלית ועיצוב תאורה'
      : 'Ann Light | Architectural Lighting & Design Studio';
  const pageDescription =
    locale === 'he'
      ? 'Ann Light — סטודיו לתאורה אדריכלית ועיצוב תאורה בישראל. גופי תאורה מעוצבים, מערכות מגנט, פרופילי תאורה וליווי מקצועי לאדריכלים ומעצבי פנים.'
      : 'Ann Light is an architectural lighting and design studio in Israel offering curated decorative fixtures, magnetic tracks, LED profiles, and expert lighting consultation.';

  return {
    title: { absolute: pageTitle },
    description: pageDescription,
    alternates: getPageAlternates(locale),
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url: `${baseUrl}/${locale}`,
      siteName: 'Ann Light',
      images: [ { url: defaultOgImage, width: 1200, height: 630, alt: 'Ann Light' } ],
      locale: locale === 'he' ? 'he_IL' : 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDescription,
      images: [defaultOgImage],
    }
  };
}

const tinosFont = Tinos({ weight: ['400', '700'], subsets: ['hebrew', 'latin'] });
const playfairFont = Playfair_Display({ weight: ['400', '700'], subsets: ['latin'] });
const assistantFont = Assistant({ weight: ['200', '300', '400'], subsets: ['hebrew', 'latin'] });

export default async function HomePage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations('Hero');
  const tNav = await getTranslations('Navigation');

  let dict: Record<string, string> = {};
  try {
    const settings = await prisma.siteSetting.findMany();
    dict = settings.reduce((acc, cur) => { acc[cur.key] = cur.value; return acc; }, {} as Record<string, string>);
  } catch (e) { }

  const titleKey = `hero_title_${locale}`;
  const subtitleKey = `hero_subtitle_${locale}`;

  const finalTitle = dict[titleKey] || t('title');
  const finalSubtitle = dict[subtitleKey] || t('subtitle');

  const aboutTitleKey = `about_title_${locale}`;
  const aboutTextKey = `about_text_${locale}`;
  const aboutTitle = dict[aboutTitleKey];
  const aboutText = dict[aboutTextKey];

  const secondTitleKey = `second_title_${locale}`;
  const secondTextKey = `second_text_${locale}`;

  let secondTitle = dict[secondTitleKey];
  let secondText = dict[secondTextKey];

  if (!secondTitle) {
    secondTitle = locale === 'he'
      ? 'חוויה חדשה של תאורה'
      : 'A New Lighting Experience';
  }
  if (!secondText) {
    secondText = locale === 'he'
      ? 'ברוכים הבאים לעולם של עיצוב, איכות ואור שלא הכרתם\nכל פריט נבחר בקפידה כדי להאיר את הבית שלכם בסטייל ייחודי'
      : "Welcome to a world of design, quality and light you haven't known.\nEvery item is carefully selected to illuminate your home with a unique style.";
  }

  const wallpaperUrl = dict['homepage_wallpaper'];
  const wallpaperUrl2 = dict['homepage_wallpaper_2'];
  const wallpaperUrl3 = dict['homepage_wallpaper_3'];

  const dynamicFont = locale === 'he' ? { fontFamily: '"Oron Tavnit", "Oron", system-ui, sans-serif' } : undefined;

  return (
    <main className="w-full h-[100svh] overflow-y-scroll overflow-x-hidden snap-y snap-mandatory no-scrollbar scroll-smooth" style={dynamicFont}>
      <HomeHero 
        title={finalTitle} 
        subtitle={finalSubtitle} 
        wallpaperUrl={wallpaperUrl} 
        locale={locale} 
        assistantFontClassName={assistantFont.className} 
      />

      <HomeSecond 
        secondTitle={secondTitle} 
        secondText={secondText} 
        wallpaperUrl2={wallpaperUrl2} 
        locale={locale} 
        assistantFontClassName={assistantFont.className} 
        btnText={tNav('projects')}
      />

      {/* Third Parallax Section & Animated About Text */}
      <AboutSection
        aboutTitle={aboutTitle}
        aboutText={aboutText}
        wallpaperUrl2={wallpaperUrl3}
        locale={locale}
        assistantFontClassName={assistantFont.className}
      />

      <section
        className="w-full snap-start snap-always mt-auto relative z-20"
      >
        {(wallpaperUrl3 || wallpaperUrl2 || wallpaperUrl) && (
          <img src={wallpaperUrl3 || wallpaperUrl2 || wallpaperUrl} alt="Footer Wallpaper" className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0" />
        )}
        {/* Match the bg-black/40 of the previous section and smoothly fade it darker */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/70 z-0 pointer-events-none" />

        {/* Fade in the backdrop blur smoothly at the top seam */}
        <div className="absolute inset-0 bg-background/0 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,transparent,black_150px)] pointer-events-none z-0" />

        <div className="relative z-10 w-full h-full">
          <Footer />
        </div>
      </section>
    </main>
  );
}
