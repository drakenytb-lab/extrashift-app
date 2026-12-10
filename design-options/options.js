const SHIFTS = [
  {
    live: true,
    title: 'Kitchen service',
    company: 'Harbour Kitchen',
    initials: 'HK',
    city: 'Rotterdam',
    when: 'Sat · 18:00–23:00',
    pay: '€18,00',
    photo: '../assets/shifts/hospitality-kitchen.jpg',
    sector: 'Hospitality',
    strip: '#7C3AED',
  },
  {
    live: false,
    title: 'Warehouse pick',
    company: 'Noord Dock',
    initials: 'ND',
    city: 'Rotterdam',
    when: 'Sat · 08:00–16:00',
    pay: '€17,50',
    photo: '../assets/shifts/parcel-warehouse.jpg',
    sector: 'Warehouse',
    strip: '#4F46E5',
  },
  {
    live: false,
    title: 'Hotel housekeeping',
    company: 'Hotel Maas',
    initials: 'HM',
    city: 'Rotterdam',
    when: 'Sat · 10:00–15:00',
    pay: '€16,50',
    photo: '../assets/shifts/hotel.jpg',
    sector: 'Hospitality',
    strip: '#0F766E',
  },
];

const OPTIONS = [
  { id: 'a', code: 'A', name: 'Photo cover' },
  { id: 'b', code: 'B', name: 'Compact row' },
  { id: 'c', code: 'C', name: 'Full-bleed' },
  { id: 'd', code: 'D', name: 'No photo' },
];

function liveBadge() {
  return `<span class="live"><i></i> LIVE 👷</span>`;
}

function logo(shift, klass = 'logo') {
  return `<span class="${klass}" aria-hidden="true">${shift.initials}</span>`;
}

function cardA(shift) {
  return `
    <article class="card card-a">
      <div class="cover-a" style="background-image:url('${shift.photo}')">
        ${shift.live ? liveBadge() : ''}
        <span class="logo-badge">${logo(shift)}</span>
      </div>
      <div class="pad">
        <div class="foot tight">
          <div class="payline"><strong>${shift.pay}</strong><span>/hr</span></div>
          <button type="button">Apply</button>
        </div>
        <p class="when">${shift.when}</p>
        <p class="where">${shift.city} · ${shift.company}</p>
      </div>
    </article>`;
}

function cardB(shift) {
  return `
    <article class="card card-b">
      <div class="thumb" style="background-image:url('${shift.photo}')">
        ${logo(shift, 'logo logo-sm')}
      </div>
      <div class="b-main">
        ${shift.live ? liveBadge() : `<span class="sector">${shift.sector}</span>`}
        <p class="when">${shift.when} · ${shift.city}</p>
        <p class="co">${shift.company}</p>
      </div>
      <div class="b-pay">
        <strong>${shift.pay}</strong>
        <span>/hr</span>
        <button type="button">Apply</button>
      </div>
    </article>`;
}

function cardC(shift) {
  return `
    <article class="card card-c" style="background-image:url('${shift.photo}')">
      <div class="shade">
        <div class="c-top">
          ${shift.live ? liveBadge() : `<span class="sector light">${shift.sector}</span>`}
          ${logo(shift, 'logo logo-on-dark')}
        </div>
        <div>
          <div class="payline light"><strong>${shift.pay}</strong><span>/hr</span></div>
          <p class="when light">${shift.when} · ${shift.city}</p>
          <div class="foot">
            <span class="co light">${shift.company}</span>
            <button type="button" class="ghost">Apply</button>
          </div>
        </div>
      </div>
    </article>`;
}

function cardD(shift) {
  return `
    <article class="card card-d">
      <div class="strip" style="background:${shift.strip}"></div>
      <div class="d-body">
        <div class="d-top">
          ${logo(shift)}
          <div>
            <p class="co">${shift.company}</p>
            <p class="when">${shift.when} · ${shift.city}</p>
          </div>
          ${shift.live ? liveBadge() : ''}
        </div>
        <div class="foot">
          <div class="payline"><strong>${shift.pay}</strong><span>/hr</span></div>
          <button type="button">Apply</button>
        </div>
      </div>
    </article>`;
}

const RENDER = { a: cardA, b: cardB, c: cardC, d: cardD };

function phone(option) {
  const cards = SHIFTS.map(RENDER[option.id]).join('');
  return `
    <section class="phone" id="option-${option.id}" data-option="${option.id}">
      <div class="screen">
        <p class="label"><b>${option.code}</b> ${option.name}</p>
        <header class="seg">
          <span class="on">Find</span>
          <span class="live-tab"><i class="dot"></i> LIVE 👷</span>
          <span>My shifts</span>
        </header>
        <div class="list">${cards}</div>
        <nav class="tabs">
          <span class="on"><svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM8 8V6a4 4 0 0 1 8 0v2"/></svg>Shifts</span>
          <span><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>Money</span>
          <span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"/></svg>Account</span>
        </nav>
      </div>
    </section>`;
}

const params = new URLSearchParams(location.search);
const only = (params.get('v') || 'all').toLowerCase();
const stage = document.getElementById('stage');
const shown = only === 'all' ? OPTIONS : OPTIONS.filter((item) => item.id === only);
document.body.className = only === 'all' ? 'compare' : 'single';
stage.innerHTML = shown.map(phone).join('');
document.title = only === 'all' ? 'A B C D' : `Option ${only.toUpperCase()}`;
