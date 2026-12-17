(() => {
  'use strict';
  require('./home-event-client').initHomeEvent();
 const {refreshHomeDays,untilNextKoreaDay}=require('./home-days');
 let dayTimer;
 const updateDays=()=>{clearTimeout(dayTimer);refreshHomeDays();dayTimer=setTimeout(updateDays,untilNextKoreaDay());};
 updateDays();
 addEventListener('pageshow',updateDays);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDays();});

  const items = JSON.parse(document.getElementById('renewal-navigation').textContent);
  const dialog = document.getElementById('renewal-menu');
  const openButtons = [...document.querySelectorAll('[data-menu-open]')];
  const fontButtons = [...document.querySelectorAll('[data-font-toggle]')];
  let opener;
  let focusContentAfterClose = false;
  function applyFont(large) {
    document.documentElement.classList.toggle('sa-large-type', large);
    fontButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(large));
      button.setAttribute('aria-label', large ? '기본 글자 크기로' : '글자 크게');
      const label = button.querySelector('span');
      if (label) label.textContent = large ? '기본 크기' : '글자 크게';
      else button.textContent = large ? '기본 크기' : '글자 크게';
    });
  }
  try { applyFont(localStorage.getItem('seeya-renewal-font-size') === 'large'); } catch { applyFont(false); }
  fontButtons.forEach(button => button.addEventListener('click', () => {
    const large = !document.documentElement.classList.contains('sa-large-type');
    applyFont(large);
    try { localStorage.setItem('seeya-renewal-font-size', large ? 'large' : 'normal'); } catch { /* Works without persistent storage, too. */ }
  }));
  openButtons.forEach(button => button.addEventListener('click', () => {
    if (dialog.open) return;
    opener = button;
    dialog.showModal();
    document.body.classList.add('sa-menu-open');
    openButtons.forEach(trigger => trigger.setAttribute('aria-expanded', 'true'));
    dialog.querySelector('[data-menu-close]').focus();
  }));
  function closeMenu() { if (dialog.open) dialog.close(); }
  dialog.querySelector('[data-menu-close]').addEventListener('click', closeMenu);
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) closeMenu();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('sa-menu-open');
    openButtons.forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (focusContentAfterClose) document.getElementById('renewal-content').focus();
    else opener?.focus();
    focusContentAfterClose = false;
  });
  function selectScreen(key, moveFocus = false) {
    const selected = items.find(item => item.key === key) || ({stages:'곡별 무대',fanchant:'응원법',live:'라이브 도감'}[key] ? {key,label:{stages:'곡별 무대',fanchant:'응원법',live:'라이브 도감'}[key]} : items[0]);
    document.querySelectorAll('[data-nav-key]').forEach(link => {
      if (link.dataset.navKey === (['stages','fanchant','live'].includes(selected.key)?'music':selected.key)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelector('[data-page-label]').textContent = selected.label;
    if (!document.querySelector("[data-subpage]")) document.title = `${selected.label} | 씨야 아카이브`;
    const note = document.querySelector('.sa-preview-note');
    if (note && key && !document.body.dataset.screen) note.innerHTML = '<strong>' + selected.label + ' · 다음 단계 준비 중</strong><p>아직 새 본문을 연결하지 않은 메뉴예요. 왼쪽 또는 전체 메뉴에서 홈·기록 찾기·일정·멤버·히스토리·음악·라디오를 살펴보세요.</p>';
    const quickKeys = ['home', 'archive', 'calendar'];
    document.querySelector('.sa-tabbar button').classList.toggle('sa-tab-context', !quickKeys.includes(selected.key));
    if (moveFocus) document.getElementById('renewal-content').focus();
  }
  selectScreen(document.body.dataset.screen || new URL(location.href).searchParams.get('screen'));
  document.querySelectorAll('a[href^="/renewal/test/?screen="]').forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (document.body.dataset.screen) return;
    event.preventDefault();
    const url = new URL(link.href);
    history.replaceState(history.state, '', url);
    const menuWasOpen = dialog.open;
    focusContentAfterClose = menuWasOpen;
    closeMenu();
    selectScreen(url.searchParams.get('screen'), !menuWasOpen);
  }));
  addEventListener('popstate', () => { closeMenu(); selectScreen(document.body.dataset.screen || new URL(location.href).searchParams.get('screen')); });
  const form = document.getElementById('sample-search');
  if (!form) return;
  const search = form.elements.query;
  const member = form.elements.member;
  const records = [...document.querySelectorAll('[data-record]')];
  function filter() {
    const query = search.value.trim().normalize('NFKC').toLocaleLowerCase('ko');
    let count = 0;
    records.forEach(record => {
      const match = record.dataset.search.normalize('NFKC').toLocaleLowerCase('ko').includes(query) && (!member.value || record.dataset.members.split('|').includes(member.value));
      record.hidden = !match;
      if (match) count++;
    });
    document.getElementById('result-count').textContent = `${count}개 기록`;
    document.getElementById('sample-empty').hidden = count !== 0;
    document.querySelectorAll('[data-search-term]').forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.searchTerm === search.value.trim())));
  }
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  member.addEventListener('change', filter);
  search.addEventListener('input', filter);
  document.querySelectorAll('[data-search-term]').forEach(chip => chip.addEventListener('click', () => { search.value = chip.dataset.searchTerm; filter(); }));
  document.getElementById('clear-search').addEventListener('click', () => { form.reset(); filter(); search.focus(); });
})();
