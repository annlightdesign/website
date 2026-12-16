import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';
import { routing } from '@/i18n/routing';
import { generateSlug } from '@/lib/slugs';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const locales = routing.locales;

  // Actual static routes (removed nonexistent /about which caused 404s)
  const staticRoutes = [
    '',
    '/projects',
    '/catalog',
    '/architects',
    '/brands',
    '/contact',
    '/privacy',
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];
  const seenUrls = new Set<string>();

  const addLocalizedRoute = (
    path: string,
    options: {
      lastModified?: Date;
      changeFrequency?: MetadataRoute.Sitemap[number]['changeFrequency'];
      priority?: number;
    }
  ) => {
    const languages = Object.fromEntries(
      locales.map((loc) => [loc, `${baseUrl}/${loc}${path}`])
    );

    locales.forEach((locale) => {
      const url = `${baseUrl}/${locale}${path}`;
      if (seenUrls.has(url)) return;
      seenUrls.add(url);
      sitemapEntries.push({
        url,
        lastModified: options.lastModified ?? new Date(),
        changeFrequency: options.changeFrequency,
        priority: options.priority,
        alternates: { languages },
      });
    });
  };

  // Static routes
  staticRoutes.forEach((route) => {
    addLocalizedRoute(route, {
      changeFrequency: 'weekly',
      priority: route === '' ? 1 : 0.8,
    });
  });

  // Dynamic project routes
  try {
    const projects = await prisma.project.findMany({
      select: {
        id: true,
        title: true,
        createdAt: true,
      },
    });

    projects.forEach((project) => {
      const slug = generateSlug(project.title);
      if (!slug) return;
      addLocalizedRoute(`/projects/${slug}`, {
        lastModified: project.createdAt,
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    });
  } catch (error) {
    console.error('Error fetching projects for sitemap:', error);
  }

  // Dynamic catalog categories, subcategories, and products
  try {
    const topCategories = await prisma.category.findMany({
      where: { enabled: true, parentId: null },
      include: {
        products: {
          select: { id: true, title: true, updatedAt: true },
        },
        children: {
          where: { enabled: true },
          include: {
            products: {
              select: { id: true, title: true, updatedAt: true },
            },
          },
        },
      },
    });

    topCategories.forEach((cat) => {
      const catSlug = generateSlug(cat.name);
      if (!catSlug) return;

      addLocalizedRoute(`/catalog/${catSlug}`, {
        changeFrequency: 'weekly',
        priority: 0.8,
      });

      if (cat.children.length > 0) {
        cat.children.forEach((child) => {
          const childSlug = generateSlug(child.name);
          if (!childSlug) return;

          addLocalizedRoute(`/catalog/${catSlug}/${childSlug}`, {
            changeFrequency: 'weekly',
            priority: 0.7,
          });

          child.products.forEach((product) => {
            const prodSlug = generateSlug(product.title);
            if (!prodSlug) return;
            addLocalizedRoute(`/catalog/${catSlug}/${childSlug}/${prodSlug}`, {
              lastModified: product.updatedAt,
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          });
        });
      } else {
        cat.products.forEach((product) => {
          const prodSlug = generateSlug(product.title);
          if (!prodSlug) return;
          addLocalizedRoute(`/catalog/${catSlug}/${prodSlug}`, {
            lastModified: product.updatedAt,
            changeFrequency: 'monthly',
            priority: 0.6,
          });
        });
      }
    });
  } catch (error) {
    console.error('Error fetching catalog for sitemap:', error);
  }

  return sitemapEntries;
}
