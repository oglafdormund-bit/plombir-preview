const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');
const search = document.querySelector('#site-search');
const query = document.querySelector('#search-query');
const results = document.querySelector('#search-results');
const searchStatus = document.querySelector('#search-status');

const sections = [...document.querySelectorAll('main > section[id]')];
const route = new URLSearchParams(location.search);
const requestedPage = route.get('page') || document.documentElement.dataset.screen;
const pageId = requestedPage === 'visit' ? 'contacts' : requestedPage;
const openedPage = sections.find(section => section.id === pageId);

function hrefFor(id, separatePage = false) {
  const target = document.getElementById(id);
  const section = sections.find(item => item.contains(target));
  const home = 'index.html';
  const clean = document.documentElement.hasAttribute('data-published');

  if (id === 'home') return home;
  if (id === 'booking' && (separatePage || openedPage) &&
      !['contacts', 'visit'].includes(openedPage?.id)) {
    return (clean ? 'kontakty/' : home + '?page=contacts') + '#booking';
  }
  if (!section) return location.pathname + location.search + '#' + id;
  if (section === openedPage && !separatePage) return location.pathname + location.search + '#' + id;
  if (separatePage || openedPage || section.hasAttribute('data-page-only') || target.closest('[data-inner-only]')) {
    const path = clean && section.dataset.route ? section.dataset.route : home + '?page=' + section.id;
    return path + (section === target ? '' : '#' + id);
  }
  return '#' + id;
}

if (openedPage) {
  document.documentElement.dataset.page = openedPage.id;
  document.querySelectorAll('main > section').forEach(section => {
    section.hidden = section !== openedPage;
  });
  const sectionHeading = document.getElementById(openedPage.getAttribute('aria-labelledby'));
  const heading = document.createElement('h1');
  heading.id = sectionHeading.id;
  heading.className = 'page-title';
  heading.append(...sectionHeading.childNodes);
  sectionHeading.replaceWith(heading);
  document.title = heading.textContent + ' — Пломбир';
  const breadcrumb = document.querySelector('.breadcrumb');
  breadcrumb.hidden = false;
  breadcrumb.querySelector('[aria-current]').textContent = heading.textContent;
  if (openedPage.classList.contains('service-detail')) {
    const catalog = document.createElement('a');
    catalog.href = hrefFor('service-catalog', true);
    catalog.textContent = 'Услуги';
    breadcrumb.querySelector('[aria-current]').before(catalog);
  }
}

if (openedPage?.id === 'contacts') {
  document.querySelector('#contact-route').append(document.querySelector('.visit-map-frame'));
  const booking = document.querySelector('#booking');
  booking.querySelector('[data-home-booking]').hidden = true;
  booking.querySelector('[data-contacts-booking]').hidden = false;
  booking.setAttribute('aria-labelledby', 'contact-booking-title');
  booking.querySelector('.callback-form').setAttribute('aria-labelledby', 'contact-booking-title');
  booking.querySelector('#callback-title').hidden = true;
  openedPage.append(booking);
  if (requestedPage === 'visit') {
    location.replace(hrefFor(location.hash === '#booking' ? 'booking' : 'contact-entry', true));
  }
}

// Old shared links can still identify content that moved to another page.
if (requestedPage && !openedPage) {
  const legacyTarget = document.getElementById(requestedPage);
  if (legacyTarget && sections.some(section => section.contains(legacyTarget))) {
    location.replace(hrefFor(legacyTarget.id, true));
  }
}
if (location.hash && requestedPage !== 'visit') {
  const oldId = location.hash.slice(1);
  const target = document.getElementById(oldId === 'appointment' ? 'first-visit' : oldId);
  const destination = sections.find(section => section.contains(target));
  if (destination && (openedPage !== destination &&
      (openedPage || destination.hasAttribute('data-page-only')) || oldId === 'appointment')) {
    location.replace(hrefFor(target.id));
  }
}

