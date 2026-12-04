import type React from 'react';
import type { BloodGroupType } from '../types';

export const SITE_URL = 'https://findblood.frozenn.in';

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const VALID_BLOOD_GROUPS: readonly BloodGroupType[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

export interface RouteSeoConfig {
  path: string;
  title: string;
  description: string;
  robots: string;
}

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoConfig> = {
  landing: {
    path: '/',
    title: 'FindBlood | Save Lives - Tamil Nadu Blood Availability Platform',
    description:
      'Find available blood donors, blood banks, and verified hospital blood inventory across all 38 districts of Tamil Nadu in real time.',
    robots: DEFAULT_ROBOTS,
  },
  'find-blood': {
    path: '/find-blood',
    title: 'Find Available Blood Donors & Blood Banks in Tamil Nadu | FindBlood',
    description:
      'Search compatible blood donors, blood banks, and verified hospital blood stock across Salem, Chennai, Coimbatore, Madurai, and all 38 Tamil Nadu districts.',
    robots: DEFAULT_ROBOTS,
  },
  'create-request': {
    path: '/request-blood',
    title: 'Request Blood & Emergency Dispatch | FindBlood Tamil Nadu',
    description:
      'Post an urgent or emergency blood request across Tamil Nadu to alert nearby compatible blood donors and track live donor responses.',
    robots: DEFAULT_ROBOTS,
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy | FindBlood Tamil Nadu',
    description:
      'Learn how FindBlood protects donor privacy, masks public contact details, and restricts personal data with Row Level Security.',
    robots: 'index, follow',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Service & Medical Disclaimer | FindBlood Tamil Nadu',
    description:
      'Terms of service and medical safety disclaimer for the FindBlood Tamil Nadu voluntary blood donor coordination platform.',
    robots: 'index, follow',
  },
  'donor-dashboard': {
    path: '/donor-dashboard',
    title: 'Donor Dashboard | FindBlood Tamil Nadu',
    description:
      'Manage blood donor availability status, respond to blood requests, and track donation history on FindBlood.',
    robots: 'noindex, nofollow',
  },
  'seeker-dashboard': {
    path: '/seeker-dashboard',
    title: 'Seeker Dashboard | FindBlood Tamil Nadu',
    description:
      'Track active blood requests and donor connection responses in your FindBlood seeker workspace.',
    robots: 'noindex, nofollow',
  },
  'hospital-dashboard': {
    path: '/hospital-dashboard',
    title: 'Hospital & Blood Bank Dashboard | FindBlood Tamil Nadu',
    description:
      'Update verified hospital blood stock levels and coordinate emergency blood availability on FindBlood.',
    robots: 'noindex, nofollow',
  },
  'admin-dashboard': {
    path: '/admin-dashboard',
    title: 'Admin Console | FindBlood Tamil Nadu',
    description: 'Platform verification and moderation console for FindBlood Tamil Nadu.',
    robots: 'noindex, nofollow',
  },
};

function normalizeBloodGroup(raw: string | null): BloodGroupType | undefined {
  if (!raw) return undefined;
  // Query strings sent unencoded turn "+" into a space ("O " -> "O+")
  const normalized = raw.trim().replace(/\s$/, '+').toUpperCase();
  return VALID_BLOOD_GROUPS.find((bg) => bg === normalized);
}

export function parseLocationToRoute(
  pathname: string,
  search: string
): { view: string; params: Record<string, unknown> } {
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname || '/';
  const matchedEntry = Object.entries(ROUTE_SEO_CONFIG).find(
    ([, cfg]) => cfg.path === cleanPath
  );
  const view = matchedEntry ? matchedEntry[0] : 'landing';
  const params: Record<string, unknown> = {};
  const query = new URLSearchParams(search);

  if (view === 'find-blood') {
    const group = normalizeBloodGroup(query.get('group'));
    if (group) params.bloodGroup = group;
  } else if (view === 'create-request') {
    const emergency = query.get('emergency');
    if (emergency === '1' || emergency === 'true') params.emergency = true;
  }

  return { view, params };
}

export function getRouteHref(view: string, params?: Record<string, unknown>): string {
  const config = ROUTE_SEO_CONFIG[view] ?? ROUTE_SEO_CONFIG.landing;
  const search = new URLSearchParams();

  if (view === 'find-blood' && typeof params?.bloodGroup === 'string') {
    const group = normalizeBloodGroup(params.bloodGroup);
    if (group) search.set('group', group);
  } else if (view === 'create-request' && params?.emergency) {
    search.set('emergency', '1');
  }

  const queryString = search.toString();
  return queryString ? `${config.path}?${queryString}` : config.path;
}

export function createSpaLinkHandler(
  view: string,
  onNavigate: (view: string, params?: Record<string, unknown>) => void,
  params?: Record<string, unknown>,
  onAfterClick?: () => void
): (e: React.MouseEvent<HTMLAnchorElement>) => void {
  return (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    onNavigate(view, params);
    onAfterClick?.();
  };
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${selectorAttr}="${attrValue}"]`
  );
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyDocumentSeo(
  view: string,
  params?: Record<string, unknown>
): void {
  const config = ROUTE_SEO_CONFIG[view] ?? ROUTE_SEO_CONFIG.landing;
  let title = config.title;
  let description = config.description;

  if (view === 'find-blood' && typeof params?.bloodGroup === 'string') {
    const group = normalizeBloodGroup(params.bloodGroup);
    if (group) {
      title = `Find ${group} Blood Donors & Blood Banks in Tamil Nadu | FindBlood`;
      description = `Search compatible ${group} blood donors, blood banks, and live hospital inventory across all 38 districts of Tamil Nadu.`;
    }
  } else if (view === 'create-request' && params?.emergency) {
    title = 'Emergency Blood Request Dispatch | FindBlood Tamil Nadu';
  }

  const canonicalUrl = `${SITE_URL}${config.path}`;

  document.title = title;
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'robots', config.robots);
  upsertCanonicalLink(canonicalUrl);

  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', canonicalUrl);

  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:url', canonicalUrl);
}
