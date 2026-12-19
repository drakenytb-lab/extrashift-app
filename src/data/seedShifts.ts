import type {
  AppState,
  ChatThread,
  CompanyApplicant,
  CompanyProfile,
  LocalizedList,
  LocalizedText,
  PayoutRecord,
  SectorId,
  Shift,
  ShiftApplication,
  ShiftFilters,
  WorkerProfile,
} from '../types';

export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateISO(daysOffset: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysOffset);
  return toLocalISODate(d);
}

export function getUpcomingDates(count = 14): string[] {
  return Array.from({ length: count }, (_, idx) => offsetDateISO(idx));
}

function l(nl: string, en: string, ro: string, hu: string, pl: string): LocalizedText {
  return { nl, en, ro, hu, pl };
}

function ll(
  nl: string[],
  en: string[],
  ro: string[],
  hu: string[],
  pl: string[]
): LocalizedList {
  return { nl, en, ro, hu, pl };
}

export const AVAILABLE_CERTIFICATES = [
  'VCA',
  'EPT',
  'Forklift / Heftruck',
  'VCA Safety',
  'EPT / Forklift Cert',
  'Driver License B',
  'HACCP Hygiene',
  'First Aid (BHV)',
  'S3 Safety Shoes',
];

export const SHIFT_REQUIREMENT_PRESETS = [
  'S3 Safety Shoes',
  'EPT / Forklift Cert',
  'Driver License B',
  'Own Bike / E-Bike',
  '18+ Years',
  'Food Hygiene / HACCP',
  'Smartphone + Power Bank',
];

export const ALL_SECTORS: SectorId[] = [
  'logistics',
  'production',
  'food',
  'cleaning',
  'hospitality',
  'engineering',
  'transport',
];

export const DEFAULT_FILTERS: ShiftFilters = {
  query: '',
  selectedDate: toLocalISODate(new Date()),
  sector: 'all',
  sort: 'recommended',
  minRate: 0,
  maxDistanceKm: 50,
  timeOfDay: 'all',
  workMode: 'all',
  directPayOnly: false,
  instantConfirmOnly: false,
  noDutchOnly: false,
};

export const EMPTY_WORKER_PROFILE: WorkerProfile = {
  fullName: '',
  city: '',
  phone: '',
  email: '',
  iban: '',
  kvkNumber: '',
  btwNumber: '',
  workMode: 'flex',
  preferredSectors: [],
  certificates: [],
  idVerified: false,
  verificationStatus: 'none',
  rating: 0,
  reliabilityScore: 100,
  completedShiftsCount: 0,
};

export const DEFAULT_PROFILE: WorkerProfile = {
  fullName: 'Alex van Dijk',
  city: 'Tilburg',
  phone: '+31 6 4812 9034',
  email: 'alex.vandijk@example.nl',
  iban: 'NL48 RABO 0312 8845 19',
  kvkNumber: '84920134',
  btwNumber: 'NL003948120B41',
  workMode: 'flex',
  preferredSectors: ['logistics', 'transport', 'hospitality'],
  certificates: ['EPT / Forklift Cert', 'S3 Safety Shoes', 'Driver License B'],
  idVerified: false,
  rating: 4.9,
  reliabilityScore: 98,
  completedShiftsCount: 14,
};

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  companyName: 'Brabant Logistics & Partners',
  initials: 'BL',
  city: 'Tilburg',
  address: 'Asteriastraat 18, Industrieterrein Vossenberg',
  kvkNumber: '76451209',
  rating: 4.9,
  reviewCount: 284,
  directPayEnabled: true,
  monthlySpend: 14820,
  hoursFilled: 684,
  avgHourlyRate: 21.8,
  accountManagerName: 'Tilburg Support Desk • Extra Shift',
};