const sampleCount = Number(route.get('sample'));
if (openedPage?.id === 'doctors' && [2, 5, 7].includes(sampleCount)) {
  openedPage.dataset.teamSample = '';
  const sampleNav = document.querySelector('.team-sample');
  const grid = openedPage.querySelector('.doctor-grid');
  const template = document.querySelector('#doctor-sample');
  sampleNav.hidden = false;
  sampleNav.querySelector('[href$="sample=' + sampleCount + '"]').setAttribute('aria-current', 'page');
  for (let position = grid.children.length + 1; position <= sampleCount; position++) {
    const card = template.content.cloneNode(true);
    card.querySelector('h3').textContent = 'Врач ' + position;
    grid.append(card);
  }
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  const id = link.hash.slice(1);
  if (link.hasAttribute('data-page-link') && openedPage?.id === id) {
    if (!link.closest('.main-nav, .site-footer')) {
      link.hidden = true;
      return;
    }
    link.setAttribute('aria-current', 'page');
  }
  link.href = hrefFor(id, link.hasAttribute('data-page-link'));
});

function withSelection(href, {service, doctor} = {}) {
  const url = new URL(href, document.baseURI);
  if (service) url.searchParams.set('service', service);
  if (doctor) url.searchParams.set('doctor', doctor);
  return url.href;
}

const doctorsByDirection = new Map();
for (const service of document.querySelectorAll('.service-detail')) {
  const doctors = [];
  for (const option of service.querySelectorAll('[data-service-doctor]')) {
    const profile = document.getElementById(option.dataset.serviceDoctor);
    if (!profile) {
      option.hidden = true;
      continue;
    }
    doctors.push(profile.id);
    const name = profile.querySelector('h3').textContent;
    option.querySelector('.service-doctor-name').textContent = name;
    option.querySelector('.service-doctor').append(profile.querySelector('.profile-role').cloneNode(true), profile.querySelector('.profile-schedule').cloneNode(true));
    const bookingLink = option.querySelector('a[href$="#booking"]');
    const profileLink = option.querySelector('[data-service-profile]');
    bookingLink.dataset.bookDoctor = profile.id;
    profileLink.href = withSelection(hrefFor(profile.id, true), {service: service.id});
    for (const link of [bookingLink, profileLink]) link.setAttribute('aria-label', `${link.textContent.trim()} — ${name}`);
  }
  doctorsByDirection.set(directionFor(service), doctors);
}

function directionFor(service) {
  if (!service) return '';
  if (service.classList.contains('service-detail')) return service.id.replace(/^service-/, '');
  const rate = document.getElementById(service.querySelector('[data-price-item]')?.dataset.priceItem);
  return rate?.closest('tbody[data-direction]')?.dataset.direction;
}

function bookingChoice(params) {
  const service = document.getElementById(params.get('service') || '');
  const doctor = document.getElementById(params.get('doctor') || '');
  const chosenService = service?.matches('.service, .service-detail') ? service : null;
  const chosenDoctor = doctor?.matches('.team-profile') ? doctor : null;
  return {
    service: chosenService,
    doctor: chosenDoctor && (!chosenService || doctorsByDirection.get(directionFor(chosenService))?.includes(chosenDoctor.id))
      ? chosenDoctor : null,
  };
}

const {service: selectedService} = bookingChoice(route);
const selection = document.querySelector('.booking-selection');
const booking = document.querySelector('#booking');
const bookingDialog = document.querySelector('#booking-dialog');
const callbackForm = document.querySelector('.callback-form');

function renderBooking(params) {
  const {service, doctor} = bookingChoice(params);
  selection.replaceChildren();
  for (const [label, value] of [
    ['Услуга', service?.querySelector('.service-name, h1, h2')?.textContent.trim()],
    ['Врач', doctor?.querySelector('h3')?.textContent.trim()],
  ]) {
    if (!value) continue;
    const line = document.createElement('p');
    const field = document.createElement('strong');
    field.textContent = label;
    line.append(field, ' ', value);
    selection.append(line);
  }
  selection.hidden = !selection.childElementCount;
}

