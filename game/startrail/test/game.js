'use strict';
const $=s=>document.querySelector(s),screenCanvas=$('#scene');
c=screenCanvas.getContext('2d',{alpha:false});
const roles=[
 ['라라','별빛 검사','근거리 3연격 · 별빛 회오리','별조각 검'],
 ['루루','달빛 술사','원거리 마법탄 · 달의 폭발','달빛 지팡이'],
 ['미루','바람 궁수','긴 사거리 · 관통 화살 세 발','바람 활'],
 ['토토','리듬 수호자','강한 한 방 · 지진과 체력 회복','리듬 망치']
];
const areas=[
 // name, collectible goal, enemy goal, length, elevated ledges, enemies, record
 ['바람꽃 언덕',5,3,3220,[[580,419,235],[1030,334,237],[1410,428,217],[1790,288,238],[2160,390,244],[2530,257,208]],[[850,0],[1150,2],[1470,0],[1920,4],[2160,0],[2650,0],[2840,0]],'봄바람의 첫 소절'],
 ['종소리 숲',6,4,3490,[[420,418,218],[780,304,240],[1130,182,230],[1480,371,227],[1830,264,230],[2220,395,280],[2670,303,247],[2970,196,200]],[[580,0],[890,2],[1100,0],[1560,4],[1790,0],[1960,5],[2450,6],[2750,0],[3000,0]],'잎사귀 사이의 화음'],
 ['노을빛 항구',7,5,3780,[[395,413,285],[746,280,214],[1080,400,220],[1400,279,280],[1740,152,232],[2120,333,245],[2510,194,228],[2810,390,222],[3180,264,240]],[[550,1],[810,0],[1210,3],[1560,0],[1820,5],[2030,0],[2220,6],[2710,0],[2950,8],[3240,0]],'붉은 수평선'],
 ['꿈결 정원',8,5,3920,[[400,360,232],[766,222,240],[1120,370,246],[1490,222,270],[1870,348,222],[2200,177,250],[2580,405,247],[2850,276,220],[3180,152,222],[3430,372,220]],[[540,0],[901,2],[1260,3],[1630,0],[2070,0],[2290,6],[2700,7],[3020,0],[3270,9],[3540,0]],'분홍빛 편지'],
 ['수정별 고개',9,6,4160,[[380,389,225],[687,244,226],[1050,113,220],[1410,325,215],[1770,166,230],[2090,381,220],[2430,239,245],[2750,100,251],[3020,418,233],[3380,266,226],[3670,149,215]],[[490,1],[675,0],[1090,0],[1510,4],[1840,5],[2170,6],[2490,0],[2850,8],[3120,9],[3450,0],[3700,0]],'유리별의 메아리'],
 ['무음의 성',5,1,3320,[[410,370,235],[743,214,222],[1130,358,200],[1510,205,228],[1840,355,240],[2240,396,232],[2710,349,233]],[[560,0],[880,2],[1130,0],[1610,4],[1910,0],[2620,0,true]],'다시 켜진 마이크'],
 ['씨야의 별빛 무대',0,0,1600,[],[],'함께 부르는 앙코르']
];
const names=['물방울콩','밤날개','살구뿔','민트요정','별도둑','솜사탕깨비'];
const keyName='seeya.startrail.v1';
function blank(){return {hero:0,zone:0,level:1,xp:0,hp:100,mp:60,gold:30,pots:5,weapon:0,armor:0,skill:0,star:0,progress:areas.map(()=>({notes:[],kills:[],chest:false,paid:false})),sound:true,vol:40}}
let saveOK=true;
function getSave(){
 try{let d=JSON.parse(localStorage.getItem(keyName));if(d&&areas[d.zone]&&d.progress?.length===areas.length&&roles[d.hero])return {...blank(),...d}}catch{saveOK=false}
 return blank()
}
let data=getSave(),zone,area,run,platforms,foes,notes,chest,P,cam,lift,shots,fx,loot,timer=0,shake=0,combatTime=0,noticeTime=0,menu='',ending=false;
const held=new Set(),clamp=(v,lo,hi)=>min(hi,max(lo,v)),hpMax=()=>100+15*(data.level-1)+20*data.armor+(found(3)?35:0),mpMax=()=>60+(found(0)?15:0)+5*(data.level-1),need=()=>55+data.level*25,power=()=>14+(found(5)?12:0)+3*(data.level-1)+7*data.weapon;
const relics=[['바람꽃 브로치','최대 마나 +15'],['은방울 귀걸이','마나 회복 속도 +50%'],['노을빛 반지','치명타 확률 +8%p'],['꽃잎 망토','최대 체력 +35'],['수정 태엽','대시 대기 시간 30% 감소'],['왕관의 조각','공격력 +12']];
const found=i=>data.progress[i].chest;
function save(){try{localStorage.setItem(keyName,JSON.stringify(data));saveOK=true}catch{saveOK=false}}
function toast(s,d=2){$('#notice').textContent=s;noticeTime=d}
let ac,music=new Audio(),musicURL='',musicTitle='';
music.loop=true;
function unlock(){
 if(!data.sound)return;
 try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}
}
function beep(type){
 if(!ac||!data.sound||!data.vol)return;
 let [a,b,d,w]=({jump:[315,790,.11],slash:[190,37,.13,'triangle'],hit:[155,43,.12,'square'],coin:[1020,1560,.15],magic:[1100,185,.28],level:[400,1600,.44],dash:[400,84,.2],hurt:[280,54,.23,'sawtooth'],open:[490,570,.08]}[type]||[660,820,.1]);
 let o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
 o.type=w||'sine';o.frequency.setValueAtTime(a,now);o.frequency.exponentialRampToValueAtTime(b,now+d);
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(data.vol*(w?.0006:.0016),now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(g).connect(ac.destination);o.start();o.stop(now+d)
}
function syncMusic(){
 music.volume=data.sound?data.vol/100:0;
 if(data.sound&&musicURL&&!document.hidden)music.play().catch(()=>toast('음원을 재생할 수 없어요. 다른 파일을 선택해 주세요.'));
 else music.pause()
}
$('#music').onchange=e=>{
 let file=e.target.files[0];if(!file)return;
 if(musicURL)URL.revokeObjectURL(musicURL);
 musicURL=URL.createObjectURL(file);music.src=musicURL;musicTitle=file.name;data.sound=true;syncMusic();panel('sound');e.target.value=''
};
function loadArea(z,fromSave=false){
 zone=data.zone=z;area=areas[z];run=data.progress[z];
 platforms=[[0,555,area[3]],...area[4]];
 let pos=fromSave&&data.pos;
 P={x:pos?clamp(pos[0],32,area[3]-32):326,y:pos?clamp(pos[1],20,555):555,vx:0,vy:0,facing:1,jumps:0,floor:pos?-1:0,hit:0,atk:0,anim:0,skill:0,dash:0,sprint:0,combo:0,chain:0,ignore:-1};
 if(!fromSave||!data.hp){data.hp=hpMax();data.mp=mpMax()}
 foes=area[5].map(([x,j,boss],id)=>{
 let maxHP=(boss?2250:34+zone*19+(id%3)*6)*(1+(run.round||0)*.65);
 return {x,id,base:x,y:platforms[j][1],j,boss,hp:maxHP,maxHP,dir:id%2?1:-1,kind:boss?4:(zone+id)%6,flash:0,cool:1.8,dead:run.kills.includes(id)}
 });
 notes=area[4].map(([x,y,w],i)=>[x+w*.33,y-63,i]);
 if(zone!==6)notes.push([458,493,notes.length],[area[3]-358,498,notes.length+1]);
 let last=platforms[platforms.length-1];chest=[last[0]+last[2]*.76,last[1]];
 cam=clamp(P.x-(zone===6?640:470),0,area[3]-1280);lift=0;shots=[];fx=[];loot=[];timer=0;shake=0;ending=z===6&&run.paid;if(ending)timer=11;
 backdrop();refreshHero();updateQuest();syncUI();savePos();
}
function savePos(){data.pos=[round(P.x),round(P.y)];save()}
function ready(){return zone===6||run.paid||run.notes.length>=area[1]&&(zone===5?run.kills.includes(area[5].length-1):run.kills.length>=area[2])}
function objective(){
 if(zone===6)return [[ending?'별빛 공연':'무대 중앙에서 공연 시작',ending?'완료':'♪']];
 if(run.round&&run.kills.length<foes.length)return [['남은 몬스터',foes.length-run.kills.length],['다음 섬으로 이동','→']];
 if(ready())return [['오른쪽 문으로 이동','→']];
 return [['황금 음표 모으기',min(area[1],run.notes.length)+' / '+area[1]],zone===5?['침묵의 왕 처치',run.kills.includes(5)?'1 / 1':'0 / 1']:['몬스터 처치',min(area[2],run.kills.length)+' / '+area[2]]]
}
function updateQuest(){
 $('#place span').textContent=area[0]+(run.round?'　+'+run.round:'');$('#quest').innerHTML='<strong>'+area[6]+'</strong>'+objective().map(([s,n])=>'<div>'+s+'<b>'+n+'</b></div>').join('');
 if(run.round&&run.kills.length===foes.length&&run.bonus!==run.round){
 run.bonus=run.round;data.gold+=150;data.star+=4;toast('재도전 성공!　150 G · 별가루 4개',3);beep('level')
 }
 if(ready()&&!run.paid&&zone<6){
 run.paid=true;data.gold+=70+20*zone;data.star+=2;data.pots+=2;gain(75+25*zone);toast('레코드 복원!  오른쪽 문이 열렸어요',3);burst(P.x,P.y-48,24,gold);beep('level')
 }save()
}
function gain(v){
 data.xp+=v;
 while(data.xp>=need()){data.xp-=need();data.level++;data.hp=hpMax();data.mp=mpMax();pop('LEVEL UP!',P.x,P.y-118,'#fff277',26);beep('level');burst(P.x,P.y-43,25,gold)}
}
function pop(str,x,y,col=white,size=19){fx.push({str,x,y,col,size,age:0,life:.94,vy:-57,vx:0})}
function burst(x,y,n,col){
 for(let i=0;i<n;i++){let a=Math.random()*TAU,v=35+Math.random()*157;fx.push({x,y,col,age:0,life:.28+Math.random()*.4,vx:sin(a)*v,vy:cos(a)*v-49,size:3+Math.random()*6})}
}
function ring(x,y,col,r,life=.35){fx.push({x,y,col,age:0,life,vx:0,vy:0,r})}
function damage(m,dmg,dir){
 if(m.dead)return;
 let crit=Math.random()<(found(2)?.21:.13);
 dmg=round(dmg*(crit?1.65:1));m.hp-=dmg;m.flash=.12;
 pop((crit?'★ ':'')+dmg,m.x,m.y-(m.boss?145:75),crit?'#ffd331':white,crit?29:22);
 burst(m.x,m.y-24,6,'#ffdf72');beep('hit');
 if(!m.boss)m.x=clamp(m.x+dir*13,platforms[m.j][0]+28,platforms[m.j][0]+platforms[m.j][2]-28);
 if(m.hp<=0){
 m.dead=true;run.kills.push(m.id);burst(m.x,m.y-30,18,'#ffbad7');
 let amount=m.boss?180:16+zone*4;
 data.gold+=amount;data.star+=m.boss?5:1;if(m.id%3===1)data.pots++;
 pop('+'+amount+' G  ·  별가루 +'+(m.boss?5:1),m.x,m.y-40,'#ffe693',16);
 gain(m.boss?300:32+5*zone);updateQuest()
 }
}
function hurt(dmg,dir){
 if(P.hit>0||P.sprint>0||zone===6||menu)return;
 let loss=max(3,round(dmg*(1+(run.round||0)*.32))-3*data.armor);
 data.hp=max(0,data.hp-loss);P.hit=1.05;P.vx=dir*250;P.vy=-195;P.floor=-1;shake=.17;beep('hurt');pop('-'+loss,P.x,P.y-100,'#ff947e',22);save();
 if(!data.hp)panel('revive')
}
function shoot(x,y,vx,vy,dmg,kind,life=.9,pierce=false){shots.push({x,y,vx,vy,dmg,kind,life,pierce,seen:[]})}
function jump(){
 if(held.has('down')&&P.floor>0){P.ignore=P.floor;P.floor=-1;P.y+=4;P.vy=95;return}
 if(P.jumps>=5||P.y<=-28)return;
 P.jumps++;P.vy=-605;P.floor=-1;P.sprint=0;P.ignore=-1;
 ring(P.x,P.y,white,32,.23);burst(P.x,P.y,6,'#ccffff');beep('jump')
}
function strike(){
 if(P.atk>0)return;
 let k=data.hero,d=P.facing;
 P.combo=P.chain>0?(P.combo+1)%3:0;P.chain=.84;P.atk=[.3,.47,.3,.58][k];P.anim=.25;
 let dmg=power()*(P.combo===2?1.55:1);
 beep('slash');
 if(k===1||k===2){shoot(P.x,P.y-34,d*(k===2?780:510),0,dmg*(k===1?1.42:.91),k===1?'orb':'arrow',k===2?.78:.84);return}
 for(let m of foes){
 let dx=(m.x-P.x)*d;
 if(dx> -44&&dx<(k===3?144:124)+(m.boss?30:0)&&abs(m.y-P.y)<(m.boss?113:78))damage(m,dmg*(k===3?2.1:1.18),d)
 }
}
function skill(){
 if(P.skill>0)return;
 if(data.mp<15){toast('마나가 부족해요. 잠시 기다려 주세요.');return}
 data.mp-=15;P.skill=3.3;P.hit=max(.38,P.hit);P.anim=.25;
 let k=data.hero,r=[221,296,0,245][k],d=power()*(2.9+data.skill*.8);
 beep('magic');shake=.12;
 if(k===2){for(let i=-1;i<2;i++)shoot(P.x,P.y-34,P.facing*730,i*170,d,'beam',.95,true)}
 else{
 ring(P.x,P.y-32,['#86f7ff','#ff96ff','',gold][k],r,.46);
 for(let m of foes)if(Math.hypot(P.x-m.x,P.y-m.y)<r)damage(m,d,Math.sign(m.x-P.x));
 if(k===3)data.hp=min(hpMax(),data.hp+round(hpMax()*.18))
 }
 burst(P.x,P.y-30,30,'#fff6a6')
}
function usePot(){
 if(data.hp>=hpMax()&&data.mp>=mpMax())return toast('체력과 마나가 가득 찼어요.');
 if(!data.pots)return toast('상점에서 회복약을 구입할 수 있어요.');
 data.pots--;data.hp=min(hpMax(),data.hp+round(hpMax()*.5));data.mp=min(mpMax(),data.mp+30);
 beep('coin');burst(P.x,P.y-50,16,'#ffadb3');pop('회복!',P.x,P.y-120,'#9df799');save()
}
function interaction(){
 if(zone===6&&abs(P.x-800)<155)return ['show',ending?'공연 다시 보기':'공연 시작'];
 if(zone<6&&abs(P.x-194)<96&&P.y>445)return ['quest','안내자와 대화'];
 if(zone<6&&!run.chest&&abs(P.x-chest[0])<70&&abs(P.y-chest[1])<75)return ['chest','보물 열기'];
 if(zone<6&&P.x>area[3]-222&&P.y>395)return [ready()?'next':'quest',ready()?'다음 섬으로':'목표 확인'];
 return null
}
function use(){
 let act=interaction()?.[0];
 if(act==='chest'){ 
 run.chest=true;data.gold+=120;data.star+=3;data.pots+=2;gain(55);beep('level');burst(...chest,22,gold);toast('보물 획득!  '+relics[zone][0]+' · 120 G, 별가루 3개, 회복약 2개');save()
 }else if(act==='next'){loadArea(zone+1);beep('level');panel('quest')}
 else if(act==='show'){ending=run.paid=true;timer=0;burst(P.x,P.y-70,42,gold);beep('level');save()}
 else if(act)panel(act)
}
function tick(dt){
 timer+=dt;combatTime+=dt;shake=max(0,shake-dt);data.mp=min(mpMax(),data.mp+dt*(found(1)?5.4:3.6));
 for(let f of ['hit','anim','atk','skill','dash','sprint','chain'])P[f]=max(0,P[f]-dt);
 let move=Number(held.has('right'))-Number(held.has('left'));
 if(P.sprint>0){P.vx=P.facing*950;P.vy=0}
 else if(P.hit<.88){if(move)P.facing=move;P.vx+=(move*322-P.vx)*min(1,dt*21)}
 if(held.has('attack'))strike();
 if(zone>0&&zone<6&&P.vy<0&&P.y>264&&!held.has('down')&&[3,5,8,11].some(j=>platforms[j]&&abs(P.x-platforms[j][0]+48)<32)){
 P.vy=min(P.vy,-598);P.jumps=min(1,P.jumps)
 }
 let old=P.y;P.x=clamp(P.x+P.vx*dt,32,area[3]-32);
 P.vy=min(990,P.vy+1510*dt);P.y+=P.vy*dt;if(P.y< -36){P.y=-36;P.vy=max(P.vy,0)}
 P.floor=-1;
 for(let j=0;j<platforms.length;j++){
 let [x,y,w]=platforms[j];
 if(P.ignore===j&&P.y<y+18)continue;
 if(P.vy>=0&&old<=y&&P.y>=y&&P.x>x-12&&P.x<x+w+12){P.floor=j;P.y=y;P.vy=0;P.jumps=0;P.ignore=-1;break}
 }
 if(P.y>622){P.y=555;P.vy=0;P.jumps=0}
 cam+=(clamp(P.x-(zone===6?640:474),0,area[3]-1280)-cam)*min(1,dt*7);
 lift+=(max(0,302-P.y)-lift)*min(1,dt*8);
 for(let [x,y,i] of notes){
 if(run.notes.includes(i))continue;
 if(abs(P.x-x)<45&&abs(P.y-47-y)<66){
 run.notes.push(i);data.gold+=9;gain(13);burst(x,y,12,gold);pop('♪ +1',x,y-27,'#ffe462');beep('coin');updateQuest()
 }}
 for(let m of foes){
 if(m.dead)continue;
 m.flash=max(0,m.flash-dt);
 let dx=P.x-m.x,dy=P.y-m.y,[start,,w]=platforms[m.j],range=m.boss?730:290;
 let follow=abs(dx)<range&&abs(dy)<100;
 if(follow&&abs(dx)>5)m.dir=Math.sign(dx);
 let speed=m.boss?79:follow?78+zone*6:33;
 let lo=max(start+28,m.base-(m.boss?450:155)),hi=min(start+w-28,m.base+(m.boss?320:155));
 if(!follow||abs(dx)>28)m.x+=m.dir*speed*dt;
 if(m.x<lo||m.x>hi){m.x=clamp(m.x,lo,hi);m.dir*=-1}
 if(abs(dx)<(m.boss?55:39)&&abs(dy)<(m.boss?89:47))hurt((m.boss?29:9+zone*4),Math.sign(dx)||1);
 if((m.boss||m.kind===4)&&abs(dx)<(m.boss?680:395)&&abs(dy)<350){
 m.cool-=dt;
 if(m.cool<=0){
 let a=Math.atan2(dy,dx);
 for(let j of (m.boss?[-.44,0,.44]:[0]))shoot(m.x,m.y-46,cos(a+j)*282,sin(a+j)*282,m.boss?25:12+zone*3,'bad',2.6);
 if(m.boss&&m.hp<m.maxHP/2){for(let i of [-1,1])shoot(m.x,m.y-8,362*i,0,27,'bad',1.85)}
 m.cool=m.boss?(m.hp<m.maxHP/2?1.45:2.1):2.7
 }}
 }
 shots=shots.filter(s=>{
 s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
 if(s.kind==='bad'){if(abs(s.x-P.x)<26&&abs(s.y-P.y+39)<41){hurt(s.dmg,Math.sign(s.vx));return false}}
 else for(let m of foes)if(!m.dead&&!s.seen.includes(m.id)&&abs(m.x-s.x)<(m.boss?56:35)&&abs(m.y-s.y-(m.boss?48:26))<(m.boss?61:38)){
 damage(m,s.dmg,Math.sign(s.vx));s.seen.push(m.id);if(!s.pierce)return false
 }
 return s.life>0
 });
 fx=fx.filter(a=>{a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;if(!a.str)a.vy+=170*dt;return a.age<a.life});
 if(zone===6&&ending){
 if(Math.random()<dt*4)burst(349+Math.random()*875,100+Math.random()*236,25,['#ffe98b','#fba3fd','#93faff'][floor(Math.random()*3)]);
 if(timer>8&&timer<10){timer=11;panel('finish')}
 }
 if(combatTime>3){combatTime=0;savePos()}
}

function guide(){
 at(194,551+sin(4*t)*2);
 oval(0,-3,29,6,'#50283255');oval(0,-26,24,23,'#ffe985',ink,3);
 for(let i of [-1,1]){oval(i*21,-20,8,12,'#f6b739',ink,2,i*.5);oval(i*8,-26,3,5,ink)}
 oval(1,-19,6,3,'#ff9638',ink,1.5);box(-22,-57,44,14,6,'#498dd4',ink,3);box(-26,-47,52,7,4,'#2765ae',ink,2);star(0,-51,8,gold,ink,1.5);
 at(0,-86+sin(3*t)*4);dot(0,0,16,gold,ink,2.5);label('!',0,9,26,white,'#b8722c',3);end();end()
}
function drawShow(){
 for(let i=0;i<7;i++){
 at(200+i*200,563,1,sin(t*1.8+i)*.25);
 poly([-9,0,-115,-620,115,-620,9,0],grad(-620,600,'#ffd9ff00',ending?'#ffc9fcaa':'#fff3'));end()}
 for(let j=0;j<4;j++)for(let i=0;i<93;i++){
 let x=i*18+j*7,y=425+31*j+8*sin(i*9+j);
 dot(x,y,18,'#302952');at(x+12,y,1,sin(t*3+x/170)*.52);
 box(-2,-29,4,30,2,'#c8b8d9');let lit=ending||i%3===1;
 if(lit)dot(0,-31,14,'#ff9bcc41');dot(0,-31,6,lit?'#ffb5da':'#756798');end()
 }
 label('S E E Y A',800,198,84,white,'#9d4a90',9);label(ending?'스무 번의 봄, 다시 만난 우리':'세 개의 마이크에 빛을 밝혀 주세요',800,247,25,'#ffdaec');
 for(let i=0;i<3;i++){let x=680+120*i;box(x-3,451,6,105,3,'#ddd9eb',ink);oval(x,550,24,6,'#443854');oval(x+4,450,18,10,'#fbe4f2',ink,3,-.55);if(ending)star(x,396,22+sin(t*3+i)*5,gold,white)}
}
function draw(){
 let left=round(cam),up=round(lift);
 drawSky(left,up);at(-left+(shake?sin(t*110)*4:0),up);
 if(zone===6)drawShow();
 if(zone>0&&zone<6)for(let j of [3,5,8,11]){
 let f=platforms[j];if(!f)continue;
 let x=f[0]-48;
 box(x-30,255,60,290,24,grad(255,290,'#a9fcff00','#beffff66','#9cfafaaa'));
 for(let i=0;i<6;i++){let y=538-((t*140+i*51)%295);poly([x-13,y+10,x,y,x+13,y+10],null,'#ecffffcf',3)}
 }
 for(let a of scenery)if(a.x<left+1280&&a.x+a.img.width>left)c.drawImage(a.img,a.x,a.y);
 if(zone<6){
 guide();gate(area[3]-122,555,ready());
 if(!run.chest){at(...chest);box(-24,-34,48,34,7,'#b35335',ink,3);box(-26,-39,52,19,7,gold,ink,3);box(-6,-24,12,13,2,gold,ink);star(19,-41,7+sin(t*4)*3,white,null,1,4);end()}
 for(let [x,y,i] of notes)if(!run.notes.includes(i)&&x>left-24&&x<left+1310){if(y+up<126){token(x,152-up,.78);label('▲',x,128-up,15,'#ffe28a')}else token(x,y+sin(t*3+i)*6,1.12)}
 }
 for(let m of foes){
 if(m.dead||m.x<left-90||m.x>left+1370)continue;
 at(m.x,m.y);
 oval(0,0,m.boss?52:26,6,'#55304150');
 at(0,0,-m.dir,0,1);if(m.flash)c.filter='brightness(1.7)';critter(m.kind,m.boss,sin(t*7+m.id*6));end();
 if(m.hp<m.maxHP||m.boss){
 let y=m.boss?-148:-70,w=m.boss?175:57;
 box(-w/2,y,w,8,4,'#37284a',white,1.5);box(-w/2,y,w*m.hp/m.maxHP,8,4,'#ff6675');
 label(m.boss?'침묵의 왕':names[m.kind],0,y-7,15)
 }
 if(m.cool<.6)label('!',0,m.boss?-188:-111,27,'#ffce5d');end()
 }
 for(let s of shots){
 at(s.x,s.y,1,Math.atan2(s.vy,s.vx));
 if(s.kind==='arrow'||s.kind==='beam'){box(-40,-3,43,6,3,white,'#38748c');poly([-6,-11,14,0,-6,11],'#68fcf8','#3c6896')}
 else{dot(0,0,18,'#ffe5fc44');dot(0,0,11,s.kind==='bad'?'#eb395f':'#a267ff',white);star(0,0,9,white,null,1,4)}
 end()}
 let p=P,air=p.floor<0;
 if(!air)oval(p.x,p.y,34,7,'#45314755');
 at(p.x,p.y,p.facing,0,1);
 if(p.sprint>0)for(let j=1;j<4;j++)box(-j*47,-8-j*18,89,9,5,'#fff8bcab');
 if(p.hit>.38&&floor(t*15)%2===0)c.globalAlpha=.55;
 hero(data.hero,sin(t*16)*min(1,abs(p.vx)/305),air,p.anim*4,data.weapon);end();
 if(p.anim>0&&[0,3].includes(data.hero)){
 at(p.x,p.y-37,p.facing,(.12-p.anim)*5*p.facing,1);
 c.globalAlpha=p.anim*4;shape('M35 -85 Q158 0 31 68 Q203 4 35 -85','#fffbd4','#93f7ff',4);end()
 }
 if(air)for(let j=0;j<5;j++)dot(p.x-22+j*11,p.y+14,4,j<p.jumps?'#465874':'#ffe761',white,1.4);
 for(let a of fx){
 c.globalAlpha=min(1,(a.life-a.age)*5);
 if(a.str)label(a.str,a.x,a.y,a.size,a.col);
 else if(a.r){let u=a.age/a.life;oval(a.x,a.y,a.r*u,a.r*u*(a.r>35?.72:.26),null,a.col,(1-u)*(a.r>35?15:6))}
 else star(a.x,a.y,a.size,a.col,null,1,4,a.age*5)
 }
 end()
}
function paintIcon(canvas,name,k=data.hero){
 let prev=c;c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);
 at(0,0,canvas.width/64);icon(name,k,data.weapon);end();c=prev
}
function refreshHero(){
 $('#who').textContent=roles[data.hero][0];$('#role').textContent=roles[data.hero][1];
 paintIcon($('#portrait'),'hero');
 for(let el of document.querySelectorAll('#hud [data-icon]'))paintIcon(el,el.dataset.icon)
}
function iconEl(id,k=''){return '<canvas width="128" height="128" class="'+(id==='hero'?'face':'')+'" data-k="'+k+'" data-icon="'+id+'"></canvas>'}
const keys=[['attack','Z','공격'],['skill','X','스킬'],['dash','C','대시'],['pot','V','회복약'],['jump','Space','점프']];
$('#keys').innerHTML=keys.map(([k,b,s])=>'<button data-key="'+k+'" aria-label="'+s+'"><kbd>'+b+'</kbd>'+iconEl(k)+s+'<sub></sub><i hidden></i></button>').join('');
$('#quick').innerHTML=[['bag','가방','I'],['shop','상점','B'],['map','지도','M']].map(([k,s,b])=>'<button data-go="'+k+'" title="'+s+' ('+b+')">'+iconEl(k)+s+'</button>').join('');
function syncUI(){
 let d=data;
 $('#lv').textContent='Lv. '+d.level;$('#money b').textContent=d.gold.toLocaleString();
 for(let [s,v,m] of [['.bar',d.hp,hpMax()],['.mp',floor(d.mp),mpMax()]]){
 $(s+' i').style.width=100*v/m+'%';$(s+' span').textContent=v+' / '+m
 }
 $('#exp i').style.width=d.xp/need()*100+'%';$('#exp b').textContent='EXP  '+d.xp+' / '+need();
 $('[data-key=pot] sub').textContent=d.pots;
 for(let f of ['skill','dash']){let el=$('[data-key='+f+'] i');el.hidden=P[f]<=0;el.textContent=P[f].toFixed(1)}
 let a=interaction();$('#use').hidden=!a;
 if(a)$('#use').textContent='[ E ]  '+a[1];
 $('[data-go=sound]').style.opacity=data.sound?1:.6
}
function btn(go,title,hot=false,disabled=false){return '<button data-go="'+go+'" '+(disabled?'disabled ':'')+'class="'+(hot?'hot':'')+'">'+title+'</button>'}
function row(ic,title,detail,b='',k=''){return '<div class="row">'+(ic?iconEl(ic,k):'')+'<div>'+title+'<small>'+detail+'</small></div>'+b+'</div>'}
const equips=[['weapon','무기','attack','공격력 +7'],['armor','무대 재킷','armor','최대 체력 +20 · 피해 3 감소'],['skill','별빛 악보','skill','스킬 위력 +80%p']];
function price(f){return [60+data[f]*55,1+data[f]]}
function wallet(){return '<h3>보유 코인 '+data.gold+' G　·　별가루 '+data.star+'개　·　회복약 '+data.pots+'개</h3>'}
function panel(id){
 if(!data.hp&&id!=='revive')id='revive';
 held.clear();document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
 menu=id;$('#overlay').hidden=!menu;$('#hud').inert=!!id;
 if(!id){syncUI();return}
 let title='',html='',k=data.hero,d=data,acts=roles[k];
 if(id==='menu'){
 savePos();title='별빛 원정대　·　SEEYA PLAY';
 html='<p>여섯 장의 레코드를 찾아 씨야의 20주년 무대를 밝혀 주세요.</p><div class="grid">'+[['hero','원정대 교체　H'],['quest','퀘스트　Q'],['bag','장비와 강화　I'],['map','월드맵　M'],['shop','상점　B'],['sound','소리와 배경음악'],['help','조작 방법'],['close','계속하기　Esc']].map(([g,s])=>btn(g,s,g==='close')).join('')+'</div><h3>'+(saveOK?'이 브라우저에 자동 저장됨':'브라우저 저장 불가 · 종료하면 진행이 사라집니다')+'</h3><div class="line">'+btn('reset','처음부터')+'<a href="https://seeya-fanpage.com/game/">SEEYA PLAY로 돌아가기</a></div>'
 }else if(id==='hero'){
 title='원정대 교체';html='<p>언제든 교체할 수 있어요. 레벨과 강화 단계는 모두 공유해요.</p>'+roles.map(([name,role,detail],i)=>row('hero',name+'　·　'+role,detail,btn('choose'+i,k===i?'활동 중':'선택',k!==i,k===i),i)).join('')
 }else if(id==='quest'){
 title=area[0]+'　·　'+area[6];
 let story=['바람에 흩어진 여섯 장의 레코드를 찾고 있어! 음표를 모으고 몬스터를 물리치면 오른쪽 문이 열려.','발밑에 작은 종이 울리면 한 번 더 점프해 봐. 다섯 번까지 연달아 뛸 수 있어.','노을이 지기 전에 항구를 건너자. 점프하다 대시하면 먼 발판까지 닿을 수 있어.','꽃잎 속에 숨어 있는 음표가 보여? 높은 곳에서 내려갈 때는 아래 키와 점프를 함께 눌러 봐.','저 위에 반짝이는 건 별가루야. 마지막 발판의 보물 상자를 열고 장비를 강화하자.','마지막 소절을 삼킨 침묵의 왕이 성문을 막고 있어. 느낌표가 보이면 점프나 대시로 탄을 피해!','드디어 여섯 소절이 모였어. 무대 한가운데로 가서 세 개의 마이크에 불을 밝혀 줘!'];
 html='<p>'+(run.round?'다시 나타난 몬스터를 모두 처치하면 보너스 150 G와 별가루 4개를 받을 수 있어.':story[zone])+'</p>'+objective().map(([s,n])=>row('skill',s,n)).join('')+(zone<6&&!run.round?'<p>완료 보상　'+(70+20*zone)+' G · 별가루 2개 · 회복약 2개 '+(run.paid?'(지급 완료)':'')+'</p>':'')+'<div class="line">'+btn('help','조작 방법')+(run.paid&&zone<6?btn('replay','전투 재도전'):'' )+btn('close','모험 계속하기',true)+'</div>'
 }else if(id==='bag'){
 title='가방과 장비　·　Lv. '+d.level+' '+acts[0];html='<p>공격력 '+power()+'　최대 체력 '+hpMax()+'　최대 마나 '+mpMax()+'</p>'+wallet()+equips.map(([f,s,ic,desc])=>{
 let [g,u]=price(f);
 return row(ic,(f==='weapon'?acts[3]:s)+'　+'+d[f],desc,btn('up'+f,d[f]===5?'최대 강화':g+' G · 가루 '+u+'개',true,d[f]>=5||d.gold<g||d.star<u))
 }).join('')+'<p>강화 비용을 누르면 장비가 한 단계 성장해요.</p><div class="line">'+btn('relics','보물 도감')+btn('shop','상점')+btn('pot','회복약 사용',true,!d.pots)+'</div>'
 }else if(id==='replay'){
 title='전투 재도전　·　'+area[0];
 html='<p>현재 섬의 몬스터가 모두 다시 나타나요. 레코드와 수집 기록은 유지됩니다. 몬스터를 모두 처치하면 다음 도전의 난이도가 올라요.</p><div class="line">'+btn('quest','취소')+btn('fight','다시 도전',true)+'</div>'
 }else if(id==='relics'){
 title='보물 도감　·　'+relics.filter((a,i)=>found(i)).length+' / 6';
 html='<p>섬의 마지막 공중 발판에서 보물 상자를 열면 효과가 원정대 전체에 적용돼요.</p><div class="grid">'+relics.map(([name,desc],i)=>'<div class="row"><div>'+(found(i)?'★ ':'◇ ')+name+'<small>'+areas[i][0]+'<br>'+desc+' · '+(found(i)?'적용 중':'미발견')+'</small></div></div>').join('')+'</div>'+btn('bag','가방으로')
 }else if(id==='shop'){
 title='바람꽃 상점';html=wallet()+row('pot','회복약 1개','체력 50% · 마나 30 회복',btn('buy','20 G',true,d.gold<20))+row('pot','회복약 5개','한 번에 구매하면 20 G 할인',btn('bulk','80 G',true,d.gold<80))+row('skill','별가루 1개','장비 강화에 필요한 재료',btn('dust','35 G',true,d.gold<35))+row('armor','따뜻한 차','즉시 체력과 마나 모두 회복',btn('tea','15 G',true,d.gold<15))+'<div class="line">'+btn('bag','장비 강화')+btn('close','돌아가기',true)+'</div>'
 }else if(id==='map'){
 title='월드맵　·　레코드 '+d.progress.slice(0,6).filter(a=>a.paid).length+' / 6';
 html='<p>열린 섬을 고르면 출발점으로 이동해요. 퀘스트 버튼에서 완료한 섬의 전투에 재도전할 수 있어요.</p><div class="grid">'+areas.map(([s],i)=>{
 let ok=!i||d.progress[i-1].paid,o=d.progress[i];return btn('warp'+i,'0'+(i+1)+'　'+s+'<br><small>'+(ok?(i===6?(o.paid?'공연 완료':'공연 준비'):(o.paid?'복원 완료':'탐험 중')+'　♪ '+o.notes.length+'/'+(areas[i][4].length+2)+(o.chest?'　보물 ✓':'')):'잠김')+'</small>',i===zone,!ok)
 }).join('')+'</div>'
 }else if(id==='sound'){
 title='소리 설정';html='<div class="line">'+btn('mute',d.sound?'소리 끄기':'소리 켜기',true)+'<input type="range" aria-label="음량" id="vol" value="'+d.vol+'"></div><h3>내 배경음악</h3><p id="track"></p><p>내 기기의 음악 파일을 선택하면 플레이 중 반복 재생해요. 파일은 전송하지 않으며 새로고침하면 선택이 해제됩니다.</p><div class="line">'+btn('pick','음원 선택',true)+btn('stop','음악 해제',false,!musicURL)+'</div>'
 }else if(id==='help'){
 title='조작 방법';html='<p>화면의 버튼을 누르거나 키보드를 사용하세요.</p>'+row('jump','← → 또는 A D　·　Space 점프','5단 점프 · ↓ + 점프로 내려가기 · 상승 기류에서 뛰면 더 높이 올라가요.')+row('attack','Z 기본 공격　·　X 스킬　·　C 대시','공격은 길게 눌러 연속 사용 · 스킬은 마나 15 소모')+row('pot','V 회복약　·　E 대화 / 상자 / 이동','화면에 뜨는 노란 안내 버튼을 눌러도 돼요.')+row('map','H 원정대　·　I 가방　·　M 지도','B 상점 · Q 퀘스트 · F 전체 화면 · Esc 메뉴')+btn('close','확인',true)
 }else if(id==='revive'){title='잠깐 쉬어 가요';html='<p>수집한 음표와 전리품은 그대로 남아요. 체력을 회복하고 다시 출발해요.</p>'+btn('revive','이 섬에서 다시 시작',true)}
 else if(id==='finish'){title='별빛 원정대　·　공연 완료';html='<p>여섯 장의 레코드가 하나의 무대를 완성했어요. 객석을 채운 분홍빛은 원정대가 모은 빛이에요.</p>'+row('skill','황금 음표 '+d.progress.reduce((n,o)=>n+o.notes.length,0)+'개','숨은 보물 '+d.progress.filter(a=>a.chest).length+' / 6')+'<div class="line">'+btn('map','남은 보물 찾기')+btn('close','무대 감상',true)+'</div>'}
 else if(id==='reset'){title='처음부터 시작할까요?';html='<p>이 브라우저의 레벨, 장비, 레코드와 수집 기록이 모두 사라져요.</p><div class="line">'+btn('menu','취소',true)+btn('confirmReset','기록 지우고 시작')+'</div>'}
 $('#heading').textContent=title;$('#content').innerHTML=html;$('#content').scrollTop=0;
 if(id==='sound'){$('#track').textContent=musicTitle||'선택한 음원 없음';$('#vol').oninput=e=>{d.vol=+e.target.value;syncMusic();save()}}
 for(let el of document.querySelectorAll('#content canvas'))paintIcon(el,el.dataset.icon,el.dataset.k===''?k:+el.dataset.k)
}

