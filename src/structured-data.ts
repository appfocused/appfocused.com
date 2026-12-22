// Facts about the business for search engines, in the schema.org vocabulary.
// Everything here must also be true of, and visible on, the site itself.
// The email address is left out on purpose: see components/Email.astro.
import { serviceGroups } from './services';
import { site } from './site';

const origin = 'https://www.appfocused.com';
const organizationId = `${origin}/#organization`;
const [building, street] = site.address.lines;

// On every page, so that articles and services can refer to it by its @id
export const organization = {
  '@type': 'Organization',
  '@id': organizationId,
  name: site.name,
  legalName: site.legalName,
  url: `${origin}/`,
  logo: `${origin}/apple-icon-152x152.png`,
  description: site.description,
  foundingDate: '2016',
  telephone: site.phone.href.replace('tel:', ''),
  address: {
    '@type': 'PostalAddress',
    streetAddress: `${building}, ${street}`,
    addressLocality: site.address.city,
    postalCode: site.address.postcode,
    addressCountry: 'GB'
  },
  vatID: `GB${site.vatNumber}`,
  identifier: {
    '@type': 'PropertyValue',
    propertyID: 'Companies House company number',
    value: site.companyNumber
  },
  sameAs: ['https://github.com/appfocused']
};

export const website = {
  '@type': 'WebSite',
  '@id': `${origin}/#website`,
  name: site.name,
  url: `${origin}/`,
  publisher: { '@id': organizationId }
};

export const services = serviceGroups
  .flatMap((group) => group.services)
  .map(({ id, name, detail }) => ({
    '@type': 'Service',
    '@id': `${origin}/services/#${id}`,
    url: `${origin}/services/#${id}`,
    name,
    description: detail,
    provider: { '@id': organizationId },
    audience: {
      '@type': 'BusinessAudience',
      name: 'Small and medium-sized businesses'
    }
  }));