export function buildSeedShifts(): Shift[] {
  return [
    // 1. Thuisbezorgd.nl — Food Delivery Bike Courier
    {
      id: 'shift-1',
      companyName: 'Thuisbezorgd.nl',
      companyInitials: 'TB',
      companyColor: '#ea580c',
      companyRating: 4.8,
      reviewCount: 412,
      photoKey: 'delivery_bike',
      dutchRequired: false,
      sector: 'transport',
      workMode: 'flex',
      title: l(
        'Fietskoerier Maaltijdbezorging (Centrum)',
        'Food Delivery Bike Courier (City Center)',
        'Curier Livrări Mâncare pe Bicicletă',
        'Kerékpáros Ételfutár (Belváros)',
        'Kurier Rowerowy Dostawa Jedzenia'
      ),
      summary: l(
        'Bezorg warme maaltijden in Tilburg Centrum met Thuisbezorgd.nl. Flexibele avondshift met fooi en DirectPay.',
        'Deliver hot restaurant meals across Tilburg Center for Thuisbezorgd.nl. Keep 100% of your tips plus DirectPay.',
        'Livrează comenzi calde în centrul orașului Tilburg pentru Thuisbezorgd.nl. Păstrezi bacșișul + DirectPay.',
        'Szállíts meleg ételeket Tilburg belvárosában a Thuisbezorgd.nl-nél. Borravaló + DirectPay.',
        'Dostarczaj ciepłe posiłki w centrum Tilburga dla Thuisbezorgd.nl. Napiwki + DirectPay.'
      ),
      tasks: ll(
        [
          'Bestellingen ophalen bij lokale restaurants',
          'Veilig en vlot bezorgen per fiets of e-bike',
          'Route volgen in de koeriersapp',
        ],
        [
          'Pick up orders from partner restaurants',
          'Deliver safely by bicycle or e-bike',
          'Follow live GPS drops in courier app',
        ],
        [
          'Ridicare comenzi de la restaurante partenere',
          'Livrare rapidă și sigură pe bicicletă sau e-bike',
          'Urmărire traseu GPS în aplicație',
        ],
        [
          'Rendelések felvétele partner éttermekből',
          'Gyors kiszállítás kerékpárral vagy e-bike-kal',
          'Útvonal követése futár alkalmazásban',
        ],
        [
          'Odbiór zamówień z restauracji partnerskich',
          'Sprawna dostawa rowerem lub e-bike',
          'Nawigacja po trasie w aplikacji kuriera',
        ]
      ),
      requirements: ll(
        [
          'Geen Nederlands vereist (EN / NL / RO / HU / PL)',
          'Eigen fiets of e-bike + telefoonhouder',
          'Smartphone met opgeladen powerbank',
          'Regenbestendige jas & nette omgang',
        ],
        [
          'No Dutch required (EN / NL / RO / HU / PL)',
          'Own bicycle or e-bike + phone mount',
          'Smartphone with full power bank',
          'Weatherproof jacket & friendly attitude',
        ],
        [
          'Nu necesită olandeză (EN / NL / RO / HU / PL)',
          'Bicicletă proprie sau e-bike + suport telefon',
          'Smartphone cu baterie externă (powerbank)',
          'Geacă impermeabilă și atitudine amabilă',
        ],
        [
          'Holland nyelv nem szükséges (EN / NL / RO / HU / PL)',
          'Saját kerékpár vagy e-bike + telefontartó',
          'Okostelefon feltöltött powerbankkal',
          'Esőálló kabát és udvarias hozzáállás',
        ],
        [
          'Nie wymaga języka niderlandzkiego (EN/NL/RO/HU/PL)',
          'Własny rower lub e-bike + uchwyt na telefon',
          'Smartfon z naładowanym powerbankiem',
          'Kurtka przeciwdeszczowa i wysoka kultura',
        ]
      ),
      dressCode: l(
        'Comfortabele sportieve kleding; thermotas wordt bij startpunt verstrekt.',
        'Comfortable cycling clothes & sneakers; thermal delivery backpack provided at hub.',
        'Ținută sport comodă; rucsacul termoizolant este oferit la punctul de plecare.',
        'Kényelmes sportruházat; hőtartó hátizsákot a bázison biztosítunk.',
        'Wygodny strój sportowy; plecak termiczny wydawany na punkcie startowym.',
      ),
      city: 'Tilburg',
      address: 'Spoorlaan 348, Tilburg Centrum',
      distanceKm: 1.8,
      dateISO: offsetDateISO(0),
      startTime: '17:00',
      endTime: '22:00',
      durationHours: 5,
      breakMinutes: 0,
      timeOfDay: 'evening',
      hourlyRate: 16.8,
      travelAllowancePerKm: 0.23,
      spotsTotal: 8,
      spotsLeft: 3,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 2. PostNL — Warehouse Parcel Sorter
    {
      id: 'shift-2',
      companyName: 'PostNL',
      companyInitials: 'PN',
      companyColor: '#ea580c',
      companyRating: 4.9,
      reviewCount: 389,
      isCompanyOwned: true,
      photoKey: 'parcel_warehouse',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'Magazijnmedewerker Pakketsorteercentrum PostNL',
        'PostNL Warehouse Parcel Sorter (8h Shift)',
        'Lucrător Depozit Sortare Colete PostNL',
        'PostNL Raktári Csomagválogató (8 óra)',
        'Pracownik Sortowni Paczek PostNL (8h)'
      ),
      summary: l(
        'Werk in het moderne PostNL pakketsorteercentrum. Pakketten op de band plaatsen, scannen en rolcontainers vullen.',
        'Work inside the modern PostNL parcel hub. Scan inbound parcels, load sorting belts, and organize roll-cages.',
        'Lucrează în centrul modern de sortare PostNL. Scanare colete, încărcare bandă și organizare cuști.',
        'Dolgozz a modern PostNL csomagelosztóban. Csomagok szkennelése és szortírozása szalagon.',
        'Praca w nowoczesnym centrum PostNL. Skanowanie paczek, obsługa taśmy i układanie kontenerów.'
      ),
      tasks: ll(
        [
          'Pakketten op de sorteerband leggen en scannen',
          'Rolcontainers op postcode sorteren',
          'Dock-ingangen opgeruimd en veilig houden',
        ],
        [
          'Load and barcode-scan parcels onto sorting belt',
          'Sort roll-cages neatly by Dutch postal code',
          'Keep dock lanes clear and organized',
        ],
        [
          'Așezare și scanare colete pe banda de sortare',
          'Sortare cuști pe coduri poștale olandeze',
          'Menținere ordine și siguranță la rampă',
        ],
        [
          'Csomagok szkennelése és szalagra helyezése',
          'Kocsik rendezése irányítószám szerint',
          'Rámpa tisztán és biztonságosan tartása',
        ],
        [
          'Skanowanie paczek i układanie na taśmie',
          'Sortowanie wózków według kodów pocztowych',
          'Utrzymanie porządku na rampie załadunkowej',
        ]
      ),
      requirements: ll(
        [
          'Geen Nederlands vereist (Engels of basiskennis voldoende)',
          'S3 veiligheidsschoenen verplicht',
          'Fysiek fit (pakketten tot 20 kg tillen)',
          'Nauwkeurig labels kunnen scannen',
        ],
        [
          'No Dutch required (English or basic communication OK)',
          'S3 safety shoes mandatory',
          'Physically fit (lifting parcels up to 20 kg)',
          'Accurate barcode scanning pace',
        ],
        [
          'Nu necesită olandeză (EN / RO / PL / HU OK)',
          'Bocanci de protecție S3 obligatorii',
          'Condiție fizică bună (colete până la 20 kg)',
          'Atenție la scanarea codurilor de bare',
        ],
        [
          'Holland nyelv nem szükséges (angol vagy alap elég)',
          'S3 munkavédelmi cipő kötelező',
          'Jó fizikum (max. 20 kg-os csomagok)',
          'Pontos vonalkód-szkennelés',
        ],
        [
          'Bez wymaganego niderlandzkiego (wystarczy EN/PL)',
          'Wymagane buty ochronne S3',
          'Dobra kondycja (paczki do 20 kg)',
          'Dokładne skanowanie kodów kreskowych',
        ]
      ),
      dressCode: l(
        'S3 veiligheidsschoenen en werkkleding; PostNL hesje op locatie.',
        'S3 safety boots and practical trousers; PostNL hi-vis vest supplied.',
        'Bocanci S3 și pantaloni de lucru; vesta PostNL oferită la intrare.',
        'S3 cipő és munkanadrág; PostNL láthatósági mellényt biztosítunk.',
        'Buty S3 i spodnie robocze; kamizelka PostNL wydawana na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Zevenheuvelenweg 21, Tilburg',
      distanceKm: 3.4,
      dateISO: offsetDateISO(0),
      startTime: '08:00',
      endTime: '16:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 17.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 8,
      spotsLeft: 3,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'PL', 'RO', 'HU'],
    },

    // 3. ID Logistics — EPT Driver (Electric Pallet Truck)
    {
      id: 'shift-3',
      companyName: 'ID Logistics',
      companyInitials: 'ID',
      companyColor: '#7C3AED',
      companyRating: 4.9,
      reviewCount: 248,
      isCompanyOwned: true,
      photoKey: 'ept_forklift',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'EPT Chauffeur (Elektrische Pallettruck)',
        'ID Logistics EPT Driver (Electric Pallet Truck)',
        'Operator EPT (Transpalet Electric) ID Logistics',
        'ID Logistics EPT Vezető (Elektromos Béka)',
        'Operator EPT (Wózek Paletowy) ID Logistics'
      ),
      summary: l(
        'Groot en strak georganiseerd ID Logistics magazijn op Vossenberg. Pallets verplaatsen met EPT en docken.',
        'Modern ID Logistics distribution center at Tilburg Vossenberg. Move pallets cleanly with Electric Pallet Trucks (EPT).',
        'Centru logistic mare ID Logistics în Tilburg Vossenberg. Mutare paleți cu transpalet electric (EPT).',
        'Modern ID Logistics raktár Tilburg Vossenbergben. Raklapok mozgatása elektromos raklapemelővel (EPT).',
        'Duże centrum ID Logistics w Tilburgu Vossenberg. Transport palet elektrycznym wózkiem EPT.'
      ),
      tasks: ll(
        [
          'Pallets verrijden met elektrische pallettruck (EPT)',
          'Dock-voorbereiding voor uitgaande vrachtwagens',
          'Locaties bevestigen via RF handscanner',
        ],
        [
          'Transport pallets smoothly using EPT',
          'Stage inbound & outbound loads at dock gates',
          'Confirm pallet locations via RF handscanner',
        ],
        [
          'Transport paleți cu transpaletul electric (EPT)',
          'Pregătire paleți la rampele de încărcare',
          'Confirmare locații cu scannerul RF',
        ],
        [
          'Raklapok szállítása EPT géppel',
          'Bejövő és kimenő áruk előkészítése a kapuknál',
          'Helyek visszaigazolása RF szkennerrel',
        ],
        [
          'Przewóz palet elektrycznym wózkiem EPT',
          'Przygotowanie ładunków przy rampach',
          'Potwierdzanie lokalizacji skanerem RF',
        ]
      ),
      requirements: ll(
        [
          'Ervaring of certificaat voor EPT verplicht',
          'S3 veiligheidsschoenen verplicht',
          'Geen Nederlands vereist (EN / PL / RO welkom)',
          'Veilig kunnen werken in druk magazijn',
        ],
        [
          'Prior EPT driving experience or certificate required',
          'S3 safety shoes mandatory',
          'No Dutch required (EN / PL / RO / HU welcome)',
          'Safety-minded around busy warehouse lanes',
        ],
        [
          'Experiență sau certificat EPT obligatoriu',
          'Bocanci de protecție S3 obligatorii',
          'Nu necesită olandeză (EN / RO / PL bineveniți)',
          'Atenție sporită la circulația în depozit',
        ],
        [
          'EPT tapasztalat vagy jogosítvány szükséges',
          'S3 munkavédelmi cipő kötelező',
          'Holland nyelv nem szükséges',
          'Biztonságtudatos munkavégzés a raktárban',
        ],
        [
          'Wymagane doświadczenie lub uprawnienia EPT',
          'Obowiązkowe buty ochronne S3',
          'Nie wymaga niderlandzkiego (EN / PL / RO OK)',
          'Przestrzeganie zasad BHP na magazynie',
        ]
      ),
      dressCode: l(
        'S3 veiligheidsschoenen en lange werkbroek; veiligheidsvest verstrekt.',
        'S3 safety boots and long work trousers; hi-vis vest supplied.',
        'Bocanci S3 și pantaloni lungi de lucru; vesta se oferă pe loc.',
        'S3 munkavédelmi cipő és hosszú nadrág; láthatósági mellény a helyszínen.',
        'Buty S3 i długie spodnie; kamizelka odblaskowa zapewniona na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Asteriastraat 24, Vossenberg, Tilburg',
      distanceKm: 4.5,
      dateISO: offsetDateISO(0),
      startTime: '07:30',
      endTime: '16:00',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 24.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 5,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'PL', 'RO', 'HU'],
    },

    // 4. DP World — Warehouse Sticker & Labeling Worker (VAL)
    {
      id: 'shift-4',
      companyName: 'DP World',
      companyInitials: 'DW',
      companyColor: '#1F1F26',
      companyRating: 4.8,
      reviewCount: 194,
      isCompanyOwned: true,
      photoKey: 'warehouse_labeling',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'Magazijnmedewerker Stickeren & Labelen (VAL)',
        'DP World Warehouse Sticker & Labeling Worker',
        'Lucrător Depozit Lipire Etichete / Stickere DP World',
        'DP World Raktári Címkéző és Matricázó',
        'Pracownik Magazynu Etykietowanie i Naklejki DP World'
      ),
      summary: l(
        'Nauwkeurig stickeren, ompacken en verzendlabels aanbrengen op exportdozen bij DP World.',
        'Fast, neat Value-Added Logistics (VAL) shift at DP World: apply shipping stickers, barcode labels, and pack export boxes.',
        'Tură curată de etichetare (VAL) la DP World: lipire stickere, coduri de bare și pregătire cutii export.',
        'Tiszta címkéző műszak a DP Worldnél: szállítási matricák és vonalkódok ragasztása dobozokra.',
        'Czysta praca przy oklejaniu paczek w DP World: naklejanie etykiet wysyłkowych i kodów kreskowych.'
      ),
      tasks: ll(
        [
          'Barcodestickers en verzendlabels strak aanbrengen',
          'Dozen controleren en opnieuw verpakken',
          'Stickers en voorraad scannen in het systeem',
        ],
        [
          'Apply barcode & shipping stickers accurately',
          'Inspect and repack retail export cartons',
          'Scan labeled batches before palletizing',
        ],
        [
          'Lipire corectă stickere cu coduri de bare și etichete',
          'Verificare și reambalare cutii export',
          'Scanare loturi etichetate pentru paletizare',
        ],
        [
          'Vonalkód és szállítási matricák pontos felragasztása',
          'Export kartonok ellenőrzése és csomagolása',
          'Címkézett tételek szkennelése',
        ],
        [
          'Równe naklejanie kodów kreskowych i etykiet',
          'Kontrola jakości i pakowanie kartonów',
          'Skanowanie oklejonych partii przed paletyzacją',
        ]
      ),
      requirements: ll(
        [
          'Nauwkeurig en vlot stickers kunnen plakken',
          'Geen Nederlands vereist (EN / NL / RO / HU / PL)',
          'S3 veiligheidsschoenen verplicht',
          'Staand werk aan schone werktafels',
        ],
        [
          'Fast, accurate hands for labeling & stickers',
          'No Dutch required (EN / NL / RO / HU / PL)',
          'S3 safety shoes required',
          'Comfortable with standing work at packing benches',
        ],
        [
          'Dexteritate și atenție la lipirea etichetelor',
          'Nu necesită olandeză (EN / NL / RO / HU / PL)',
          'Bocanci de protecție S3 obligatorii',
          'Disponibilitate pentru lucru în picioare la banc',
        ],
        [
          'Pontos, gyors kézügyesség a matricázáshoz',
          'Holland nyelv nem szükséges',
          'S3 munkavédelmi cipő szükséges',
          'Állómunka vállalása tiszta csomagolóasztalnál',
        ],
        [
          'Zręczność i dokładność przy naklejaniu etykiet',
          'Bez wymaganego niderlandzkiego',
          'Obowiązkowe buty ochronne S3',
          'Praca stojąca przy czystych stołach pakujących',
        ]
      ),
      dressCode: l(
        'S3 veiligheidsschoenen en makkelijke werkkleding.',
        'S3 safety shoes and comfortable warehouse clothes.',
        'Bocanci S3 și haine comode de depozit.',
        'S3 cipő és kényelmes raktári öltözet.',
        'Buty S3 i wygodna odzież magazynowa.',
      ),
      city: 'Waalwijk',
      address: 'Zinkerweg 14, Waalwijk Logistics Park',
      distanceKm: 16.5,
      dateISO: offsetDateISO(0),
      startTime: '08:30',
      endTime: '17:00',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 27,
      travelAllowancePerKm: 0.23,
      spotsTotal: 6,
      spotsLeft: 3,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 5. McDonald's — 8-hour 1-day Shift (Dutch Required!)
    {
      id: 'shift-5',
      companyName: "McDonald's",
      companyInitials: 'MC',
      companyColor: '#c92037',
      companyRating: 4.7,
      reviewCount: 520,
      photoKey: 'fast_food',
      dutchRequired: true,
      sector: 'hospitality',
      workMode: 'flex',
      title: l(
        "McDonald's Allround Crewmedewerker (1 Dag • 8u)",
        "McDonald's Restaurant Crew Member (1 Day • 8h)",
        "Angajat Restaurant McDonald's (1 Zi • 8 ore)",
        "McDonald's Éttermi Munkatárs (1 Nap • 8 óra)",
        "Pracownik Restauracji McDonald's (1 Dzień • 8h)"
      ),
      summary: l(
        "Dagshift van 8 uur bij McDonald's Tilburg Centrum. Help bij de kassa, bestellingen uitgeven en in de keuken.",
        "Single full 8-hour day shift at McDonald's Tilburg Center. Assist with guest counter orders, drive-thru bagging, and kitchen prep.",
        "Tură de o zi (8 ore) la McDonald's Tilburg Centrum. Ajutor la casă, pregătire comenzi și bucătărie.",
        "Egynapos 8 órás műszak a McDonald's Tilburg központban. Vendégek kiszolgálása, rendelések összekészítése.",
        "Jednodniowa zmiana 8-godzinna w McDonald's Tilburg Centrum. Obsługa gości przy kasie i pomoc w kuchni."
      ),
      tasks: ll(
        [
          'Bestellingen opnemen en vlot meegeven aan gasten',
          'Burgers, friet en dranken bereiden volgens standaard',
          'Counter en tafels netjes en schoon houden',
        ],
        [
          'Serve counter & pickup orders with a smile',
          'Assemble burgers, fries, and drinks to standard',
          'Keep front counter and dining area spotless',
        ],
        [
          'Servire comenzi clienți cu zâmbetul pe buze',
          'Pregătire burgeri, cartofi și băuturi conform standardului',
          'Menținere curățenie la tejghea și în sală',
        ],
        [
          'Vendégek gyors, kedves kiszolgálása a pultnál',
          'Burgerek, sült krumpli és italok előkészítése',
          'Pult és étteremtér tisztán tartása',
        ],
        [
          'Sprawna i uprzejma obsługa gości przy ladzie',
          'Przygotowywanie burgerów, frytek i napojów',
          'Utrzymanie czystości na sali i przy kasie',
        ]
      ),
      requirements: ll(
        [
          'Nederlands spreken en verstaan verplicht (klantcontact)',
          'Zwarte antislip werkschoenen meenemen',
          'Representatief, hygiënisch en snel kunnen werken',
          'Minimaal 18 jaar oud',
        ],
        [
          'Dutch language required (speaking with restaurant guests)',
          'Non-slip closed black work shoes',
          'Hygienic, neat & energetic team player',
          'Minimum age 18 years',
        ],
        [
          'Limba olandeză obligatorie (conversațional cu clienții)',
          'Încălțăminte neagră antiderapantă închisă',
          'Igienă impecabilă și spirit de echipă rapid',
          'Minim 18 ani împliniți',
        ],
        [
          'Holland nyelvtudás kötelező (vendégkommunikációhoz)',
          'Fekete csúszásmentes zárt munkacipő',
          'Igényes, higiénikus és gyors csapatmunka',
          'Betöltött 18. életév',
        ],
        [
          'Wymagany język niderlandzki (obsługa gości)',
          'Czarne zamknięte buty antypoślizgowe',
          'Dbałość o higienę i sprawne tempo pracy',
          'Ukończone 18 lat',
        ]
      ),
      dressCode: l(
        'Zwarte dichte antislip schoenen; shirt en pet worden ter plaatse verstrekt.',
        'Black non-slip shoes; clean crew shirt and cap provided on arrival.',
        'Pantofi negri antiderapanți; tricoul și șapca se oferă la sosire.',
        'Fekete csúszásmentes cipő; céges pólót és sapkát érkezéskor adunk.',
        'Czarne buty antypoślizgowe; koszulka i czapka firmowa na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Heuvelring 49, Tilburg Centrum',
      distanceKm: 1.4,
      dateISO: offsetDateISO(0),
      startTime: '11:00',
      endTime: '19:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 16.4,
      travelAllowancePerKm: 0.23,
      spotsTotal: 4,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['NL', 'EN'],
    },

    // 6. Albert Heijn Online — Grocery Order Picker
    {
      id: 'shift-6',
      companyName: 'Albert Heijn Online',
      companyInitials: 'AH',
      companyColor: '#0284c7',
      companyRating: 4.9,
      reviewCount: 340,
      photoKey: 'grocery_picking',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'Orderpicker Boodschappen (AH Home Shop Center)',
        'Albert Heijn Online Grocery Picker',
        'Picker Cumpărături Albert Heijn Online',
        'Albert Heijn Online Élelmiszer Komissiózó',
        'Kompletacja Zakupów Albert Heijn Online'
      ),
      summary: l(
        'Verzamel online boodschappen in kratten op het AH Home Shop Center in Tilburg. Fijne muziek en snel DirectPay.',
        'Pick fresh supermarket orders into delivery crates at the AH Home Shop Center in Tilburg.',
        'Pregătește comenzi de supermarket online în lăzi la centrul AH din Tilburg.',
        'Online élelmiszer rendelések összekészítése rekeszekbe az AH tilburgi központjában.',
        'Kompletowanie zakupów spożywczych do skrzynek w centrum AH w Tilburgu.'
      ),
      tasks: ll(
        ['Boodschappen picken via polsscanner', 'Kratten netjes scheiden (koel/droog)', 'Klaarzetten voor bezorgbussen'],
        ['Pick groceries using wrist scanner', 'Separate chilled & ambient items', 'Stage crates for delivery vans'],
        ['Colectare produse cu scanner de mână', 'Separare produse reci și uscate', 'Pregătire lăzi pentru dube'],
        ['Élelmiszerek gyűjtése csuklószkennerrel', 'Hűtött és száraz áruk szétválogatása', 'Rekeszek előkészítése'],
        ['Zbieranie produktów skanerem na rękę', 'Oddzielanie produktów chłodzonych', 'Przygotowanie skrzynek do aut']
      ),
      requirements: ll(
        ['Geen Nederlands vereist (EN / PL / RO / HU OK)', 'S3 schoenen verplicht', 'Nauwkeurig werken'],
        ['No Dutch required (EN / PL / RO / HU OK)', 'S3 safety shoes required', 'Careful handling of fresh produce'],
        ['Nu necesită olandeză', 'Bocanci S3 obligatorii', 'Atenție la produsele proaspete'],
        ['Holland nyelv nem szükséges', 'S3 cipő kötelező', 'Gondos árukezelés'],
        ['Bez wymaganego niderlandzkiego', 'Buty S3 obowiązkowe', 'Dbałość o świeże produkty']
      ),
      dressCode: l(
        'S3 veiligheidsschoenen en warme trui voor gekoelde zones.',
        'S3 boots and warm fleece layer for chilled aisles.',
        'Bocanci S3 și hanorac călduros pentru zonele reci.',
        'S3 cipő és meleg pulóver hűtött zónákhoz.',
        'Buty S3 i ciepła bluza na strefy chłodnicze.',
      ),
      city: 'Tilburg',
      address: 'Hermesstraat 7, Tilburg',
      distanceKm: 4.9,
      dateISO: offsetDateISO(0),
      startTime: '06:30',
      endTime: '15:00',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 17.25,
      travelAllowancePerKm: 0.23,
      spotsTotal: 7,
      spotsLeft: 4,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 7. DHL Parcel Hub — Van Delivery Driver
    {
      id: 'shift-7',
      companyName: 'DHL Parcel Hub',
      companyInitials: 'DH',
      companyColor: '#b45309',
      companyRating: 4.8,
      reviewCount: 278,
      photoKey: 'delivery_van',
      dutchRequired: false,
      sector: 'transport',
      workMode: 'flex',
      title: l(
        'DHL Pakketbezorger (Bestelbus Rijbewijs B)',
        'DHL Electric Van Parcel Driver (License B)',
        'Șofer Curier Dubă Electrică DHL (Permis B)',
        'DHL Elektromos Furgon Futár (B Jogosítvány)',
        'Kierowca Kurier Busa DHL (Kat. B)'
      ),
      summary: l(
        'Vaste regio-route met moderne elektrische DHL bestelbus vanuit Eindhoven.',
        'Fixed city parcel route in a modern electric DHL van departing from Eindhoven hub.',
        'Rută fixă de livrări colete cu dubă electrică modernă DHL cu plecare din Eindhoven.',
        'Fix csomagkézbesítő kör modern elektromos DHL furgonnal Eindhovenből.',
        'Stała trasa kurierska nowoczesnym elektrycznym busem DHL z bazy w Eindhoven.'
      ),
      tasks: ll(
        ['Route laden bij depot', 'Pakketten bezorgen bij bedrijven en huizen', 'Handtekening scannen in app'],
        ['Load route neatly at hub', 'Deliver B2B & home parcels', 'Scan digital signatures'],
        ['Încărcare rută la depozit', 'Livrare colete la firme și adrese', 'Scanare semnături în aplicație'],
        ['Útvonal bepakolása a depóban', 'Csomagok kézbesítése', 'Aláírás rögzítése appban'],
        ['Załadunek paczek na magazynie', 'Dostawy do firm i domów', 'Rejestracja podpisów w aplikacji']
      ),
      requirements: ll(
        ['Rijbewijs B (minimaal 1 jaar)', 'Geen Nederlands vereist (Engels voldoende)', 'Nette rijstijl'],
        ['EU Driver License B (1+ year)', 'No Dutch required (English is enough)', 'Safe & polite driving'],
        ['Permis categoria B (minim 1 an)', 'Nu necesită olandeză (engleza este suficientă)', 'Condus preventiv'],
        ['B kategóriás jogosítvány (min. 1 év)', 'Holland nyelv nem szükséges (angol elég)', 'Biztonságos vezetés'],
        ['Prawo jazdy kat. B (min. 1 rok)', 'Bez wymaganego niderlandzkiego (wystarczy EN)', 'Bezpieczna jazda']
      ),
      dressCode: l(
        'Dichte werkschoenen en nette kleding; DHL jas aanwezig.',
        'Closed shoes and smart casual trousers; DHL jacket provided.',
        'Încălțăminte închisă; geacă DHL oferită la bază.',
        'Zárt cipő; DHL dzsekit biztosítunk.',
        'Pełne obuwie; kurtka DHL wydawana na bazie.',
      ),
      city: 'Eindhoven',
      address: 'Achtseweg Noord 18, Eindhoven',
      distanceKm: 26.8,
      dateISO: offsetDateISO(2),
      startTime: '08:30',
      endTime: '17:00',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 18.75,
      travelAllowancePerKm: 0.23,
      spotsTotal: 4,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'PL', 'RO'],
    },

    // 8. Starbucks Utrecht — Barista (Dutch required)
    {
      id: 'shift-8',
      companyName: 'Starbucks Utrecht',
      companyInitials: 'SB',
      companyColor: '#087a39',
      companyRating: 4.9,
      reviewCount: 196,
      photoKey: 'barista',
      dutchRequired: true,
      sector: 'hospitality',
      workMode: 'flex',
      title: l(
        'Barista & Koffiecounter Crew (Station Utrecht)',
        'Starbucks Barista & Counter Crew',
        'Barista & Servire Cafea Starbucks Utrecht',
        'Starbucks Barista és Pultos',
        'Barista i Obsługa Kawiarni Starbucks'
      ),
      summary: l(
        'Gezellige ochtendshift bij Starbucks op Utrecht Centraal. Koffie maken en gasten snel helpen.',
        'Energetic morning barista shift near Utrecht Central Station preparing specialty coffees & pastries.',
        'Tură matinală la Starbucks lângă Gara Utrecht. Preparare cafea de specialitate și servire rapidă.',
        'Pörgős reggeli barista műszak az utrechti főpályaudvaron.',
        'Poranna zmiana baristy przy dworcu w Utrechcie — przygotowywanie kawy i obsługa gości.'
      ),
      tasks: ll(
        ['Espresso’s, lattes en matcha bereiden', 'Gasten vlot helpen aan de kassa', 'Bar en werkblad schoonhouden'],
        ['Craft espresso & iced drinks', 'Greet & serve commuters efficiently', 'Keep bar & milk wands clean'],
        ['Preparare espresso și băuturi reci', 'Servire rapidă la casă', 'Curățenie la bar'],
        ['Eszpresszó és jeges italok készítése', 'Gyors kiszolgálás a pénztárnál', 'Pult tisztán tartása'],
        ['Przygotowywanie kawy i napojów', 'Sprawna obsługa gości przy kasie', 'Utrzymanie czystości baru']
      ),
      requirements: ll(
        ['Nederlands vereist (NL & EN)', 'Barista- of horeca-ervaring', 'Representatief & gastvrij'],
        ['Dutch required (NL + EN)', 'Prior cafe or barista experience', 'Warm hospitality attitude'],
        ['Olandeză obligatorie (NL + EN)', 'Experiență barista sau HoReCa', 'Prezență plăcută'],
        ['Holland nyelv szükséges (NL + EN)', 'Kávézós vagy vendéglátós rutin', 'Vendégbarát hozzáállás'],
        ['Wymagany niderlandzki (NL + EN)', 'Doświadczenie jako barista / HoReCa', 'Uśmiech i kultura']
      ),
      dressCode: l(
        'Zwarte broek, zwart shirt en zwarte schoenen; groen schort aanwezig.',
        'Black pants, black top, and closed black shoes; green apron supplied.',
        'Pantaloni negri, tricou negru și pantofi negri; șorț verde asigurat.',
        'Fekete nadrág, fekete felső, zárt fekete cipő; zöld kötényt adunk.',
        'Czarne spodnie, czarna bluzka i czarne buty; zielony fartuch na miejscu.',
      ),
      city: 'Utrecht',
      address: 'Stationshal 14, Utrecht',
      distanceKm: 63.0,
      dateISO: offsetDateISO(3),
      startTime: '07:00',
      endTime: '14:30',
      durationHours: 7,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 16.9,
      travelAllowancePerKm: 0.23,
      spotsTotal: 3,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['NL', 'EN'],
    },

    // 9. Van der Valk Hotel — Kitchen & Hospitality Assistant
    {
      id: 'shift-9',
      companyName: 'Van der Valk Hotel',
      companyInitials: 'VV',
      companyColor: '#6D28D9',
      companyRating: 4.8,
      reviewCount: 230,
      photoKey: 'hospitality_kitchen',
      dutchRequired: true,
      sector: 'hospitality',
      workMode: 'flex',
      title: l(
        'Keuken- & Banquet Medewerker Hotel',
        'Van der Valk Kitchen & Banquet Prep',
        'Asistent Bucătărie & Banchet Hotel',
        'Van der Valk Konyhai és Rendezvény Segítő',
        'Pomoc Kuchenno-Bankietowa Hotel'
      ),
      summary: l(
        'Help de chef-koks van Van der Valk Tilburg tijdens een druk dinerbuffet. Mooi tarief en hecht team.',
        'Support Van der Valk Tilburg kitchen chefs during busy evening buffet prep and plating.',
        'Ajută bucătarii Van der Valk Tilburg la pregătirea bufetului de seară într-o echipă unită.',
        'Segíts a Van der Valk Tilburg séfjeinek az esti büfé előkészítésében és tálalásában.',
        'Wsparcie szefów kuchni w Van der Valk Tilburg podczas wieczornego serwisu.'
      ),
      tasks: ll(
        ['Mise-en-place en salades voorbereiden', 'Borden opmaken met keukenteam', 'Keuken netjes houden'],
        ['Assist with mise-en-place & cold prep', 'Support dish plating on pass', 'Keep prep surfaces clean'],
        ['Pregătire mise-en-place și salate', 'Asistență la montare farfurii', 'Păstrare curățenie în bucătărie'],
        ['Előkészítés és saláták összeállítása', 'Tálalás támogatása', 'Konyha rendben tartása'],
        ['Przygotowywanie składników i sałatek', 'Pomoc przy wydawce dań', 'Utrzymanie czystości w kuchni']
      ),
      requirements: ll(
        ['Nederlands vereist op de werkvloer', 'Keuken- of horeca-ervaring', 'Hygienisch werken'],
        ['Dutch required on kitchen floor', 'Prior kitchen or catering experience', 'Clean HACCP hygiene'],
        ['Olandeză obligatorie în bucătărie', 'Experiență în bucătărie / catering', 'Igienă alimentară'],
        ['Holland nyelvtudás szükséges', 'Konyhai tapasztalat', 'Higiénikus munkavégzés'],
        ['Wymagany język niderlandzki', 'Doświadczenie w kuchni / cateringu', 'Przestrzeganie higieny']
      ),
      dressCode: l(
        'Zwarte keukenschoenen en zwarte broek; koksbuis en schort op locatie.',
        'Black kitchen shoes & black trousers; chef jacket provided.',
        'Încălțăminte neagră de bucătărie și pantaloni negri; tunică asigurată.',
        'Fekete konyhai cipő és fekete nadrág; séfkabátot biztosítunk.',
        'Czarne buty kuchenne i czarne spodnie; bluza kucharska na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Dokter Bloemenlaan 8, Tilburg',
      distanceKm: 5.2,
      dateISO: offsetDateISO(3),
      startTime: '14:30',
      endTime: '22:30',
      durationHours: 7.5,
      breakMinutes: 30,
      timeOfDay: 'afternoon',
      hourlyRate: 17.1,
      travelAllowancePerKm: 0.23,
      spotsTotal: 4,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: false,
      acceptedLanguages: ['NL', 'EN'],
    },

    // 10. HEMA Fresh Bakery — Food Production
    {
      id: 'shift-10',
      companyName: 'HEMA Fresh Bakery',
      companyInitials: 'HF',
      companyColor: '#be123c',
      companyRating: 4.9,
      reviewCount: 162,
      photoKey: 'bakery_food',
      dutchRequired: false,
      sector: 'food',
      workMode: 'flex',
      title: l(
        'Productiemedewerker Banket & Brood',
        'Fresh Bakery & Pastry Production Packer',
        'Operator Producție & Ambalare Patiserie',
        'Péksütemény Gyártó és Csomagoló',
        'Pracownik Produkcji Piekarniczej'
      ),
      summary: l(
        'Dagverse taarten en gebak netjes afwerken, verpakken en stickeren voor winkelritten.',
        'Decorate, box, and label fresh Dutch pastries for morning store deliveries.',
        'Ambalare și etichetare produse proaspete de patiserie pentru livrările de dimineață.',
        'Friss sütemények dobozolása és címkézése reggeli bolti kiszállításhoz.',
        'Pakowanie i etykietowanie świeżych wypieków do porannych dostaw sklepowych.'
      ),
      tasks: ll(
        ['Gebak in dozen plaatsen', 'Datumstickers aanbrengen', 'Werken volgens HACCP-regels'],
        ['Pack pastries cleanly into boxes', 'Apply freshness date labels', 'Follow HACCP hygiene rules'],
        ['Așezare produse în cutii', 'Aplicare etichete cu dată', 'Respectare norme igienă HACCP'],
        ['Sütemények dobozolása', 'Szavatossági címkék felragasztása', 'HACCP szabályok betartása'],
        ['Układanie wypieków w pudełkach', 'Naklejanie etykiet z datą', 'Zasady higieny HACCP']
      ),
      requirements: ll(
        ['Geen Nederlands vereist', 'Hygiënisch werken (geen sieraden/nagellak)', 'Vroege start 06:00'],
        ['No Dutch required', 'Strict HACCP hygiene (no jewelry)', 'Early 06:00 start'],
        ['Nu necesită olandeză', 'Igienă strictă HACCP (fără bijuterii)', 'Disponibilitate de la 06:00'],
        ['Holland nyelv nem szükséges', 'Szigorú HACCP higiénia (ékszer nélkül)', 'Korai 06:00 kezdés'],
        ['Nie wymaga niderlandzkiego', 'Ścisła higiena HACCP (bez biżuterii)', 'Start o 06:00 rano']
      ),
      dressCode: l(
        'Dichte antislip schoenen; witte jas en haarnetje bij aankomst.',
        'Closed non-slip shoes; white food coat and hairnet provided.',
        'Încălțăminte antiderapantă închisă; halat alb și bonetă oferite.',
        'Zárt csúszásmentes cipő; fehér köpeny és hajháló a helyszínen.',
        'Pełne buty antypoślizgowe; biały fartuch i czepek na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Kraaivenstraat 29, Tilburg',
      distanceKm: 5.1,
      dateISO: offsetDateISO(4),
      startTime: '06:00',
      endTime: '14:00',
      durationHours: 7.5,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 16.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 6,
      spotsLeft: 3,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 11. CSU Facility Services — Cleaning
    {
      id: 'shift-11',
      companyName: 'CSU Facility Services',
      companyInitials: 'CS',
      companyColor: '#0284c7',
      companyRating: 4.7,
      reviewCount: 94,
      photoKey: 'cleaning',
      dutchRequired: false,
      sector: 'cleaning',
      workMode: 'flex',
      title: l(
        'Avond Schoonmaakmedewerker Kantoorpand',
        'Evening Office & Campus Facility Cleaner',
        'Specialist Curățenie Birouri Seara',
        'Esti Iroda- és Létesítménytakarító',
        'Sprzątanie Biurowca Zmiana Wieczorna'
      ),
      summary: l(
        'Rustige zelfstandige avondshift in een modern kantoorpand in Eindhoven met DirectPay.',
        'Quiet independent evening shift maintaining modern offices and meeting rooms in Eindhoven.',
        'Tură liniștită de seară în birouri moderne din Eindhoven cu plată rapidă DirectPay.',
        'Nyugodt, önálló esti takarítói műszak modern eindhoveni irodákban.',
        'Spokojna samodzielna zmiana wieczorna w nowoczesnym biurowcu w Eindhoven.'
      ),
      tasks: ll(
        ['Bureaus en vergaderzalen reinigen', 'Sanitair en koffieruimtes bijvullen', 'Afval gescheiden afvoeren'],
        ['Sanitize desks and meeting rooms', 'Restock pantry and washrooms', 'Empty & sort recycling bins'],
        ['Curățare birouri și săli de ședință', 'Reaprovizionare bucătării și toalete', 'Colectare selectivă deșeuri'],
        ['Íróasztalok és tárgyalók tisztítása', 'Konyhák és mosdók feltöltése', 'Szelektív hulladékürítés'],
        ['Czyszczenie biurek i sal spotkań', 'Uzupełnianie kuchni i toalet', 'Segregacja odpadów']
      ),
      requirements: ll(
        ['Geen Nederlands vereist', 'Zelfstandig en betrouwbaar werken', 'Comfortabele werkschoenen'],
        ['No Dutch required', 'Reliable & independent work style', 'Comfortable closed shoes'],
        ['Nu necesită olandeză', 'Seriozitate și autonomie', 'Încălțăminte comodă închisă'],
        ['Holland nyelv nem szükséges', 'Önálló, megbízható munka', 'Kényelmes zárt cipő'],
        ['Bez wymaganego niderlandzkiego', 'Rzetelność i samodzielność', 'Wygodne pełne obuwie']
      ),
      dressCode: l(
        'Donkere broek en dichte sneakers; CSU polo aanwezig.',
        'Dark pants & comfortable sneakers; CSU shirt supplied.',
        'Pantaloni închiși și adidași; tricou CSU oferit.',
        'Sötét nadrág és kényelmes cipő; CSU pólót adunk.',
        'Ciemne spodnie i wygodne buty; koszulka CSU na miejscu.',
      ),
      city: 'Eindhoven',
      address: 'High Tech Campus 41, Eindhoven',
      distanceKm: 29.0,
      dateISO: offsetDateISO(4),
      startTime: '17:30',
      endTime: '22:00',
      durationHours: 4.5,
      breakMinutes: 0,
      timeOfDay: 'evening',
      hourlyRate: 15.8,
      travelAllowancePerKm: 0.23,
      spotsTotal: 5,
      spotsLeft: 3,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 12. Brainport Tech Assembly — Engineering
    {
      id: 'shift-12',
      companyName: 'Brainport Tech Assembly',
      companyInitials: 'BT',
      companyColor: '#1e293b',
      companyRating: 4.9,
      reviewCount: 82,
      photoKey: 'engineering',
      dutchRequired: false,
      sector: 'engineering',
      workMode: 'flex',
      title: l(
        'Technisch Monteur Machinebouw & Bedrading',
        'Industrial Equipment & Panel Technician',
        'Tehnician Asamblare Echipamente Industriale',
        'Ipari Berendezés és Panel Szerelő',
        'Technik Montażu Maszyn i Szaf Sterowniczych'
      ),
      summary: l(
        'Hoogwaardige assemblagewerkplaats in Eindhoven. Kabelbomen aansluiten en testmetingen uitvoeren.',
        'High-precision technical workshop in Eindhoven: wire machine panels, test sensors, and inspect assemblies.',
        'Atelier tehnic de precizie în Eindhoven: cablare panouri, testare senzori și verificare finală.',
        'Precíziós műszaki műhely Eindhovenben: panelek bekötése, szenzorok tesztelése.',
        'Warsztat techniczny w Eindhoven: okablowanie paneli, testy czujników i kontrola.'
      ),
      tasks: ll(
        ['Componenten en DIN-rails monteren', 'Bekabeling volgens schema aansluiten', 'Multimeter-eindcontrole uitvoeren'],
        ['Mount electrical DIN rails & drives', 'Wire panels from schematic', 'Run multimeter QA test'],
        ['Montare șine DIN și module', 'Cablare panouri după schemă', 'Testare finală cu multimetru'],
        ['DIN sínek és meghajtók szerelése', 'Bekötés rajz alapján', 'Multiméteres ellenőrzés'],
        ['Montaż szyn DIN i podzespołów', 'Okablowanie według schematu', 'Test końcowy multimetrem']
      ),
      requirements: ll(
        ['VCA Basis of technische ervaring', 'Geen Nederlands vereist (Engels OK)', 'S3 veiligheidsschoenen'],
        ['VCA Safety or electrical assembly background', 'No Dutch required (English OK)', 'S3 safety shoes mandatory'],
        ['Certificat VCA sau experiență tehnică', 'Nu necesită olandeză (EN OK)', 'Bocanci S3 obligatorii'],
        ['VCA vagy műszaki tapasztalat', 'Holland nyelv nem szükséges (EN OK)', 'S3 munkavédelmi cipő'],
        ['Certyfikat VCA lub doświadczenie techniczne', 'Bez niderlandzkiego (EN OK)', 'Buty robocze S3']
      ),
      dressCode: l(
        'S3 veiligheidsschoenen; geïsoleerd gereedschap aanwezig.',
        'S3 safety boots; insulated tools supplied on bench.',
        'Bocanci S3; unelte izolate asigurate la banc.',
        'S3 cipő; szigetelt szerszámok a munkapadon.',
        'Buty S3; izolowane narzędzia na stanowisku.',
      ),
      city: 'Eindhoven',
      address: 'De Run 4220, Veldhoven / Eindhoven',
      distanceKm: 25.4,
      dateISO: offsetDateISO(5),
      startTime: '07:30',
      endTime: '16:30',
      durationHours: 8.5,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 34,
      travelAllowancePerKm: 0.23,
      spotsTotal: 3,
      spotsLeft: 2,
      directPayEligible: true,
      instantConfirm: false,
      acceptedLanguages: ['EN', 'NL', 'PL'],
    },

    // 13. Bol.com Fulfillment — Night Parcel Packing
    {
      id: 'shift-13',
      companyName: 'Bol.com Fulfillment',
      companyInitials: 'BC',
      companyColor: '#7C3AED',
      companyRating: 4.9,
      reviewCount: 410,
      photoKey: 'parcel_warehouse',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'Nachtshift Pakketten Inpakker (Incl. Toeslag)',
        'Bol.com Night Fulfillment Packer (Bonus Rate)',
        'Ambalator Tură de Noapte Bol.com',
        'Bol.com Éjszakai Csomagoló (Pótlékkal)',
        'Pakowacz Zmiana Nocna Bol.com (Dodatek)'
      ),
      summary: l(
        'Verpak webshopbestellingen voor next-day levering in Waalwijk met hoog nachttarief.',
        'Pack next-day webshop orders at Bol.com Waalwijk with attractive night shift hourly pay.',
        'Ambalează comenzi online la Bol.com Waalwijk cu tarif majorat de noapte.',
        'Webshop rendelések csomagolása a Bol.com Waalwijk központjában emelt éjszakai bérrel.',
        'Pakowanie zamówień internetowych w Bol.com Waalwijk z atrakcyjną stawką nocną.'
      ),
      tasks: ll(
        ['Producten scannen aan inpakstation', 'Dozen vouwen, vullen en sluiten', 'Verzendlabel controleren'],
        ['Scan items at automated packing station', 'Fill and tape shipping cartons', 'Verify courier shipping labels'],
        ['Scanare produse la stația de ambalare', 'Umplere și sigilare cutii', 'Verificare etichete curier'],
        ['Termékek szkennelése csomagolópultnál', 'Dobozok töltése és lezárása', 'Címkék ellenőrzése'],
        ['Skanowanie produktów na stanowisku', 'Pakowanie i zaklejanie kartonów', 'Weryfikacja etykiet']
      ),
      requirements: ll(
        ['Minimaal 18 jaar voor nachtwerk', 'Geen Nederlands vereist', 'S3 schoenen'],
        ['18+ years for night shift', 'No Dutch required', 'S3 safety shoes'],
        ['Minim 18 ani pentru noapte', 'Nu necesită olandeză', 'Bocanci S3'],
        ['18 év felett éjszakai műszakra', 'Holland nyelv nem szükséges', 'S3 cipő'],
        ['18+ lat (zmiana nocna)', 'Bez niderlandzkiego', 'Buty ochronne S3']
      ),
      dressCode: l(
        'S3 schoenen, comfortabele trui en werkbroek.',
        'S3 boots, hoodie, and warehouse trousers.',
        'Bocanci S3, hanorac și pantaloni de lucru.',
        'S3 cipő, pulóver és munkanadrág.',
        'Buty S3, bluza i spodnie robocze.',
      ),
      city: 'Waalwijk',
      address: 'Mechie Trommelenweg 1, Waalwijk',
      distanceKm: 18.2,
      dateISO: offsetDateISO(5),
      startTime: '22:30',
      endTime: '06:30',
      durationHours: 7.5,
      breakMinutes: 30,
      timeOfDay: 'night',
      hourlyRate: 19.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 8,
      spotsLeft: 4,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'RO', 'HU', 'PL'],
    },

    // 14. Coolblue Depot — Direct Hire Path (Dutch Required)
    {
      id: 'shift-14',
      companyName: 'Coolblue Depot',
      companyInitials: 'CB',
      companyColor: '#8B5CF6',
      companyRating: 4.9,
      reviewCount: 285,
      photoKey: 'warehouse_labeling',
      dutchRequired: true,
      sector: 'production',
      workMode: 'direct',
      title: l(
        'Logistiek Retour & Kwaliteit (Optie Direct Contract)',
        'Coolblue Returns & Quality Check (Direct Hire)',
        'Control Calitate & Retururi Coolblue (Contract Direct)',
        'Coolblue Visszáru és Minőségellenőr (Közvetlen)',
        'Kontrola Zwrotów i Jakości Coolblue (Stała Umowa)'
      ),
      summary: l(
        'Het bedrijf kan zelf een langer contract aanbieden. Extra Shift koppelt alleen. Elektronica testen en labelen.',
        'The company may offer a longer contract. Extra Shift only makes the introduction. Test and relabel returns.',
        'Firma poate oferi un contract mai lung. Extra Shift doar face legătura. Testare și reetichetare.',
        'Közvetlen szerződéses lehetőség a Coolblue Tilburg depójában.',
        'Możliwość stałej umowy w Coolblue Tilburg — testowanie i etykietowanie zwrotów.'
      ),
      tasks: ll(
        ['Retouren testen en inspecteren', 'Nieuwe productlabels aanbrengen', 'Verwerken in Coolblue-systeem'],
        ['Test & inspect returned electronics', 'Apply fresh barcode labels', 'Log item status in warehouse software'],
        ['Testare și verificare retururi electronice', 'Aplicare etichete noi', 'Înregistrare status în sistem'],
        ['Visszáru elektronika tesztelése', 'Új vonalkód címkék felrakása', 'Rögzítés a raktári rendszerben'],
        ['Testowanie zwróconej elektroniki', 'Naklejanie nowych etykiet', 'Rejestracja w systemie']
      ),
      requirements: ll(
        ['Nederlands spreken en lezen vereist', 'Interesse in direct vast contract', 'Nauwkeurig werken'],
        ['Dutch language required (system & team)', 'Open to direct permanent payroll', 'Eye for quality detail'],
        ['Olandeză obligatorie (sistem și echipă)', 'Interes pentru angajare directă', 'Atenție la detalii'],
        ['Holland nyelv kötelező', 'Nyitottság közvetlen szerződésre', 'Precíz munkavégzés'],
        ['Wymagany niderlandzki (system i zespół)', 'Chęć stałego zatrudnienia', 'Dokładność']
      ),
      dressCode: l(
        'S3 veiligheidsschoenen; blauw Coolblue vest verstrekt.',
        'S3 safety shoes; signature Coolblue vest supplied.',
        'Bocanci S3; vestă Coolblue asigurată.',
        'S3 cipő; Coolblue mellényt biztosítunk.',
        'Buty S3; kamizelka Coolblue na miejscu.',
      ),
      city: 'Tilburg',
      address: 'Zevenheuvelenweg 30, Tilburg',
      distanceKm: 3.6,
      dateISO: offsetDateISO(6),
      startTime: '08:00',
      endTime: '16:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 23.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 4,
      spotsLeft: 0,
      directPayEligible: false,
      instantConfirm: false,
      acceptedLanguages: ['NL', 'EN'],
    },

    // 15. XPO Logistics — High-Bay Reach Truck
    {
      id: 'shift-15',
      companyName: 'XPO Logistics',
      companyInitials: 'XP',
      companyColor: '#c92037',
      companyRating: 4.8,
      reviewCount: 165,
      photoKey: 'ept_forklift',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'Reachtruckchauffeur Hoogbouw (XPO Vossenberg)',
        'XPO High-Bay Reach Truck Operator',
        'Stivuitorist Reach Truck XPO Logistics',
        'XPO Magasraktári Targoncavezető',
        'Operator Wózka Wysokiego Składowania XPO'
      ),
      summary: l(
        'Hoogbouwpallets in- en uitslaan bij XPO Logistics Tilburg. Aantrekkelijk specialistenuurtarief.',
        'Operate high-bay reach trucks safely up to 11m racks at XPO Logistics Tilburg.',
        'Manipulare paleți la înălțime până la 11m în depozitul XPO Logistics Tilburg.',
        'Raklapok kezelése akár 11 méter magasságig az XPO Logistics tilburgi raktárában.',
        'Obsługa regałów wysokiego składowania do 11m w XPO Logistics Tilburg.'
      ),
      tasks: ll(
        ['Pallets in hoogbouw plaatsen', 'Scannercontrole van locaties', 'Dagelijkse truckcheck'],
        ['Store & retrieve high-bay pallets', 'Verify bin scans on terminal', 'Daily reach-truck check'],
        ['Depozitare paleți la înălțime', 'Confirmare locații în terminal', 'Verificare zilnică utilaj'],
        ['Raklapok betárolása magaspolcokra', 'Helyek szkennelése', 'Napi gépellenőrzés'],
        ['Skład i odbiór palet z regałów', 'Skanowanie lokalizacji', 'Codzienna kontrola wózka']
      ),
      requirements: ll(
        ['Geldig reachtruckcertificaat', 'Geen Nederlands vereist (EN / PL OK)', 'S3 schoenen verplicht'],
        ['Valid Dutch/EU reach truck license', 'No Dutch required (EN / PL / RO OK)', 'S3 safety boots required'],
        ['Certificat valid Reach Truck', 'Nu necesită olandeză', 'Bocanci S3 obligatorii'],
        ['Érvényes tolóoszlopos targonca jogosítvány', 'Holland nyelv nem szükséges', 'S3 cipő kötelező'],
        ['Ważne uprawnienia na wózek wysokiego składowania', 'Bez niderlandzkiego (EN / PL OK)', 'Buty S3']
      ),
      dressCode: l(
        'S3 werkschoenen en warme trui.',
        'S3 safety boots and warm work fleece.',
        'Bocanci S3 și bluză călduroasă de lucru.',
        'S3 cipő és meleg munkapulóver.',
        'Buty S3 i ciepły polar roboczy.',
      ),
      city: 'Tilburg',
      address: 'Asteriastraat 32, Tilburg',
      distanceKm: 4.8,
      dateISO: offsetDateISO(7),
      startTime: '06:00',
      endTime: '14:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 28,
      travelAllowancePerKm: 0.23,
      spotsTotal: 3,
      spotsLeft: 1,
      directPayEligible: true,
      instantConfirm: false,
      acceptedLanguages: ['EN', 'NL', 'PL', 'RO'],
    },

    // 16. Brabant Logistics Hub — Company-owned Production Dispatch Lead (Dutch required)
    {
      id: 'shift-16',
      companyName: 'Brabant Logistics Hub',
      companyInitials: 'BL',
      companyColor: '#1F1F26',
      companyRating: 4.9,
      reviewCount: 284,
      isCompanyOwned: true,
      photoKey: 'ept_forklift',
      dutchRequired: true,
      sector: 'production',
      workMode: 'flex',
      title: l(
        'Coördinator Verzendklaar & Kwaliteit',
        'Dispatch & Packing Quality Lead',
        'Coordonator Expediție & Calitate',
        'Kiszállítási és Minőségi Koordinátor',
        'Koordynator Pakowania i Wysyłki'
      ),
      summary: l(
        'Eindcontrole op uitgaande exportpallets, vrachtbrieven afhandelen en team ondersteunen in Tilburg.',
        'Lead quality audit on outbound export pallets, sign shipping manifests, and assist packing team.',
        'Verificare finală paleți export, semnare avize și coordonare echipă ambalare în Tilburg.',
        'Kimenő export raklapok végső ellenőrzése és szállítólevelek kezelése Tilburgban.',
        'Kontrola końcowa palet eksportowych, weryfikacja listów przewozowych w Tilburgu.'
      ),
      tasks: ll(
        ['Exportpallets inspecteren', 'Vrachtbrieven controleren met chauffeur', 'Inpakteam ondersteunen'],
        ['Audit finished export pallets', 'Verify CMR manifests with drivers', 'Support packing crew'],
        ['Auditare paleți export finali', 'Verificare documente CMR cu șoferii', 'Sprijin echipă ambalare'],
        ['Export raklapok ellenőrzése', 'CMR okmányok egyeztetése sofőrökkel', 'Csomagolók támogatása'],
        ['Audyt gotowych palet eksportowych', 'Weryfikacja dokumentów CMR', 'Wsparcie zespołu pakowania']
      ),
      requirements: ll(
        ['Nederlands & Engels vereist (documenten)', 'Ervaring als teamleider of coördinator', 'S3 schoenen'],
        ['Dutch & English required (manifest paperwork)', 'Warehouse lead or QA experience', 'S3 safety shoes'],
        ['Olandeză și engleză obligatorii (acte)', 'Experiență coordonare sau calitate', 'Bocanci S3'],
        ['Holland és angol nyelvtudás szükséges', 'Raktári koordinátori tapasztalat', 'S3 cipő'],
        ['Wymagany niderlandzki i angielski', 'Doświadczenie w koordynacji/kontroli', 'Buty S3']
      ),
      dressCode: l(
        'S3 veiligheidsschoenen en nette werkkleding.',
        'S3 boots and neat work attire.',
        'Bocanci S3 și ținută de lucru îngrijită.',
        'S3 cipő és rendezett munkaruha.',
        'Buty S3 i schludna odzież robocza.',
      ),
      city: 'Tilburg',
      address: 'Asteriastraat 18, Tilburg',
      distanceKm: 4.2,
      dateISO: offsetDateISO(8),
      startTime: '08:00',
      endTime: '16:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 31,
      travelAllowancePerKm: 0.23,
      spotsTotal: 3,
      spotsLeft: 1,
      directPayEligible: true,
      instantConfirm: false,
      acceptedLanguages: ['NL', 'EN'],
    },

    // Historical completed shifts for demo Earnings & DirectPay testing (dates < today)
    {
      id: 'shift-hist-1',
      companyName: 'PostNL',
      companyInitials: 'PN',
      companyColor: '#ea580c',
      companyRating: 4.9,
      reviewCount: 389,
      isCompanyOwned: true,
      photoKey: 'parcel_warehouse',
      dutchRequired: false,
      sector: 'logistics',
      workMode: 'flex',
      title: l(
        'PostNL Avond Sorteerder (Afgerond)',
        'PostNL Evening Sorter (Completed)',
        'Sortator Seară PostNL (Finalizată)',
        'PostNL Esti Válogató (Lezárt)',
        'Sortownia Wieczorna PostNL (Zakończona)'
      ),
      summary: l(
        'Afgeronde en goedgekeurde shift — direct klaar voor DirectPay!',
        'Completed and approved shift — ready to test DirectPay payout immediately!',
        'Tură finalizată și aprobată — disponibilă imediat pentru DirectPay!',
        'Befejezett és jóváhagyott műszak — azonnal tesztelhető DirectPay-jel!',
        'Zakończona i zatwierdzona zmiana — gotowa do wypłaty DirectPay!'
      ),
      tasks: ll(['Pakketten sorteren'], ['Sort parcels'], ['Sortare colete'], ['Csomagválogatás'], ['Sortowanie paczek']),
      requirements: ll(['S3 schoenen'], ['S3 safety shoes'], ['Bocanci S3'], ['S3 cipő'], ['Buty S3']),
      dressCode: l('S3 schoenen', 'S3 safety shoes', 'Bocanci S3', 'S3 cipő', 'Buty S3'),
      city: 'Tilburg',
      address: 'Zevenheuvelenweg 21, Tilburg',
      distanceKm: 3.4,
      dateISO: offsetDateISO(-3),
      startTime: '14:00',
      endTime: '22:30',
      durationHours: 8,
      breakMinutes: 30,
      timeOfDay: 'afternoon',
      hourlyRate: 18,
      travelAllowancePerKm: 0.23,
      spotsTotal: 8,
      spotsLeft: 0,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['EN', 'NL', 'PL', 'RO', 'HU'],
    },
    {
      id: 'shift-hist-2',
      companyName: 'Starbucks Utrecht',
      companyInitials: 'SB',
      companyColor: '#087a39',
      companyRating: 4.9,
      reviewCount: 196,
      photoKey: 'barista',
      dutchRequired: true,
      sector: 'hospitality',
      workMode: 'flex',
      title: l(
        'Barista Utrecht (Uitbetaald)',
        'Starbucks Barista Utrecht (Paid Out)',
        'Barista Starbucks (Plătită)',
        'Starbucks Barista (Kifizetve)',
        'Barista Starbucks (Wypłacono)'
      ),
      summary: l(
        'Eerdere shift uitbetaald via DirectPay.',
        'Previous shift already paid out via DirectPay.',
        'Tură anterioară plătită deja prin DirectPay.',
        'Korábbi műszak már kifizetve DirectPay-jel.',
        'Poprzednia zmiana wypłacona przez DirectPay.'
      ),
      tasks: ll(['Koffie bereiden'], ['Prepare espresso'], ['Preparare cafea'], ['Kávékészítés'], ['Parzenie kawy']),
      requirements: ll(['Nederlands vereist'], ['Dutch required'], ['Olandeză obligatorie'], ['Holland szükséges'], ['Wymagany niderlandzki']),
      dressCode: l('Zwarte pantalon', 'Black slacks', 'Pantaloni negri', 'Fekete nadrág', 'Czarne spodnie'),
      city: 'Utrecht',
      address: 'Stationshal 14, Utrecht',
      distanceKm: 63.0,
      dateISO: offsetDateISO(-10),
      startTime: '08:00',
      endTime: '16:00',
      durationHours: 7.5,
      breakMinutes: 30,
      timeOfDay: 'morning',
      hourlyRate: 16.5,
      travelAllowancePerKm: 0.23,
      spotsTotal: 4,
      spotsLeft: 0,
      directPayEligible: true,
      instantConfirm: true,
      acceptedLanguages: ['NL', 'EN'],
    },
  ];
}

