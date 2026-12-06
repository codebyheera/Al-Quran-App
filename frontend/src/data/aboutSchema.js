/**
 * data/aboutSchema.js — JSON-LD graph for /about.
 *
 * Shared by AboutPage.jsx (runtime <Helmet>) and scripts/prerender.js (static
 * HTML) so both emit the same structured data. Uses the same @ids as the Home
 * page graph (#organization, #founder, #website) so Google merges them into
 * one entity instead of seeing two different organizations/people.
 */

import { pageSeo } from './pageSeo.js';
const SITE = 'https://alquranhub.org';

// Brand profiles. Same URLs as data/socialLinks.jsx: that file holds JSX icons,
// which prerender.js (plain Node) can't import, so keep the two lists in sync.
const SOCIAL_PROFILE_URLS = [
  'https://www.instagram.com/alquranhub.official/',
  'https://www.linkedin.com/company/alquranhub/',
  'https://www.youtube.com/@alquranhuborg',
  'https://www.tiktok.com/@alquranhuborg',
  'https://www.pinterest.com/alquranhubofficial/',
  'https://www.reddit.com/r/AlQuranHub/',
];

export const FOUNDING_DATE = '2026-03-22';

// Last time the About page text or stats were changed. Shown on the page and
// used as the AboutPage's dateModified. Update it whenever you edit the page.
export const ABOUT_LAST_UPDATED = '2026-12-06';

// One founder profile for every page (About, Home, blog author card + Article
// schema), so Google sees the same person with the same name, title and bio.
export const FOUNDER = {
  name: 'Muhammad Subhan Naeem',
  jobTitle: 'Founder & Full-Stack Web Developer',
  bio: 'Full-stack web developer and founder of Al-Quran Hub, a free, ad-free Quran website for Muslims around the world.',
  image: 'https://avatars.githubusercontent.com/codebyheera',
  aboutPath: '/about',
};

export const FOUNDER_ID = `${SITE}/#founder`;
export const ORGANIZATION_ID = `${SITE}/#organization`;

// Full Person node. Pages that show the founder (Home, About) put this in their
// @graph; others (blog Article) can reference it with { '@id': FOUNDER_ID }.
export function buildFounderPerson() {
  return {
    '@type': 'Person',
    '@id': FOUNDER_ID,
    name: FOUNDER.name,
    jobTitle: FOUNDER.jobTitle,
    description: FOUNDER.bio,
    url: `${SITE}${FOUNDER.aboutPath}`,
    image: FOUNDER.image,
    sameAs: FOUNDER_PROFILES,
    worksFor: { '@id': ORGANIZATION_ID },
    knowsAbout: ['Web development', 'Full-stack development', 'React', 'Node.js'],
  };
}

// Organization node with logo: Article schema needs publisher.logo.
export const PUBLISHER = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Al-Quran Hub',
  url: `${SITE}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE}/android-chrome-512x512.png`,
    width: 512,
    height: 512,
  },
};

export const FOUNDER_PROFILES = [
  'https://github.com/codebyheera',
  'https://www.linkedin.com/in/codebysubhan/',
  'https://medium.com/@muhammadsubhan189345',
  'https://about.me/muhammadsubhannaeem',
];

export function buildAboutSchema() {
  const url = `${SITE}${pageSeo.about.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': `${url}#webpage`,
        url,
        name: pageSeo.about.title,
        description: pageSeo.about.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE}/#website` },
        about: { '@id': `${SITE}/#organization` },
        mainEntity: { '@id': `${SITE}/#organization` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        dateModified: ABOUT_LAST_UPDATED,
      },
      {
        ...PUBLISHER,
        description:
          'A free, ad-free, non-profit website to read and listen to the Holy Quran, built for Muslims around the world.',
        foundingDate: FOUNDING_DATE,
        founder: { '@id': FOUNDER_ID },
        sameAs: SOCIAL_PROFILE_URLS,
      },
      buildFounderPerson(),
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'About', item: url },
        ],
      },
    ],
  };
}
