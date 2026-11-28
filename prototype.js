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

const serviceId = route.get('service');
const doctorId = route.get('doctor');
const serviceFromUrl = serviceId && document.getElementById(serviceId);
const doctorFromUrl = doctorId && document.getElementById(doctorId);
const selectedService = serviceFromUrl?.matches?.('.service, .service-detail') ? serviceFromUrl : null;
const selectedDoctor = doctorFromUrl?.matches?.('.team-profile') ? doctorFromUrl : null;
const selection = document.querySelector('.booking-selection');

for (const link of document.querySelectorAll('main a[href$="#booking"]')) {
  const service = link.closest('.service, .service-detail');
  const doctor = link.closest('.team-profile, .doctor-card');
  const profile = doctor?.querySelector('a[href*="#profile-"]')?.hash.slice(1) || doctor?.id;
  if (service || profile) {
    link.href = withSelection(hrefFor('booking', true), {
      service: service?.id || selectedService?.id,
      doctor: profile,
    });
  }
}

for (const link of document.querySelectorAll('.service-detail a[href*="#profile-"]')) {
  link.href = withSelection(link.href, {service: link.closest('.service-detail').id});
}

if (selectedService || selectedDoctor) {
  const name = selectedService?.querySelector('.service-name, h1, h2')?.textContent.trim();
  const doctor = selectedDoctor?.querySelector('h3').textContent.trim();
  for (const [label, value] of [['Услуга', name], ['Врач', doctor]]) {
    if (!value) continue;
    const line = document.createElement('p');
    const field = document.createElement('strong');
    field.textContent = label;
    line.append(field, ' ', value);
    selection.append(line);
  }
  selection.hidden = false;
}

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
const commonSearchTerms = [
  ['корон'], ['пломб'], ['чист', 'гигиен'], ['сним', 'рентген'],
  ['удал', 'вырв'], ['леч', 'терап'], ['имплант'],
];
const doctorsByDirection = {
  diagnostika: 'profile-nassonova', terapiya: 'profile-nassonova', gigiena: 'profile-nassonova',
  ortopediya: 'profile-svishchev', implantaciya: 'profile-svishchev',
};
for (const summary of document.querySelectorAll('[data-price-for], [data-prices-from]')) {
  const source = document.getElementById(summary.dataset.priceFor || summary.dataset.pricesFrom);
  const rows = source.querySelectorAll('[data-price-row]');
  if (summary.dataset.priceFor) {
    summary.textContent = rows[Number(summary.dataset.priceIndex || 0)].cells[2].textContent + ' ₽';
    continue;
  }
  for (const [index, item] of Array.from(summary.children).entries()) {
    const [name, unit, amount] = rows[index].cells;
    item.querySelector('span').textContent = name.textContent;
    item.querySelector('strong').textContent = amount.textContent + ' ₽ / ' + unit.textContent.replace(/^\*\s*/, '');
  }
}
function filterPrices() {
  const words = searchTerms(priceQuery.value);
  let visible = 0;
  const matchingDirections = [];
  for (const group of document.querySelectorAll('#prices tbody[data-direction]')) {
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
  priceBook.href = withSelection(hrefFor('booking', true), {service});
  if (direction === 'hirurgiya') {
    priceDoctor.href = document.querySelector('.call-button').href;
    priceDoctor.classList.add('action-link');
    priceDoctor.replaceChildren(actionIcon('phone'), 'Уточнить, кто принимает');
  } else {
    const doctor = doctorsByDirection[direction] || 'doctors';
    priceDoctor.href = withSelection(hrefFor(doctor, true), {service});
    priceDoctor.classList.remove('action-link');
    priceDoctor.textContent = direction === 'implantaciya' ? 'Ортопед по имплантации' : 'Выбрать врача';
  }
}
function priceFromAnchor() {
  const direction = document.getElementById(location.hash.slice(1))?.dataset.direction;
  if (direction) priceGroup.value = direction;
  filterPrices();
}
priceQuery.addEventListener('input', filterPrices);
priceGroup.addEventListener('change', filterPrices);
priceReset.addEventListener('click', () => {
  priceQuery.value = '';
  priceGroup.value = '';
  if (location.hash.startsWith('#price-')) history.replaceState(null, '', location.pathname + location.search);
  filterPrices();
  priceQuery.focus();
});
if (openedPage?.id === 'prices') {
  priceFromAnchor();
  window.addEventListener('hashchange', priceFromAnchor);
}

const mapChoice = document.querySelector('#enable-map');
try {
  mapChoice.checked = localStorage.getItem('plombir-yandex-map') === 'on';
} catch { /* The local map also works with browser storage disabled. */ }
mapChoice.addEventListener('change', () => {
  try {
    if (mapChoice.checked) localStorage.setItem('plombir-yandex-map', 'on');
    else localStorage.removeItem('plombir-yandex-map');
  } catch {
    mapChoice.checked = false;
  }
});

if (mapChoice.checked && (!openedPage || ['visit', 'contacts'].includes(openedPage.id))) {
  const mapFrame = document.querySelector('.visit-map-frame');
  const mapTiles = mapFrame.querySelector('.visit-map-tiles');
  let requestedWidth;

  async function loadMap() {
    const compact = matchMedia('(max-width: 680px)').matches;
    const desktop = matchMedia('(min-width: 1100px)').matches;
    // На десктопе 450 пикселей исходника дают около 590 пикселей высоты без изменения пропорций.
    const width = desktop
      ? Math.round(mapFrame.clientWidth / 1.32 / 64) * 64
      : Math.ceil(mapFrame.clientWidth / 64) * 64;
    const request = `${width}:${compact}`;
    if (!width || request === requestedWidth) return;
    requestedWidth = request;

    const columns = compact ? 1 : Math.ceil(width / 650);
    const tileWidth = Math.min(650, Math.ceil(width / columns));
    const height = compact ? Math.round(tileWidth * .76) : 450;
    const focus = compact ? .5 : .64;
    const degreesPerPixel = 360 / (256 * 2 ** 17);
    const images = Array.from({length: columns}, (_, column) => {
      const center = 92.918204 + (column + .5 - focus * columns) * tileWidth * degreesPerPixel;
      const src = new URL('https://static-maps.yandex.ru/1.x/');
      src.search = new URLSearchParams({ ll: `${center.toFixed(7)},56.062816`, z: '17', l: 'map', size: `${tileWidth},${height}`, lang: 'ru_RU' });
      const image = new Image(tileWidth, height);
      image.alt = '';
      image.src = src;
      return image;
    });

    try {
      await Promise.all(images.map(image => image.decode()));
      if (request !== requestedWidth) return;
      mapFrame.style.setProperty('--map-ratio', `${tileWidth * columns} / ${height}`);
      mapTiles.replaceChildren(...images);
      mapFrame.dataset.mapProvider = 'yandex';
    } catch {
      if (request === requestedWidth) delete mapFrame.dataset.mapProvider;
    }
  }

  // shortcut: legacy static images are available for the prototype. Use an approved Yandex export on launch.
  const lazyMap = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadMap();
    window.addEventListener('resize', loadMap);
  }, { rootMargin: '240px' });
  lazyMap.observe(mapFrame);
}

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
  return {id: section.id, title, snippets, text: [title, ownContent.textContent, section.dataset.keywords].join(' ')};
});

