import { brandConfig } from '../config/brand';

/**
 * Harmless demo identities for the local prototype.
 * There are no passwords. Sign-in uses the on-screen prototype code
 * (`brandConfig.prototypeSignInCode`). Emails are fake and not deliverable.
 */

export const DEMO_SIGN_IN_CODE = brandConfig.prototypeSignInCode;

export interface DemoWorkerAccount {
  email: string;
  /** When false, the first Apply asks for name, phone, ID/BSN, IBAN and skills. */
  profileReady: boolean;
  fullName: string;
  city: string;
  phone: string;
  iban: string;
  idVerified: boolean;
  certificates: string[];
}

export interface DemoCompanyAccount {
  email: string;
  companyName: string;
  city: string;
  address: string;
  kvkNumber: string;
}

export const TEST_WORKER_ACCOUNTS: DemoWorkerAccount[] = [
  {
    email: 'ana@demo.extrashift.app',
    profileReady: false,
    fullName: '',
    city: 'Rotterdam',
    phone: '',
    iban: '',
    idVerified: false,
    certificates: [],
  },
  {
    email: 'marc@demo.extrashift.app',
    profileReady: true,
    fullName: 'Marc Nowak',
    city: 'Tilburg',
    phone: '+31 6 0000 0002',
    iban: 'NL00DEMO0000000002',
    idVerified: true,
    certificates: ['S3 Safety Shoes', 'Driver License B'],
  },
];

export const TEST_COMPANY_ACCOUNTS: DemoCompanyAccount[] = [
  {
    email: 'planning@thuisbezorgd.demo',
    companyName: 'Thuisbezorgd.nl',
    city: 'Tilburg',
    address: 'Spoorlaan 348, Tilburg',
    kvkNumber: '00000001',
  },
  {
    email: 'planning@postnl.demo',
    companyName: 'PostNL',
    city: 'Utrecht',
    address: 'Magazijnweg 1, Utrecht',
    kvkNumber: '00000002',
  },
  {
    email: 'planning@idlogistics.demo',
    companyName: 'ID Logistics',
    city: 'Tilburg',
    address: 'Vossenberg 12, Tilburg',
    kvkNumber: '00000003',
  },
  {
    email: 'planning@dpworld.demo',
    companyName: 'DP World',
    city: 'Rotterdam',
    address: 'Waalhaven 1, Rotterdam',
    kvkNumber: '00000004',
  },
  {
    email: 'planning@mcdonalds.demo',
    companyName: "McDonald's",
    city: 'Eindhoven',
    address: 'Stationsplein 1, Eindhoven',
    kvkNumber: '00000005',
  },
];

export function findDemoWorker(email: string): DemoWorkerAccount | undefined {
  const clean = email.trim().toLowerCase();
  return TEST_WORKER_ACCOUNTS.find((account) => account.email === clean);
}

export function findDemoCompany(email: string): DemoCompanyAccount | undefined {
  const clean = email.trim().toLowerCase();
  return TEST_COMPANY_ACCOUNTS.find((account) => account.email === clean);
}
