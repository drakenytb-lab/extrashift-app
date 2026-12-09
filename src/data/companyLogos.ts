import type { ImageSourcePropType } from 'react-native';

/* eslint-disable @typescript-eslint/no-require-imports */
export const COMPANY_LOGOS = {
  thuisbezorgd: require('../../assets/logos/thuisbezorgd.png'),
  postnl: require('../../assets/logos/postnl.png'),
  id_logistics: require('../../assets/logos/id-logistics.png'),
  dp_world: require('../../assets/logos/dp-world.png'),
  mcdonalds: require('../../assets/logos/mcdonalds.png'),
  albert_heijn: require('../../assets/logos/albert-heijn.png'),
  dhl: require('../../assets/logos/dhl.png'),
  starbucks: require('../../assets/logos/starbucks.png'),
  van_der_valk: require('../../assets/logos/van-der-valk.png'),
  hema: require('../../assets/logos/hema.png'),
  csu: require('../../assets/logos/csu.png'),
  brainport: require('../../assets/logos/brainport.png'),
  bol: require('../../assets/logos/bol.png'),
  coolblue: require('../../assets/logos/coolblue.png'),
  xpo: require('../../assets/logos/xpo.png'),
  brabant_logistics: require('../../assets/logos/brabant-logistics.png'),
  extrashift: require('../../assets/brand-logo-plus.png'),
} as const satisfies Record<string, ImageSourcePropType>;
/* eslint-enable @typescript-eslint/no-require-imports */

export const COMPANY_LOGO_FILES = [
  'thuisbezorgd.png',
  'postnl.png',
  'id-logistics.png',
  'dp-world.png',
  'mcdonalds.png',
  'albert-heijn.png',
  'dhl.png',
  'starbucks.png',
  'van-der-valk.png',
  'hema.png',
  'csu.png',
  'brainport.png',
  'bol.png',
  'coolblue.png',
  'xpo.png',
  'brabant-logistics.png',
] as const;

const LOGO_MATCHERS: Array<[string, ImageSourcePropType]> = [
  ['thuisbezorgd', COMPANY_LOGOS.thuisbezorgd],
  ['postnl', COMPANY_LOGOS.postnl],
  ['id logistics', COMPANY_LOGOS.id_logistics],
  ['dp world', COMPANY_LOGOS.dp_world],
  ['mcdonald', COMPANY_LOGOS.mcdonalds],
  ['albert heijn', COMPANY_LOGOS.albert_heijn],
  ['dhl', COMPANY_LOGOS.dhl],
  ['starbucks', COMPANY_LOGOS.starbucks],
  ['van der valk', COMPANY_LOGOS.van_der_valk],
  ['hema', COMPANY_LOGOS.hema],
  ['csu', COMPANY_LOGOS.csu],
  ['brainport', COMPANY_LOGOS.brainport],
  ['bol.com', COMPANY_LOGOS.bol],
  ['coolblue', COMPANY_LOGOS.coolblue],
  ['xpo', COMPANY_LOGOS.xpo],
  ['brabant logistics', COMPANY_LOGOS.brabant_logistics],
  ['extrashift', COMPANY_LOGOS.extrashift],
];

export function getCompanyLogo(companyName: string): ImageSourcePropType | null {
  const normalized = companyName.trim().toLowerCase();
  if (!normalized) return null;
  for (const [needle, source] of LOGO_MATCHERS) {
    if (normalized.includes(needle)) {
      return source;
    }
  }
  return null;
}