function setBookingLink(link, data) {
  const home = new URL(location.href);
  home.search = '';
  home.hash = 'booking';
  link.href = withSelection(openedPage ? hrefFor('booking', true) : home, data);
  link.dataset.openBooking = '';
  if (openedPage) link.setAttribute('aria-haspopup', 'dialog');
}

for (const link of document.querySelectorAll('main a[href$="#booking"]')) {
  const service = link.closest('.service, .service-detail');
  const doctor = link.closest('.team-profile, .doctor-card');
  const profile = link.dataset.bookDoctor || doctor?.querySelector('a[href*="#profile-"]')?.hash.slice(1) || doctor?.id;
  const inherited = profile && doctorsByDirection.get(directionFor(selectedService))?.includes(profile) ? selectedService : null;
  const chosenService = link.dataset.bookService || service?.id || inherited?.id;
  if (chosenService || profile) setBookingLink(link, {service: chosenService, doctor: profile});
}

function plainClick(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-open-booking]');
  if (!link || !plainClick(event)) return;
  event.preventDefault();
  renderBooking(new URL(link.href).searchParams);
  if (!openedPage) {
    if (link.href !== location.href) history.pushState(null, '', link.href);
    const destination = matchMedia('(max-width: 780px)').matches ? callbackForm : booking;
    destination.scrollIntoView({block:'start'});
    destination.focus({preventScroll:true});
  } else {
    bookingDialog.querySelector('.booking-dialog-form').append(callbackForm);
    bookingDialog.showModal();
  }
});

const checklist = document.querySelector('#before-visit p').textContent;
for (const node of document.querySelectorAll('.booking-preparation p, [data-visit-checklist]')) {
  node.textContent = checklist;
}
for (const node of document.querySelectorAll('[data-payment-methods]')) {
  node.textContent = document.querySelector('#payment-methods').textContent;
}
renderBooking(route);
if (!openedPage) window.addEventListener('popstate', () => renderBooking(new URLSearchParams(location.search)));

document.querySelector('[data-clinic-hours]').textContent = document.querySelector('#clinic-hours').textContent;
document.querySelector('#appeals-supervision').append(document.querySelector('#supervision ul').cloneNode(true));

function actionIcon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  const symbol = document.createElementNS(ns, 'use');
  icon.classList.add('action-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('viewBox', '0 0 24 24');
  symbol.setAttribute('href', '#icon-' + name);
  icon.append(symbol);
  return icon;
}

// shortcut: the clinic supplies the approved files, previews and file sizes when available.
for (const card of document.querySelectorAll('.document-card[data-pdf]')) {
  const title = card.querySelector('.document-title').textContent;
  const actions = document.createElement('div');
  actions.className = 'actions document-actions';

  function fileLink(name, url, options = {}) {
    const link = document.createElement('a');
    link.className = 'button ' + (options.download ? 'secondary' : 'primary');
    link.href = url;
    link.textContent = name;
    link.setAttribute('aria-label', name + ' — ' + title);
    if (options.download) {
      link.download = '';
      link.classList.add('action-link');
      link.prepend(actionIcon('download'));
    }
    actions.append(link);
  }

  fileLink('Открыть PDF', card.dataset.pdf);
  fileLink('Скачать PDF', card.dataset.pdf, {download: true});
  const hasWord = card.hasAttribute('data-fillable') && card.dataset.docx;
  if (hasWord) fileLink('Скачать DOCX', card.dataset.docx, {download: true});
  const meta = card.querySelector('.document-meta');
  meta.textContent = ['PDF', card.dataset.size, hasWord ? 'DOCX для заполнения' : ''].filter(Boolean).join(' · ');
  if (card.dataset.preview) {
    const image = new Image();
    image.src = card.dataset.preview;
    image.alt = '';
    image.loading = 'lazy';
    card.querySelector('.document-thumb').replaceChildren(image);
  }
  card.querySelector('.document-info').append(actions);
}

