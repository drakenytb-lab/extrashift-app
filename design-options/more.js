const SHIFTS = [
  {
    live: true,
    company: 'Harbour Kitchen',
    initials: 'HK',
    city: 'Rotterdam',
    when: 'Sat · 18:00–23:00',
    pay: '€18,00',
    oldPay: '€16,50',
    total: '~€90',
    net: '€12,24 net',
    photo: '../assets/shifts/hospitality-kitchen.jpg',
  },
  {
    live: false,
    company: 'Noord Dock',
    initials: 'ND',
    city: 'Rotterdam',
    when: 'Sat · 08:00–16:00',
    pay: '€17,50',
    total: '~€140',
    net: '€11,90 net',
    photo: '../assets/shifts/parcel-warehouse.jpg',
  },
  {
    live: false,
    company: 'Hotel Maas',
    initials: 'HM',
    city: 'Rotterdam',
    when: 'Sat · 10:00–15:00',
    pay: '€16,50',
    total: '~€82',
    net: '€11,22 net',
    photo: '../assets/shifts/hotel.jpg',
  },
];

function liveBadge() {
  return '<span class="live"><i></i> LIVE 👷</span>';
}

function cardA(shift, payMode) {
  const live = shift.live ? liveBadge() : '';
  let payHtml = `<div class="payline"><strong>${shift.pay}</strong><span>/hr</span></div>`;
  let extra = '';
  let onPhoto = '';
  if (payMode === 'p2') extra = `<p class="sub">${shift.total} for the shift</p>`;
  if (payMode === 'p3') extra = `<p class="sub">${shift.net} · estimate</p>`;
  if (payMode === 'p4') {
    payHtml = '';
    onPhoto = `<span class="paychip">${shift.pay}<small>/hr</small></span>`;
  }
  if (payMode === 'p5' && shift.live) {
    payHtml = `<div class="payline up"><strong>${shift.oldPay}</strong><em>↑</em><strong>${shift.pay}</strong><span>/hr</span></div>`;
  }
  return `
    <article class="card">
      <div class="cover" style="background-image:url('${shift.photo}')">
        ${live}
        ${onPhoto}
        <span class="logo">${shift.initials}</span>
      </div>
      <div class="pad">
        <div class="row">
          ${payHtml || '<span></span>'}
          <button type="button">Apply</button>
        </div>
        ${extra}
        <p class="meta">${shift.when}</p>
        <p class="meta">${shift.city} · ${shift.company}</p>
      </div>
    </article>`;
}

function tabs(kind) {
  if (kind === 'm2') {
    return `
      <nav class="tabs tabs-5">
        <span class="on"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>Find</span>
        <span><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>Money</span>
        <span class="record"><b></b>LIVE</span>
        <span><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4"/></svg>Mine</span>
        <span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"/></svg>Account</span>
      </nav>`;
  }
  if (kind === 'm4') {
    return `
      <nav class="dock">
        <span class="on"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></span>
        <span class="dock-live"><i></i><svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM8 8V6a4 4 0 0 1 8 0v2"/></svg></span>
        <span><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg></span>
        <span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"/></svg></span>
      </nav>`;
  }
  return `
    <nav class="tabs">
      <span class="on"><svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM8 8V6a4 4 0 0 1 8 0v2"/></svg>Shifts</span>
      <span><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>Money</span>
      <span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"/></svg>Account</span>
    </nav>`;
}

function headerFor(kind) {
  if (kind === 'm1') {
    return `
      <header class="seg">
        <span class="on">Find</span>
        <span class="live-tab"><i class="dot"></i> LIVE 👷</span>
        <span>My shifts</span>
      </header>`;
  }
  if (kind === 'm3') {
    return `
      <header class="revo">
        <div class="revo-top">
          <span class="avatar">AW</span>
          <div>
            <p class="hello">Good evening</p>
            <p class="name">Alex</p>
          </div>
        </div>
        <div class="search">Search role or city</div>
        <div class="chips">
          <span class="on">Today</span><span>Kitchen</span><span>Warehouse</span><span>Hotel</span><span>Nearby</span>
        </div>
      </header>`;
  }
  return '';
}

const NAVS = [
  { id: 'm1', code: 'M1', name: 'Current' },
  { id: 'm2', code: 'M2', name: 'Center LIVE' },
  { id: 'm3', code: 'M3', name: 'Revolut header' },
  { id: 'm4', code: 'M4', name: 'Icon dock' },
];

