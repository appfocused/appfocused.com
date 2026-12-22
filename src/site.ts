export const site = {
  name: 'Appfocused',
  description:
    'Appfocused is an AI consultancy in London. We help small and medium-sized businesses choose where AI is worth using, redesign how the work gets done, and build the systems that run it.',
  legalName: 'Appfocused Limited',
  companyNumber: '10477647',
  vatNumber: '264967246',
  email: 'info@appfocused.com',
  phone: { label: '+44 (0) 207 459 4381', href: 'tel:+442074594381' },
  address: {
    lines: ['Unit C, Toronto House', 'Surrey Quays Road'],
    city: 'London',
    postcode: 'SE16 7AJ'
  }
};

export const addressLines = [
  ...site.address.lines,
  `${site.address.city} ${site.address.postcode}`
];

// Main menu. Contact goes to the band at the bottom of the current page.
export const menu = [
  { label: 'Services', href: '/services/' },
  { label: 'Projects', href: '/projects/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '#contact' }
];

// Switches WebMCP on in Chrome for this site (see scripts/agent-tools.ts).
// Not a secret: Chrome only accepts it on www.appfocused.com. Expires 25 May 2027;
// renew it at https://developer.chrome.com/origintrials/
export const webMcpToken =
  'AoNzVLUdECHegjG2pdGJHHv4amAXhuPG+N9YDFXbhHgkAK/hvqd5LxXrzkcDH641f/70SQfSlny+9xRW2S5PJA4AAABSeyJvcmlnaW4iOiJodHRwczovL3d3dy5hcHBmb2N1c2VkLmNvbTo0NDMiLCJmZWF0dXJlIjoiV2ViTUNQIiwiZXhwaXJ5IjoxODExMjAzMjAwfQ==';