for (const link of document.querySelectorAll('a[href]')) {
  if (link.protocol === 'tel:' || link.protocol === 'mailto:') {
    if (link.querySelector('svg')) continue;
    link.classList.add('action-link');
    link.prepend(actionIcon(link.protocol === 'tel:' ? 'phone' : 'mail'));
  } else if (['https:', 'http:'].includes(link.protocol) && link.origin !== location.origin) {
    link.target = '_blank';
    link.relList.add('noopener', 'noreferrer');
    const label = link.getAttribute('aria-label');
    if (label) {
      link.setAttribute('aria-label', label + ' (новая вкладка)');
    } else {
      const note = document.createElement('span');
      note.className = 'sr-only';
      note.textContent = ' (новая вкладка)';
      link.append(note);
    }
    const iconTarget = link.querySelector('.visit-map-open') || link;
    iconTarget.classList.add('action-link');
    iconTarget.append(actionIcon('external'));
  }
}

if (openedPage && location.hash) {
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
}

const priceQuery = document.querySelector('#price-query');
const priceGroup = document.querySelector('#price-group');
const priceReset = document.querySelector('#price-reset');
const priceBook = document.querySelector('#price-book');
const priceDoctor = document.querySelector('#price-doctor');
const priceGroups = [...document.querySelectorAll('#prices tbody[data-direction]')];
const commonSearchTerms = [
  ['корон'], ['пломб'], ['чист', 'гигиен'], ['сним', 'рентген'],
  ['удал', 'вырв'], ['леч', 'терап'], ['имплант'], ['оплат', 'оплачив'],
];
for (const group of priceGroups) {
  priceGroup.add(new Option(group.querySelector('.price-group-title').textContent.trim(), group.dataset.direction));
}
for (const summary of document.querySelectorAll('[data-price-item]')) {
  const row = document.getElementById(summary.dataset.priceItem);
  if (!row) {
    summary.hidden = true;
    continue;
  }
  summary.textContent = row.cells[2].textContent + ' ₽';
  const condition = row.cells[0].querySelector('.price-condition');
  if (condition) summary.append(condition.cloneNode(true));
}

function fillRate(container, row, showUnit = false) {
  const [name, unit, amount] = row.cells;
  const label = document.createElement('span');
  const price = document.createElement('strong');
  const condition = name.querySelector('.price-condition');
  label.textContent = condition ? name.firstChild.textContent.trim() : name.textContent;
  if (condition) label.append(condition.cloneNode(true));
  price.textContent = amount.textContent + ' ₽';
  if (showUnit) price.append(' / ' + unit.textContent.replace(/^\*\s*/, ''));
  container.append(label, price);
}