const PAYS = [
  { id: 'p1', code: 'P1', name: 'Gross only' },
  { id: 'p2', code: 'P2', name: 'Plus total' },
  { id: 'p3', code: 'P3', name: 'Plus net' },
  { id: 'p4', code: 'P4', name: 'Pay on photo' },
  { id: 'p5', code: 'P5', name: 'Pay going up' },
];

function listPhone(item, kind) {
  const mode = kind === 'pay' ? item.id : 'p1';
  const nav = kind === 'nav' ? item.id : 'm1';
  const cards = SHIFTS.map((shift) => cardA(shift, mode)).join('');
  return `
    <section class="phone">
      <div class="screen">
        <p class="label"><b>${item.code}</b> ${item.name}</p>
        ${headerFor(nav)}
        <div class="list">${cards}</div>
        ${tabs(nav)}
      </div>
    </section>`;
}

function plansPhone(item) {
  const body =
    item.id === 'l1'
      ? plansStacked()
      : item.id === 'l2'
        ? planToggle()
        : planTable();
  return `
    <section class="phone">
      <div class="screen plans">
        <p class="label"><b>${item.code}</b> ${item.name}</p>
        <header class="plan-head">
          <p class="kicker">For businesses</p>
          <h1>Pricing</h1>
          <p>Workers always use Extra Shift for free.</p>
        </header>
        <div class="plan-body">${body}</div>
      </div>
    </section>`;
}

function plansStacked() {
  return `
    <article class="plan featured">
      <p class="tag">Launch partner</p>
      <h2>3 months free</h2>
      <p>Then €25 per completed placement.</p>
      <p class="zero">No-show = €0</p>
    </article>
    <article class="plan">
      <p class="tag">Pay per placement</p>
      <h2>€25</h2>
      <p>Per completed placement. No subscription.</p>
      <p class="zero">No-show = €0</p>
    </article>
    <article class="plan">
      <p class="tag">Live add-on</p>
      <h2>€29<span>/month</span></h2>
      <p class="example">Example price</p>
      <p>Urgent same-day shifts, pushed to nearby workers.</p>
    </article>`;
}

function planToggle() {
  return `
    <div class="toggle"><span class="on">Launch partner</span><span>Pay per placement</span></div>
    <article class="plan featured tall">
      <p class="tag">Selected</p>
      <h2>3 months free</h2>
      <p>Then €25 per completed placement. No subscription during the free months.</p>
      <p class="zero">No-show = €0. Workers never pay.</p>
      <button type="button">Choose launch partner</button>
    </article>
    <p class="aside">Live add-on €29/month · <b>example price</b>. Urgent same-day shifts, pushed to nearby workers.</p>`;
}

function planTable() {
  return `
    <table>
      <thead><tr><th></th><th>Launch</th><th>€25</th><th>Live</th></tr></thead>
      <tbody>
        <tr><td>Free period</td><td>3 months</td><td>—</td><td>—</td></tr>
        <tr><td>Subscription</td><td>No</td><td>No</td><td>€29/mo</td></tr>
        <tr><td>Completed placement</td><td>€25 after</td><td>€25</td><td>—</td></tr>
        <tr><td>No-show</td><td>€0</td><td>€0</td><td>—</td></tr>
        <tr><td>Push to nearby</td><td>—</td><td>—</td><td>Yes</td></tr>
        <tr><td>Workers</td><td>Free</td><td>Free</td><td>Free</td></tr>
      </tbody>
    </table>
    <p class="aside">Live column price is an <b>example price</b>.</p>`;
}

const PLANS = [
  { id: 'l1', code: 'L1', name: 'Three cards' },
  { id: 'l2', code: 'L2', name: 'Plan + toggle' },
  { id: 'l3', code: 'L3', name: 'Table' },
];

const params = new URLSearchParams(location.search);
const set = (params.get('set') || 'nav').toLowerCase();
const only = (params.get('v') || 'all').toLowerCase();
const catalog = set === 'pay' ? PAYS : set === 'price' ? PLANS : NAVS;
const shown = only === 'all' ? catalog : catalog.filter((item) => item.id === only);
const stage = document.getElementById('stage');
document.body.className = only === 'all' ? 'compare' : 'single';
stage.innerHTML = shown
  .map((item) => (set === 'price' ? plansPhone(item) : listPhone(item, set)))
  .join('');
document.title = `${set} ${only}`;