query.addEventListener('input', () => {
  const term = normalize(query.value);
  results.replaceChildren();

  if (!term) {
    searchStatus.textContent = 'Введите название раздела или ключевое слово.';
    return;
  }

  const words = searchTerms(term);
  const matches = words.length ? pages.filter(page => matchesWords(page.text, words)) : [];
  matches.sort((a, b) => Number(matchesWords(b.title, words)) - Number(matchesWords(a.title, words)));
  searchStatus.textContent = matches.length ? `Найдено разделов: ${matches.length}` : 'По этому запросу ничего не найдено.';

  for (const match of matches) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = hrefFor(match.id, true);
    link.textContent = match.title;
    const excerpt = match.snippets.find(snippet => matchesWords(snippet, words)) || match.snippets[0];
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
document.querySelector('#show-entry-photo').addEventListener('click', () => entryPhoto.showModal());

const formDocument = document.querySelector('#form-document');
for (const link of document.querySelectorAll('[data-form-document]')) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const source = document.getElementById(link.dataset.formDocument);
    const title = source.querySelector('.section-head :is(h1,h2)');
    formDocument.querySelector('#form-document-title').textContent = title.textContent;
    formDocument.querySelector('#form-document-content').replaceChildren(source.querySelector('.document-cards').cloneNode(true));
    formDocument.showModal();
  });
}

// shortcut: анкета проверяет интерфейс локально, при запуске нужен согласованный канал приёма ответов.
document.querySelector('.survey').addEventListener('submit', event => {
  event.preventDefault();
  event.currentTarget.querySelector('.survey-status').textContent = 'Ответ не отправлен.';
});

const callbackForm = document.querySelector('.callback-form');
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
