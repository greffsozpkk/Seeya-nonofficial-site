'use strict';
// Presentation-only replacements for inherited features. Keep their public source,
// environment flags, data, and storage boundaries unchanged.
module.exports = source => [
 ['https://www.instagram.com/seeya_archive_fanpage/', 'https://www.instagram.com/seeya_archive_page/'],
 ['테스트 중 · 나의 방문 날짜와 기억을 기기에 저장해요.', '나의 방문 날짜와 기억을 기기에 저장해요.'],
 ['이 브라우저에만 남아 있는 나의 테스트 편지입니다.', '이 브라우저에 저장된 나의 편지입니다.'],
 ['미획득 · 테스트 미리입기', '미획득 · 미리 입어보기'],
 ['테스트로 미리 입기', '미리 입어보기'],
 [' · 테스트 미리입기', ' · 미리 입어보기'],
 ['앨범 미리입기는 테스트 기능이에요.', '아직 얻지 않은 앨범 의상도 미리 입어볼 수 있어요.'],
 ['<strong>테스트 알림</strong>', '<strong>알림 미리 받기</strong>']
].reduce((text, [before, after]) => text.replaceAll(before, after), source);
