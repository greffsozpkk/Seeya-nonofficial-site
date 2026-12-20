// All boundaries are server timestamps, independent of device time zone.
export const minute=60000, week=7*24*60*minute;
export const opens=e=>e.startsAt-10*minute;
export function phase(e,t){
 if(!e)return 'none';
 if(t<opens(e))return 'scheduled';
 if(t<e.startsAt)return 'open';
 if(t<e.endsAt)return 'live';
 return t<e.endsAt+week?'ended':'none';
}
export function delay(e,t){
 const next=e&&[opens(e),e.startsAt,e.endsAt,e.endsAt+week].find(x=>x>t);
 return !next?minute:next-t<=minute?Math.min(1000,next-t):Math.min(minute,next-t-minute);
}
export function remaining(ms){
 const h=Math.floor(ms/3600000);
 return h>=24?`${Math.floor(h/24)}일 ${h%24}시간`:h?`${h}시간 ${Math.floor(ms/minute)%60}분`:`${Math.ceil(ms/minute)}분`;
}
const reserved=new Set(['남규리','김연지','이보람','씨야','seeya','관리자','운영자','admin','제작자']);
export function nicknameError(input){
 const n=input.trim().normalize('NFC'),key=n.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 if(!key||[...n].length>12||/[\p{Cc}\p{Cf}]/u.test(n))return '닉네임은 글자나 숫자를 포함해 1~12자로 정해 주세요.';
 return reserved.has(key)?'멤버명과 운영자 이름은 사용할 수 없어요.':'';
}
export const errors={
 rate_limited:'잠시 후 다시 보낼 수 있어요',duplicate:'같은 내용은 30초 뒤에 다시 보낼 수 있어요',
 blocked_word:'보낼 수 없는 단어가 있어요',invalid:'200자까지 보낼 수 있어요',closed:'채팅이 닫혔어요',
 full:'지금은 채팅 인원이 가득 찼어요. 영상은 계속 볼 수 있어요',
 limit:'이번 단관의 채팅 한도에 도달했어요',nickname:'다른 닉네임을 입력해 주세요',report:'지금은 신고할 수 없어요'
};
