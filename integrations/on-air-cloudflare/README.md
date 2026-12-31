# SEEYA ON AIR · Cloudflare

공개 경로는 /on-air/와 /on-air/manage/다. 이전 Firebase 버전과 분리한 단일 채널이다. 사이트와 영상은 이전처럼 각각 GitHub Pages와 YouTube가 제공한다. 이 서버는 외부 동영상을 가져오거나 중계하지 않는다.

## 로컬 실행

프로젝트 루트에서 다음 명령을 실행한다.

```powershell
node scripts/build-on-air-cloudflare.js
python -m http.server 8207 --bind 127.0.0.1
```

다른 창에서 Worker를 실행한다.

```powershell
Set-Location integrations/on-air-cloudflare
npm install
npm run dev
```

1. [관리 화면](http://127.0.0.1:8207/on-air/cloudflare-test/manage/)의 ‘로컬 관리자 열기’를 누른다.
2. ‘지금 방송 시작’을 누르고 확인한다. 기본 진행 시간은 180분이다.
3. [시청 화면](http://127.0.0.1:8207/on-air/cloudflare-test/)을 연다. 미리 열었다면 예약을 다시 확인한다. 다른 브라우저나 시크릿 창에서 열면 별도 시청자로 집계된다.
4. 예약 시작 10분 전부터 방송이 끝날 때까지 채팅과 실시간 편성 변경을 이용할 수 있다. 예정 시각에 종료하거나 관리자가 방송을 종료하면 즉시 채팅 연결을 닫고 재입장을 막는다.

테스트용 관리자 입장은 LOCAL_DEMO=1로 실행한 루프백 서버 전용이다. 이 서버를 공유하거나 인터넷에 노출하지 않는다. 사이트 루트 및 공개 파일에 비밀값을 두지 않는다.

## 데이터 및 제한

- 같은 브라우저의 여러 탭은 하나의 임의 식별값을 공유한다. 시청 인원은 추정치다. 로그인 기반 영구 차단은 제공하지 않는다. 다른 브라우저나 저장소 초기화로 새 참여자가 될 수 있다.
- 한 번에 시청 연결 300개, 방송당 메시지 50,000개, 신고 300건으로 제한한다. 이 설정은 계정의 무료 한도를 보장하지 않는다. Cloudflare의 다른 Worker 사용량과 별도로 대시보드를 확인한다.
- 메시지마다 SQLite의 순환 슬롯 하나를 갱신한 뒤 응답한다. 메모리에만 모아 둔 채 절전 상태로 넘어갈 때의 유실을 피한다. 최근 100건 범위의 메시지와 별도 신고 사본, 브라우저 식별값의 해시, 닉네임, 시각을 저장한다. IP, 인증번호, 복구 코드 원문은 채팅 DB와 앱 로그에 기록하지 않는다.
- 메시지를 삭제해도 신고 사본은 관리 화면에 남는다. 종료 후 일괄 삭제 시 채팅과 신고를 지운다. 새 예약 저장·새 방송 시작 또는 종료 7일 뒤에는 차단과 공지도 초기화한다. 영상 목록과 편성은 유지한다.
- 채팅 연결이 끊겨도 플레이어는 마지막으로 받은 편성을 따른다. 신규 접속 시 편성을 읽을 수 없으면 브라우저에 저장된 유효한 편성을 사용하거나 개인 시청을 제안한다.

## 운영 전환 시

Workers Free 사용 여부와 계정의 다른 Worker 사용량을 먼저 확인한다. 기존 알림 Worker와 이름, 저장소, 배포 설정을 분리했다. 배포 환경에 LOCAL_DEMO를 설정하지 않는다. 운영 사이트의 Origin만 허용한다.

### 복구 코드만 교체

이 폴더에서 Windows PC로 `node enroll.mjs --check-recovery`를 실행하면 실제 클립보드와 서버를 건드리지 않고 복사 버튼을 점검한다. `node enroll.mjs --replace-recovery`는 ADMIN_RECOVERY만 교체한다. 기존 OTP, 로그인 세션, 인증 실패 횟수 및 OTP 재사용 방지 기록은 유지된다. 이전 복구 코드 5개는 즉시 만료된다.

새 창에서 ‘5개 모두 복사’를 누르면 한 줄에 한 개씩 복사된다. 한 개만 필요하면 해당 줄의 ‘복사’를 누른다. 비밀번호 관리자에 붙여넣고 확인한 뒤 창을 닫는다. 클립보드 기록을 사용 중이라면 복사한 항목도 정리한다. 창을 닫은 뒤에는 복구 코드 원문을 다시 볼 수 없다.

### 관리자 등록 및 교체

Windows PC에서 Wrangler 로그인, Node.js 및 tkinter를 포함한 Python이 필요하다. 현재 폴더에서 실행한다.

1. `node enroll.mjs --check`로 일회성 창을 점검한다. 실제 서버 설정은 변경되지 않는다.
2. 최초 등록이나 재발급할 때만 `node enroll.mjs --replace-admin`을 실행한다. 이 명령은 Cloudflare의 ADMIN_OTP와 ADMIN_RECOVERY를 함께 교체하므로 기존 등록과 복구 코드, 세션이 무효화된다. 최초 도입 시에는 새 Worker도 배포한다. 공개 페이지에 QR을 올리지 않는다.
3. Google OTP에서 QR을 스캔하고 5개의 일회용 복구 코드를 비밀번호 관리자 등 별도 안전한 곳에 보관한다. [방송 관리](https://seeya-fanpage.com/on-air/manage/)에서 로그인한 후 창을 닫는다. 다시 표시하려면 재발급이 필요하다.
4. 평소에는 앱의 6자리만 입력한다. 휴대폰을 잃어버렸다면 복구 코드로 접속하고 운영 PC에서 키를 교체한다.

단일 관리자용 TOTP 단독 인증이다. 30초 간격에 앞뒤 한 구간을 허용하고 마지막으로 성공한 구간 이전과 동일 구간을 거절한다. 5번 연속 실패하면 해당 관리자 로그인이 10분 동안 제한된다. 기존 세션에는 영향이 없다. 성공한 탭에는 최대 6시간 유효한 임의 세션 값을 sessionStorage에 저장한다. 공유 PC에서는 로그아웃 버튼으로 세션을 폐기한다. 서버는 세션 해시와 만료 시각, 사용한 복구 코드의 번호, 시도 제한 및 재사용 방지 상태를 편성·채팅과 분리해 보관한다. 인증용 비밀 키와 복구 코드 해시는 Worker 비밀 설정에만 둔다.

프로젝트 루트에서 `node scripts/build-on-air-cloudflare.js --public`을 실행하면 전용 Worker 주소가 들어간 공개 페이지를 생성한다. 옵션 없이 실행하면 로컬 테스트 폴더에만 기록한다. 기존 Firebase 데이터를 자동 복사하거나 삭제하지 않는다. 테스트용 편성과 채팅도 공개 서버와 분리되어 있다.

## 검증

- 이 폴더에서 `npm test`로 임시 Worker의 인증·예약·채팅·신고·차단을 확인한다. `npm run check`는 배포 없이 번들을 검사한다.
- 루트에서 `node scripts/check-on-air-cloudflare.cjs`를 실행하면 Playwright와 Chrome으로 위 두 로컬 서버를 확인한다. 로컬 테스트 방송을 시작하고 종료한 뒤 채팅을 지우므로 실제 운영 서버에는 사용하지 않는다. 외부 접속을 차단하고 재생 제어는 모의 플레이어로 확인한다.

## 관리자 무료 한도 확인

- Cloudflare의 [계정 분석 읽기 권한](https://developers.cloudflare.com/analytics/graphql-api/getting-started/authentication/api-token-auth/)만 부여한 전용 토큰을 Worker의 `CF_ANALYTICS_TOKEN` Secret에 등록한다. 계정과 ChatRoom 네임스페이스의 식별자는 wrangler.jsonc에서 설정한다.
- 로그인한 관리자가 관리 탭을 보고 있을 때 1분마다 조회한다. 여러 탭의 동시 조회를 합치고 조회 실패 시 직전 값과 시각을 구분해 표시한다. 시청자에게는 통계를 전송하지 않는다.
- 이번 방송은 시작부터 현재 또는 종료까지, 계정 전체는 한국 시간 오전 9시부터 집계한다. 각 비율은 하루 한도와 비교하며 방송이 초기화 시각을 지나면 두 기간이 일치하지 않을 수 있다.
- [Workers](https://developers.cloudflare.com/workers/platform/pricing/)와 [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)의 무료 한도 기준이다. 통계 반영에는 지연이 있고, 채팅 서버 요청은 WebSocket 수신량 환산 전 수치이므로 청구 내역과 다를 수 있다.