for (const rate of document.querySelectorAll('[data-catalog-rate]')) {
  const row = document.getElementById(rate.dataset.catalogRate);
  if (row) fillRate(rate, row);
  else rate.hidden = true;
}
for (const list of document.querySelectorAll('[data-prices-from]')) {
  for (const row of document.querySelectorAll('#' + list.dataset.pricesFrom + ' [data-price-row]')) {
    if (list.hasAttribute('data-remaining-rates') &&
        list.closest('.catalog-card').querySelector('[data-catalog-rate]').dataset.catalogRate === row.id) continue;
    const item = document.createElement('li');
    fillRate(item, row, true);
    list.append(item);
  }
  if (list.hasAttribute('data-remaining-rates') && !list.children.length) list.closest('details').hidden = true;
}
for (const row of document.querySelectorAll('#prices [data-price-row]')) {
  const unit = document.createElement('span');
  unit.className = 'price-unit-mobile';
  unit.textContent = row.cells[1].textContent.replace(/^\*\s*/, '');
  row.cells[2].append(unit);
}
function filterPrices() {
  const words = searchTerms(priceQuery.value);
  let visible = 0;
  const matchingDirections = [];
  for (const group of priceGroups) {
    const directionMatches = !priceGroup.value || priceGroup.value === group.dataset.direction;
    let groupMatches = false;
    for (const row of group.querySelectorAll('[data-price-row]')) {
      const searchable = Array.from(row.cells, cell => cell.textContent).join(' ');
      row.hidden = !directionMatches || !matchesWords(searchable, words);
      if (!row.hidden) {
        groupMatches = true;
        visible++;
      }
    }
    group.hidden = !groupMatches;
    if (groupMatches) matchingDirections.push(group.dataset.direction);
  }
  document.querySelector('#price-empty').hidden = visible !== 0;
  document.querySelector('#prices .price-table').hidden = visible === 0;
  priceReset.hidden = !priceQuery.value && !priceGroup.value;
  const direction = priceGroup.value || (matchingDirections.length === 1 ? matchingDirections[0] : '');
  const service = direction ? 'service-' + direction : '';
  setBookingLink(priceBook, {service});
  const doctors = doctorsByDirection.get(direction) || [];
  if (direction && !doctors.length) {
    priceDoctor.href = document.querySelector('.call-button').href;
    priceDoctor.classList.add('action-link');
    priceDoctor.replaceChildren(actionIcon('phone'), 'Уточнить, кто принимает');
  } else {
    const target = doctors.length > 1 ? direction + '-doctor' : doctors[0] || 'doctors';
    priceDoctor.href = withSelection(hrefFor(target, true), {service});
    priceDoctor.classList.remove('action-link');
    priceDoctor.textContent = direction === 'implantaciya' && doctors.length === 1 ? 'Ортопед по имплантации' : 'Выбрать врача';
  }
}
function priceFromAnchor() {
  const group = document.getElementById(location.hash.slice(1))?.closest('tbody[data-direction]');
  priceGroup.value = group?.dataset.direction || '';
  filterPrices();
}
function savePriceFilters(updateGroup) {
  const url = new URL(location.href);
  const term = priceQuery.value.trim();
  if (term) url.searchParams.set('q', term);
  else url.searchParams.delete('q');
  if (updateGroup) url.hash = priceGroup.value ? 'price-' + priceGroup.value : '';
  history.replaceState(null, '', url);
  filterPrices();
}
priceQuery.addEventListener('input', () => savePriceFilters(false));
priceGroup.addEventListener('change', () => savePriceFilters(true));
priceReset.addEventListener('click', () => {
  priceQuery.value = '';
  priceGroup.value = '';
  savePriceFilters(true);
  priceQuery.focus();
});
if (openedPage?.id === 'prices') {
  priceQuery.value = route.get('q') || '';
  priceFromAnchor();
  window.addEventListener('hashchange', priceFromAnchor);
}

const cookieBanner = document.querySelector('.cookie-banner');
const cookieSettings = document.querySelector('#cookie-settings');
const cookieExtras = document.querySelector('#cookie-extras');
const cookieStatus = document.querySelector('#cookie-status');
const cookieKey = 'plombir-cookie-choice-v1';

function applyCookieChoice(choice) {
  cookieBanner.hidden = choice === 'all' || choice === 'essential';
  cookieExtras.checked = choice === 'all';
}

function saveCookieChoice(choice) {
  applyCookieChoice(choice);
  try {
    localStorage.setItem(cookieKey, choice);
    return true;
  } catch {
    return false;
  }
}

try {
  applyCookieChoice(localStorage.getItem(cookieKey));
} catch {
  applyCookieChoice(null);
}

