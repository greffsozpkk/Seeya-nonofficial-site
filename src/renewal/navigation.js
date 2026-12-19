'use strict';

// This catalog belongs exclusively to the renewal preview; public navigation is untouched.
const groups = [
  { title: '소식·활동', items: [
    ['home', '홈', '/home/test/'], ['news', '뉴스', '/renewal/test/news/'],
    ['today', '오늘의 씨야', '/renewal/test/today/'], ['calendar', '일정', '/renewal/test/calendar/']
  ] },
  { title: '음악·방송', items: [
    ['music', '음악', '/renewal/test/music/'], ['radio', '씨야 라디오', '/renewal/test/radio/']
  ] },
  { title: '기록·자료', items: [
    ['archive', '기록 찾기', '/renewal/test/archive/'], ['stats', '숫자로 보는 씨야', '/renewal/test/stats/'],
    ['history', '히스토리', '/renewal/test/history/'],
    ['members', '멤버', '/renewal/test/members/'], ['gallery', '갤러리', '/renewal/test/gallery/'],
    ['map', '씨야 지도', '/renewal/test/map/'], ['fans', '팬이 담은 씨야', '/renewal/test/fans/'],
    ['magazine', '씨야 매거진', '/renewal/test/magazine/']
  ] },
  { title: '함께 즐기기', items: [
    ['play', 'SEEYA PLAY', '/renewal/test/play/'], ['diary', '다이어리', '/renewal/test/diary/'],
    ['letters', 'FAN LETTERS', '/renewal/test/fan-letters/'], ['theme', '폰 테마', '/renewal/test/theme/']
  ] },
  { title: '이용 안내', items: [
    ['guide', '가이드', '/renewal/test/guide/'], ['about', '사이트 소개', '/renewal/test/about/']
  ] }
].map(group => ({ ...group, items: group.items.map(([key, label, path]) => ({ key, label, path })) }));

const items = groups.flatMap(group => group.items);
// Until each page is implemented, links stay inside this common-shell preview.
const completed = ['home', 'archive', 'stats', 'calendar', 'members', 'history', 'music', 'radio', 'news', 'today', 'gallery', 'fans', 'map', 'diary', 'guide', 'about', 'play', 'stages', 'fanchant', 'live', 'magazine', 'letters', 'theme'];
const previewHref = key => completed.includes(key) ? (items.find(item => item.key === key)?.path || ({stages:'/renewal/test/music/stages/',fanchant:'/renewal/test/music/fanchant/',live:'/renewal/test/music/live/'}[key]) || `/renewal/test/${key}/`) : `/renewal/test/?screen=${encodeURIComponent(key)}`;
module.exports = { groups, items, previewHref, completed };