function go(g){
 unlock();beep('open');
 if(g==='close')panel('');
 else if(g==='use')use();
 else if(g==='full'){
 let promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
 if(promise)promise.catch(()=>toast('이 브라우저는 전체 화면을 지원하지 않아요.'));else toast('전체 화면을 지원하지 않는 기기예요.')
 }else if(g.startsWith('choose')){data.hero=+g.slice(-1);refreshHero();save();panel('')}
 else if(g.startsWith('warp')){panel('');loadArea(+g.slice(-1))}
 else if(g.startsWith('up')){
 let f=g.slice(2),[cost,count]=price(f);
 if(data.gold>=cost&&data.star>=count&&data[f]<5){
 data[f]++;data.gold-=cost;data.star-=count;if(f==='armor')data.hp+=20;
 save();beep('level');refreshHero();panel('bag')
 }
 }else if(['buy','bulk','dust','tea'].includes(g)){
 let n={buy:20,bulk:80,dust:35,tea:15}[g];if(data.gold<n)return;
 data.gold-=n;if(g==='tea'){data.hp=hpMax();data.mp=mpMax()}else if(g==='dust')data.star++;else data.pots+=g==='bulk'?5:1;
 beep('coin');save();panel('shop')
 }else if(g==='pot'){usePot();panel('bag')}
 else if(g==='mute'){data.sound=!data.sound;unlock();syncMusic();save();panel('sound')}
 else if(g==='pick')$('#music').click();
 else if(g==='stop'){music.pause();music.removeAttribute('src');URL.revokeObjectURL(musicURL);musicURL=musicTitle='';panel('sound')}
 else if(g==='fight'&&zone<6&&run.paid){run.round=min(6,(run.round&&run.kills.length<foes.length)?run.round:(run.round||0)+1);run.kills=[];run.bonus=0;panel('');loadArea(zone)}
 else if(g==='revive'){data.hp=hpMax();panel('');loadArea(zone)}
 else if(g==='confirmReset'){data=blank();panel('');loadArea(0);syncMusic()}
 else panel(g)
}
function press(k){
 if(menu)return;
 unlock();held.add(k);$('[data-key="'+k+'"]')?.classList.add('held');
 if(k==='jump')jump();if(k==='attack')strike();if(k==='skill')skill();if(k==='pot')usePot();
 if(k==='dash'&&P.dash<=0){P.sprint=.172;P.dash=found(4)?.77:1.1;P.hit=max(.28,P.hit);beep('dash')}
}
function release(k){held.delete(k);$('[data-key="'+k+'"]')?.classList.remove('held')}
const controls={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ArrowDown:'down',KeyS:'down',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyZ:'attack',KeyX:'skill',KeyC:'dash',KeyV:'pot'};
const links={KeyE:'use',KeyF:'full',KeyB:'shop',KeyI:'bag',KeyM:'map',KeyH:'hero',KeyQ:'quest',Escape:'menu'};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 let k=controls[e.code],l=links[e.code];
 if(!k&&!l)return;
 if(menu&&e.target.tagName==='INPUT'&&e.code!=='Escape')return;
 e.preventDefault();if(e.repeat)return;
 if(menu){if(l===menu||e.code==='Escape')panel('');else if(l&&l!=='use'&&menu!=='revive')go(l);return}
 if(k)press(k);else go(l)
});
window.addEventListener('keyup',e=>{if(controls[e.code])release(controls[e.code])});
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-go]');
 if(b&&!b.disabled)go(b.dataset.go);
 else if(e.target===$('#overlay'))panel('')
});
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>release(b.dataset.key)
}
window.addEventListener('blur',()=>{for(let k of held)release(k);savePos()});
window.addEventListener('pagehide',savePos);
document.addEventListener('visibilitychange',()=>{if(document.hidden){savePos();if(!menu)panel('menu')}syncMusic()});
let last=0,uiTimer=0;
function loop(now){
 let dt=min(.06,(now-last)/1000);last=now;
 if(!menu){
 t+=dt;uiTimer+=dt;noticeTime-=dt;if(noticeTime<0&&$('#notice').textContent)toast('',0);
 while(dt>0&&!menu){let step=min(dt,1/100);tick(step);dt-=step}
 draw();if(uiTimer>.05){syncUI();uiTimer=0}
 }
 requestAnimationFrame(loop)
}
loadArea(data.zone,true);draw();requestAnimationFrame(loop);