const bannerHeight = new ResizeObserver(() => {
  const pixels = cookieBanner.hidden ? 0 : cookieBanner.offsetHeight + 20;
  document.documentElement.style.setProperty('--cookie-cover', pixels + 'px');
});
bannerHeight.observe(cookieBanner);

for (const button of cookieBanner.querySelectorAll('[data-cookie-choice]')) {
  button.addEventListener('click', () => {
    saveCookieChoice(button.dataset.cookieChoice);
    if (location.hash === '#cookies') cookieSettings.querySelector('button').focus({preventScroll:true});
    else document.querySelector('main').focus({preventScroll:true});
  });
}

cookieSettings.addEventListener('submit', event => {
  event.preventDefault();
  const saved = saveCookieChoice(cookieExtras.checked ? 'all' : 'essential');
  cookieStatus.textContent = saved ? 'Настройки сохранены.' : 'Выбор применён на этой странице.';
});

window.addEventListener('storage', event => {
  if (event.key === cookieKey || event.key === null) applyCookieChoice(event.newValue);
});

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  if (isOpen) closeNavGroups();
});

mainNav.addEventListener('click', event => {
  if (event.target.closest('a')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    closeNavGroups();
  }
});

const groupButtons = [...mainNav.querySelectorAll('.nav-disclosure')];
const hoverNavigation = matchMedia('(min-width: 1121px) and (any-hover: hover)');
function setNavGroup(button, open) {
  button.setAttribute('aria-expanded', String(open));
  document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
}
function closeNavGroups() {
  for (const button of groupButtons) setNavGroup(button, false);
}
function openNavGroup(button) {
  for (const item of groupButtons) setNavGroup(item, item === button);
}
for (const button of groupButtons) {
  const group = button.closest('.nav-group');
  group.addEventListener('pointerenter', event => {
    if (hoverNavigation.matches && event.pointerType === 'mouse') openNavGroup(button);
  });
  group.addEventListener('pointerleave', event => {
    if (hoverNavigation.matches && event.pointerType === 'mouse' &&
        !group.querySelector('.nav-panel').contains(document.activeElement)) setNavGroup(button, false);
  });
  group.addEventListener('focusout', event => {
    if (!group.contains(event.relatedTarget) && !(hoverNavigation.matches && group.matches(':hover'))) {
      setNavGroup(button, false);
    }
  });
  button.addEventListener('click', event => {
    const mouseHover = hoverNavigation.matches && event.pointerType === 'mouse';
    if (mouseHover || button.getAttribute('aria-expanded') === 'false') openNavGroup(button);
    else setNavGroup(button, false);
  });
}
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-group')) closeNavGroups();
});

document.querySelector('.site-header').addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const openGroup = groupButtons.find(button => button.getAttribute('aria-expanded') === 'true');
  if (openGroup) {
    closeNavGroups();
    openGroup.focus();
  } else if (menuToggle.getAttribute('aria-expanded') === 'true') {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.focus();
  }
});

function normalize(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/\s+/g, ' ').trim();
}

function searchTerms(value) {
  return normalize(value).match(/[а-яa-z0-9]+/g) || [];
}

// shortcut: keep common local search terms here until the catalog needs a full index.
function matchesWords(text, words) {
  const terms = searchTerms(text);
  return words.every(word => {
    const variants = commonSearchTerms.find(group => group.some(prefix => word.startsWith(prefix))) || [word];
    return terms.some(term => variants.some(prefix => term.startsWith(prefix)));
  });
}

const pages = Array.from(document.querySelectorAll('[data-search]'), section => {
  const headingSelector = 'h1, h2, h3, h4, summary';
  const title = (section.matches(headingSelector) ? section : section.querySelector(headingSelector)).textContent;
  const ownContent = section.cloneNode(true);
  ownContent.querySelectorAll('[data-search], .catalog-card').forEach(child => child.remove());
  const snippets = Array.from(ownContent.querySelectorAll('p'), paragraph => paragraph.textContent.trim()).filter(Boolean);
  const intents = (section.dataset.searchIntents || '').split('|');
  const summary = section.dataset.searchSummary;
  const text = [title, ownContent.textContent, section.dataset.keywords, ...intents].join(' ');
  return {id: section.id, title, snippets, text, intents, summary};
});