export function createSeedData(): Pick<
  AppState,
  | 'shifts'
  | 'applications'
  | 'companyApplicants'
  | 'payouts'
  | 'threads'
  | 'savedShiftIds'
  | 'filters'
  | 'profile'
  | 'companyProfile'
> {
  const shifts = buildSeedShifts();

  const applications: ShiftApplication[] = [
    {
      id: 'app-selected-1',
      shiftId: 'shift-2',
      status: 'selected',
      appliedAt: new Date(Date.now() - 18000_000).toISOString(),
      note: 'S3 boots ready and available for gate briefing.',
    },
    {
      id: 'app-confirmed-1',
      shiftId: 'shift-1',
      status: 'confirmed',
      appliedAt: new Date(Date.now() - 86400_000).toISOString(),
    },
    {
      id: 'app-pending-1',
      shiftId: 'shift-15',
      status: 'pending',
      appliedAt: new Date(Date.now() - 43200_000).toISOString(),
      note: 'Valid Reach Truck license and S3 safety shoes ready.',
    },
    {
      id: 'app-approved-1',
      shiftId: 'shift-hist-1',
      status: 'approved',
      appliedAt: new Date(Date.now() - 4 * 86400_000).toISOString(),
      checkedInAt: new Date(Date.now() - 3 * 86400_000 - 8.5 * 3600_000).toISOString(),
      checkedOutAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
      workedMinutes: 480,
      breakMinutes: 30,
      grossEarnings: 168.0,
      travelCompensation: 1.56,
    },
    {
      id: 'app-paid-1',
      shiftId: 'shift-hist-2',
      status: 'paid',
      appliedAt: new Date(Date.now() - 11 * 86400_000).toISOString(),
      checkedInAt: new Date(Date.now() - 10 * 86400_000 - 8 * 3600_000).toISOString(),
      checkedOutAt: new Date(Date.now() - 10 * 86400_000).toISOString(),
      workedMinutes: 450,
      breakMinutes: 30,
      grossEarnings: 165.0,
      travelCompensation: 28.98,
      payoutId: 'payout-seed-1',
    },
  ];

  const companyApplicants: CompanyApplicant[] = [
    {
      id: 'ca-1',
      shiftId: 'shift-3',
      flexerName: 'Marek Kowalski',
      flexerInitials: 'MK',
      avatarColor: '#7C3AED',
      rating: 4.9,
      reliabilityScore: 99,
      completedShifts: 34,
      languages: ['PL', 'EN', 'NL'],
      certificates: ['EPT / Forklift Cert', 'VCA Safety', 'S3 Safety Shoes'],
      note: '4 years EPT & reach truck experience at Vossenberg. Available on time.',
      localizedNote: l(
        '4 jaar ervaring met EPT & reachtruck op Vossenberg. Op tijd beschikbaar.',
        '4 years EPT & reach truck experience at Vossenberg. Available on time.',
        '4 ani experiență pe EPT și stivuitor la Vossenberg. Disponibil la timp.',
        '4 év EPT és targonca tapasztalat Vossenbergben. Időben érkezem.',
        '4 lata doświadczenia na EPT w Vossenberg. Będę punktualnie.'
      ),
      status: 'pending',
      appliedAt: new Date(Date.now() - 2800_000).toISOString(),
    },
    {
      id: 'ca-2',
      shiftId: 'shift-4',
      flexerName: 'Andrei Popescu',
      flexerInitials: 'AP',
      avatarColor: '#087a39',
      rating: 4.8,
      reliabilityScore: 97,
      completedShifts: 21,
      languages: ['RO', 'EN'],
      certificates: ['S3 Safety Shoes'],
      note: 'Fast and accurate warehouse sticker & barcode labeling specialist.',
      localizedNote: l(
        'Snel en nauwkeurig met magazijnstickers en verzendlabels.',
        'Fast and accurate warehouse sticker & barcode labeling specialist.',
        'Rapid și atent la lipirea stickerelor și etichetelor de depozit.',
        'Gyors és pontos raktári matricázó és címkéző.',
        'Szybkie i dokładne oklejanie paczek oraz etykietowanie.'
      ),
      status: 'pending',
      appliedAt: new Date(Date.now() - 5400_000).toISOString(),
    },
    {
      id: 'ca-3',
      shiftId: 'shift-16',
      flexerName: 'Sanne de Vries',
      flexerInitials: 'SV',
      avatarColor: '#1F1F26',
      rating: 5.0,
      reliabilityScore: 100,
      completedShifts: 47,
      languages: ['NL', 'EN'],
      certificates: ['VCA Safety', 'First Aid (BHV)', 'S3 Safety Shoes'],
      note: 'Fluent Dutch & English dispatch lead with 5 years WMS experience.',
      localizedNote: l(
        'Vloeiend Nederlands & Engels, 5 jaar ervaring als logistiek coördinator.',
        'Fluent Dutch & English dispatch lead with 5 years WMS experience.',
        'Olandeză și engleză fluent, 5 ani experiență coordonare expediție.',
        'Folyékony holland és angol, 5 év raktárkoordinátori rutin.',
        'Biegły niderlandzki i angielski, 5 lat doświadczenia w wysyłce.'
      ),
      status: 'pending',
      appliedAt: new Date(Date.now() - 9200_000).toISOString(),
    },
    {
      id: 'ca-4',
      shiftId: 'shift-2',
      flexerName: 'László Nagy',
      flexerInitials: 'LN',
      avatarColor: '#8B5CF6',
      rating: 4.9,
      reliabilityScore: 98,
      completedShifts: 19,
      languages: ['HU', 'EN', 'NL'],
      certificates: ['Driver License B', 'S3 Safety Shoes'],
      note: 'Ready for the full 8-hour PostNL parcel sorting shift.',
      localizedNote: l(
        'Klaar voor de volledige 8-uurs PostNL pakketsorteer-shift.',
        'Ready for the full 8-hour PostNL parcel sorting shift.',
        'Pregătit pentru tura completă de 8 ore la sortare colete PostNL.',
        'Készen állok a teljes 8 órás PostNL csomagválogató műszakra.',
        'Gotowy na pełną 8-godzinną zmianę w sortowni PostNL.'
      ),
      status: 'pending',
      appliedAt: new Date(Date.now() - 14000_000).toISOString(),
    },
    {
      id: 'ca-5',
      shiftId: 'shift-2',
      flexerName: 'Elena Ionescu',
      flexerInitials: 'EI',
      avatarColor: '#0752d3',
      rating: 4.9,
      reliabilityScore: 99,
      completedShifts: 28,
      languages: ['RO', 'EN', 'NL'],
      certificates: ['S3 Safety Shoes'],
      note: 'Checked in live at PostNL Dock 4.',
      localizedNote: l(
        'Live ingecheckt bij PostNL Dock 4.',
        'Checked in live at PostNL Dock 4.',
        'Check-in activ la rampa 4 PostNL.',
        'Élőben bejelentkezve a PostNL 4-es kapunál.',
        'Zameldowana na żywo przy rampie 4 PostNL.'
      ),
      status: 'checked_in',
      appliedAt: new Date(Date.now() - 90000_000).toISOString(),
    },
    {
      id: 'ca-6',
      shiftId: 'shift-3',
      flexerName: 'Tomasz Nowak',
      flexerInitials: 'TN',
      avatarColor: '#6D28D9',
      rating: 4.8,
      reliabilityScore: 96,
      completedShifts: 16,
      languages: ['PL', 'EN'],
      certificates: ['EPT / Forklift Cert', 'S3 Safety Shoes'],
      note: 'Confirmed EPT Driver for ID Logistics morning shift.',
      localizedNote: l(
        'Bevestigde EPT-chauffeur voor ID Logistics ochtendshift.',
        'Confirmed EPT Driver for ID Logistics morning shift.',
        'Operator EPT confirmat pentru tura de dimineață ID Logistics.',
        'Megerősített EPT-vezető az ID Logistics reggeli műszakára.',
        'Potwierdzony operator EPT na poranną zmianę ID Logistics.'
      ),
      status: 'accepted',
      appliedAt: new Date(Date.now() - 96000_000).toISOString(),
    },
    {
      id: 'ca-7',
      shiftId: 'shift-hist-1',
      flexerName: 'Pieter Bakker',
      flexerInitials: 'PB',
      avatarColor: '#1F1F26',
      rating: 4.9,
      reliabilityScore: 98,
      completedShifts: 39,
      languages: ['NL', 'EN'],
      certificates: ['VCA Safety', 'S3 Safety Shoes'],
      note: 'Finished evening PostNL parcel sorting at Dock 6.',
      localizedNote: l(
        'Avondshift pakketsortering bij Dock 6 afgerond.',
        'Finished evening PostNL parcel sorting at Dock 6.',
        'Am finalizat tura de seară la sortare colete PostNL.',
        'Esti PostNL csomagválogatás befejezve a 6-os kapunál.',
        'Zakończona wieczorna zmiana sortowania w PostNL.'
      ),
      status: 'hours_submitted',
      appliedAt: new Date(Date.now() - 300000_000).toISOString(),
      workedHours: 8,
      breakMinutes: 30,
      totalCost: 168.0,
    },
    {
      id: 'ca-8',
      shiftId: 'shift-hist-1',
      flexerName: 'Ioana Radu',
      flexerInitials: 'IR',
      avatarColor: '#087a39',
      rating: 4.9,
      reliabilityScore: 100,
      completedShifts: 25,
      languages: ['RO', 'EN'],
      certificates: ['S3 Safety Shoes'],
      note: 'All roll-cages scanned and staged cleanly.',
      localizedNote: l(
        'Alle rolcontainers gescand en netjes klaargezet.',
        'All roll-cages scanned and staged cleanly.',
        'Toate cuștile de colete au fost scanate și așezate.',
        'Minden kocsi szkennelve és rendezve.',
        'Wszystkie wózki zeskanowane i przygotowane.'
      ),
      status: 'hours_submitted',
      appliedAt: new Date(Date.now() - 310000_000).toISOString(),
      workedHours: 7.5,
      breakMinutes: 30,
      totalCost: 157.5,
    },
  ];

  const payouts: PayoutRecord[] = [
    {
      id: 'payout-seed-1',
      createdAt: new Date(Date.now() - 9 * 86400_000).toISOString(),
      type: 'directpay',
      applicationIds: ['app-paid-1'],
      grossAmount: 193.98,
      feeAmount: 0,
      netAmount: 193.98,
      ibanMasked: 'NL48 •••• •••• 4519',
      status: 'paid',
    },
  ];

  const threads: ChatThread[] = [
    {
      id: 'thread-support',
      title: 'Extra Shift Support (Tilburg)',
      subtitle: l(
        'Vragen over shifts, DirectPay of vast werk',
        'Questions about shifts, DirectPay or payroll',
        'Întrebări despre ture, DirectPay sau angajare',
        'Kérdések műszakokról, DirectPay-ről vagy munkáról',
        'Pytania o zmiany, DirectPay lub stałą pracę'
      ),
      initials: 'ES',
      accentColor: '#7C3AED',
      isSupport: true,
      unreadCount: 1,
      messages: [
        {
          id: 'msg-1',
          sender: 'counterparty',
          text: 'Welcome to Extra Shift. Companies hire and pay you directly. Write to us in English or Dutch.',
          localizedText: l(
            'Welkom bij Extra Shift. Bedrijven nemen je aan en betalen je direct. Schrijf ons in het Nederlands of Engels.',
            'Welcome to Extra Shift. Companies hire and pay you directly. Write to us in English or Dutch.',
            'Bine ai venit la Extra Shift. Firmele te angajează și te plătesc direct. Scrie-ne în RO, EN, NL, HU sau PL.',
            'Üdv az Extra Shiftben. A cégek foglalkoztatnak és fizetnek közvetlenül. Írj EN, NL, RO, HU vagy PL nyelven.',
            'Witamy w Extra Shift. Firmy zatrudniają i płacą bezpośrednio. Napisz po PL, EN, NL, RO lub HU.'
          ),
          timestamp: new Date(Date.now() - 3600_000).toISOString(),
        },
      ],
    },
    {
      id: 'thread-thuisbezorgd',
      title: 'Thuisbezorgd.nl Dispatch',
      subtitle: l(
        'Fietskoerier • Bevestigd vandaag',
        'Bike Delivery Courier • Confirmed today',
        'Curier Bicicletă • Confirmat azi',
        'Kerékpáros Futár • Ma megerősítve',
        'Kurier Rowerowy • Potwierdzony dziś'
      ),
      initials: 'TB',
      accentColor: '#ea580c',
      shiftId: 'shift-1',
      unreadCount: 0,
      messages: [
        {
          id: 'msg-2',
          sender: 'counterparty',
          text: 'Hi {name}! Your Thuisbezorgd.nl delivery shift starts at 17:00 from Spoorlaan 348. Pick up your thermal backpack 10 mins before start!',
          localizedText: l(
            'Hoi {name}! Jouw Thuisbezorgd.nl bezorgshift start om 17:00 bij Spoorlaan 348. Haal je thermotas 10 min voor start op!',
            'Hi {name}! Your Thuisbezorgd.nl delivery shift starts at 17:00 from Spoorlaan 348. Pick up your thermal backpack 10 mins before start!',
            'Salut Alex! Tura ta Thuisbezorgd.nl începe la 17:00 din Spoorlaan 348. Ridică rucsacul termoizolant cu 10 min înainte!',
            'Szia Alex! A Thuisbezorgd.nl műszakod 17:00-kor indul a Spoorlaan 348 alól. Vedd fel a táskád 10 perccel előtte!',
            'Cześć Alex! Twoja zmiana Thuisbezorgd.nl zaczyna się o 17:00 ze Spoorlaan 348. Odbierz plecak 10 min wcześniej!'
          ),
          timestamp: new Date(Date.now() - 7200_000).toISOString(),
        },
      ],
    },
    {
      id: 'thread-postnl',
      title: 'PostNL Sorting Hub',
      subtitle: l(
        'Pakketsorteercentrum • Open shifts',
        'Parcel Sorting Hub • Open shifts',
        'Centru Sortare Colete • Ture deschise',
        'Csomagválogató Központ • Nyitott műszakok',
        'Centrum Sortowania Paczek • Otwarte zmiany'
      ),
      initials: 'PN',
      accentColor: '#1F1F26',
      shiftId: 'shift-2',
      unreadCount: 0,
      messages: [
        {
          id: 'msg-3',
          sender: 'counterparty',
          text: 'Hi! Remember to bring your S3 safety shoes for the 8-hour parcel sorting shift. No Dutch required — English briefing is provided at Gate 2.',
          localizedText: l(
            'Hoi! Vergeet je S3 veiligheidsschoenen niet voor de 8-uurs pakketsorteer-shift. Engelse briefing is bij Poort 2.',
            'Hi! Remember to bring your S3 safety shoes for the 8-hour parcel sorting shift. No Dutch required — English briefing is provided at Gate 2.',
            'Salut! Nu uita bocancii S3 pentru tura de 8 ore la sortare colete. Nu e nevoie de olandeză — instructajul în engleză e la Poarta 2.',
            'Szia! Ne felejtsd el az S3 munkavédelmi cipőt a 8 órás műszakra. Holland nyelv nem szükséges — angol eligazítás a 2-es kapunál.',
            'Cześć! Zabierz buty S3 na 8-godzinną zmianę. Język niderlandzki nie jest wymagany — odprawa po angielsku przy Bramie 2.'
          ),
          timestamp: new Date(Date.now() - 10800_000).toISOString(),
        },
      ],
    },
  ];

  return {
    profile: { ...DEFAULT_PROFILE },
    companyProfile: { ...DEFAULT_COMPANY_PROFILE },
    savedShiftIds: ['shift-3', 'shift-4', 'shift-5'],
    shifts,
    applications,
    companyApplicants,
    payouts,
    threads,
    filters: { ...DEFAULT_FILTERS },
  };
}