const searchAlternatives = document.querySelector('#search-alternatives');
query.addEventListener('input', () => {
  const term = normalize(query.value);
  results.replaceChildren();

  if (!term) {
    searchAlternatives.hidden = true;
    searchStatus.textContent = 'Введите название раздела или ключевое слово.';
    return;
  }

  const words = searchTerms(term);
  const matches = words.length ? pages.filter(page => matchesWords(page.text, words)) : [];
  searchAlternatives.hidden = matches.length > 0;
  const score = page => page.intents.includes(term) ? 2 : Number(matchesWords(page.title, words));
  matches.sort((a, b) => score(b) - score(a));
  searchStatus.textContent = matches.length ? `Найдено разделов: ${matches.length}` : 'По этому запросу ничего не найдено.';

  for (const match of matches) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = hrefFor(match.id, true);
    link.textContent = match.title;
    const excerpt = match.summary || match.snippets.find(snippet => matchesWords(snippet, words)) || match.snippets[0];
    if (excerpt) {
      const description = document.createElement('span');
      description.className = 'search-excerpt';
      description.textContent = excerpt;
      link.append(description);
    }
    item.append(link);
    results.append(item);
  }
});

document.querySelector('.search-button').addEventListener('click', () => search.showModal());
search.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    search.close();
  }
});
results.addEventListener('click', event => {
  const link = event.target.closest('a');

  if (link) search.close();
});

const entryPhoto = document.querySelector('#entry-photo');
entryPhoto.append(document.querySelector('.contact-photo img').cloneNode(true), document.querySelector('#entry-landmark').cloneNode(true));
entryPhoto.lastElementChild.removeAttribute('id');
for (const trigger of document.querySelectorAll('[data-entry-photo]')) {
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    entryPhoto.showModal();
  });
}

const formDocument = document.querySelector('#form-document');
for (const link of document.querySelectorAll('[data-form-document]')) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const source = document.getElementById(link.dataset.formDocument);
    const title = source.querySelector('h3');
    formDocument.querySelector('#form-document-title').textContent = title.textContent;
    formDocument.querySelector('#form-document-content').replaceChildren(source.querySelector('.document-cards').cloneNode(true));
    formDocument.showModal();
  });
}

// shortcut: анкета проверяет интерфейс локально, при запуске нужен согласованный канал приёма ответов.
document.querySelector('.survey').addEventListener('submit', event => {
  event.preventDefault();
  event.currentTarget.querySelector('.survey-status').textContent = 'Оценки заполнены. Ответы не отправлены.';
});

const callbackPhone = callbackForm.querySelector('#callback-phone');
callbackPhone.addEventListener('input', () => callbackPhone.setCustomValidity(''));

// shortcut: форма проверяет поля локально. Для запуска нужен согласованный канал приёма заявок.
callbackForm.addEventListener('submit', event => {
  event.preventDefault();
  const digits = callbackPhone.value.replace(/\D/g, '');
  const nationalNumber = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
  if (!/^[1-9]\d{9}$/.test(nationalNumber) || /^(\d)\1{9}$/.test(nationalNumber) ||
      !/^\+?[\d()\s.-]+$/.test(callbackPhone.value.trim()) || (callbackPhone.value.trim().startsWith('+') && !/^7\d{10}$/.test(digits))) {
    callbackPhone.setCustomValidity('Укажите российский номер телефона, например +7 (900) 123-45-67.');
    callbackPhone.reportValidity();
    return;
  }
  callbackForm.querySelector('#callback-note').textContent = 'Заявка не отправлена. Для записи позвоните в мастерскую.';
});
