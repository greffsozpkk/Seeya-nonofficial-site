'use strict';
// Drawing units are world pixels at a 1280 × 720 viewport.
let c, t=0;
const TAU=Math.PI*2,{sin,cos,abs,min,max,floor,round}=Math;
const ink='#493343', white='#fffdf0',gold='#ffbd36';
function at(x,y,scale=1,angle=0,sy=scale){c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,sy)}
function end(){c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));return g}
function paint(f,s,w=2){if(f){c.fillStyle=f;c.fill()}if(s){c.lineJoin='round';c.lineCap='round';c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function oval(x,y,a,b,f,s,w=2,r=0){c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);paint(f,s,w)}
function dot(x,y,a,f,s,w){oval(x,y,a,a,f,s,w)}
function box(x,y,a,b,r,f,s,w){c.beginPath();c.roundRect(x,y,a,b,r);paint(f,s,w)}
function shape(d,f,s,w=2){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineJoin='round';c.lineCap='round';c.lineWidth=w;c.stroke(p)}}
function poly(p,f,s,w){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f)c.closePath();paint(f,s,w)}
function star(x,y,a,f=gold,s=ink,w=2,n=5,spin=0){let p=[];for(let i=0;i<2*n;i++){let b=i*Math.PI/n+spin,r=i%2?a*(n===4?.26:.55):a;p.push(x+sin(b)*r,y-cos(b)*r)}poly(p,f,s,w)}
function label(str,x,y,size=16,f=white,s='#27374e',w=4){c.font='900 '+size+'px "Malgun Gothic",Arial,sans-serif';c.textAlign='center';c.lineJoin='round';if(s){c.strokeStyle=s;c.lineWidth=w;c.strokeText(str,x,y)}c.fillStyle=f;c.fillText(str,x,y)}
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function buffer(w,h,fn){let a=document.createElement('canvas'),prev=c;a.width=w;a.height=h;c=a.getContext('2d');fn();c=prev;return a}
function blade(k,rank=0){
 let gem=['#60dcff','#ff9be8','#94ffd1','#ffce6a'][k],edge=rank>1?'#ffa832':'#586493';
 box(-4,-7,8,27,3,'#995544',ink,2.5);dot(0,18,5,gold,ink,2);
 if(k===0){poly([-10,-7,-9,-37,0,-52,10,-37,10,-7],grad(-50,44,white,gem),ink,3);poly([0,-48,8,-36,8,-9,0,-8],'#5a9ee3');poly([-7,-34,-4,-37,-4,-17,-7,-13],white)}
 if(k===1){box(-4,-31,8,35,4,gold,ink);dot(0,-31,17,gem,ink,3);star(0,-31,15,white,edge,2);dot(0,-31,6,gold)}
 if(k===2){for(let i of [-1,1]){at(0,-18,i,0,1);shape('M0 12 Q29 3 16 -29 Q13 -11 0 -10Z',gem,ink,3);end()}star(0,-25,12,gold,ink,2,4)}
 if(k===3){box(-5,-29,10,35,4,gold,ink);box(-18,-42,36,22,5,'#bf6267',ink,3);for(let i of [-1,1])box(i*17-5,-45,10,28,4,gold,ink,2);star(0,-31,9,white,null)}
 box(-16,-10,32,9,4,gold,ink,2.7);star(0,-6,10,gem,ink,2);dot(-1,-8,2,white)
}
const skins=[['#fffdf3','#f3d7b6','#fa6872','#9d3456'],['#ffe9cc','#eb9956','#a27aff','#523987'],['#d6f8ff','#8bb8e6','#19cdb6','#207590'],['#ffdd99','#cd7854','#568dfa','#354780']];
function hero(k,walk=0,air=false,attack=0,rank=0,portrait=false){
 let [fur,shade,cloth,dark]=skins[k],a=air?1:walk;
 if(!portrait){
 at(-12,-31,1,.23*sin(t*5)+walk*.2);
 shape('M4 -4 Q-19 -13 -39 -5 L-32 1 L-41 7 Q-17 4 0 13Z',cloth,ink,3);poly([-29,-7,-26,5,-22,5,-25,-7],white);end();
 for(let i of [-1,1]){oval(10*i+4*a*i,-6+5*a*i,10,6,shade,ink,3,.25*a*i);oval(i*16,-22-5*i*a,8,7,fur,ink,3)}
 oval(0,-21,17,17,grad(-34,27,cloth,dark),ink,3);
 box(-16,-19,32,7,3,'#704755',ink);box(-3,-19,9,7,2,gold,ink);
 oval(0,-33,22,7,cloth,ink,3);star(3,-31,7,gold,ink,1.8);
 }
 at(0,-57+(portrait?0:sin(t*4)*1.4+abs(a)*2),1,walk*.04);
 for(let i of [-1,1]){
 at(16*i,-16,1,i*(.24+.07*sin(t*4))+a*.1);
 if(k===0){oval(0,-15,10,24,fur,ink,3);oval(0,-17,5.4,16,'#ffb0af')}
 else if(k===1){poly([-13,3,0,-25,12,3],fur,ink,3);poly([-7,1,0,-16,7,1],'#f89f99')}
 else if(k===2){shape('M-11 3 Q-22 -25 -12 -27 Q0 -18 6 -25 Q19 -26 10 5Z',fur,ink,3)}
 else{dot(0,-5,13,fur,ink,3);dot(0,-5,7,'#f49878')}
 end()}
 oval(0,1,31,26,grad(-7,31,fur,fur,shade),ink,3);
 shape('M-30 0 C-35 -37 29 -40 30 -1',null,ink,8);
 shape('M-30 0 C-35 -37 29 -40 30 -1',null,cloth,4);
 for(let i of [-1,1]){
 oval(4+i*18,9,5.6,3,'#ff9a98');
 oval(5+i*10,2,3.8,cos(t*2.5)>.992&&!portrait?1:6.5,ink);
 if(cos(t*2.5)<=.992||portrait)dot(4+i*10,.1,1.4,white);
 oval(i*29,4,i===1?6:10,13,dark,ink,3);oval(i*29-2,3,i===1?4:9,10,cloth,ink,1.7)
 }
 star(-31,3,7,'#ffe373',null);shape('M1 10 Q5 15 9 10',null,ink,2.4);
 if(rank>0)star(18,-16,8,'#ffee86',ink,1.6);end();
 if(!portrait){
 at(24,-23,1,.63+sin(t*5)*.055+(attack>0?1.2-2.4*attack:0));
 blade(k,rank);oval(0,1,8,7,fur,ink,2.5);end()
 }
}
function icon(name,k=0,rank=0){
 at(32,32);
 if(name==='hero'){at(0,39,.61);hero(k,0,false,0,rank,true);end()}
 if(name==='attack'){at(-9,10,.9,.7);blade(k,rank);end()}
 if(name==='skill'){for(let j=0;j<3;j++){at(-4,4,1,.75+j*.21);oval(0,10,4,22,['#fa80fa','#ffee89','#68edff'][j]);end()}star(6,-5,22,'#ffcc3c',ink,2.4);star(6,-5,14,'#ffffae',null);star(-16,-14,8,white,null,2,4)}
 if(name==='dash'||name==='jump'){
 for(let i of [-1,1]){at(0,0,i,0,1);shape('M0 6 Q8 -12 27 -19 Q28 -7 20 -4 Q22 5 15 6 Q13 15 1 12Z',grad(-15,30,white,'#7fdffc'),ink,2.7);shape('M12 0L20 -4 M9 6L15 5',null,'#5099c9',2);end()}
 if(name==='dash')poly([3,-20,-12,5,0,5,-6,23,16,-4,4,-4,10,-20],gold,ink,2.3);
 else star(0,6,15,gold,ink,2)
 }
 if(name==='pot'){shape('M-8 -16H8V-7 C36 13 9 31 -10 22 Q-30 11 -8 -7Z','#e5fcff',ink,3);shape('M-14 3Q0 -4 14 3 C25 27 -25 27 -14 3Z','#ff446a');box(-8,-24,16,11,2,'#d69247',ink);box(-12,-18,24,8,4,gold,ink);oval(-9,7,3,5,white);star(5,12,7,white,null,2,4)}
 if(name==='bag'){box(-9,-25,18,14,6,null,ink,6);box(-24,-5,48,24,6,'#d68a39',ink,3);box(-19,-19,38,42,8,'#c96936',ink,3);box(-18,4,36,16,5,'#f7a64a',ink,2);box(-21,-17,42,22,8,'#ffc564',ink,3);box(-6,-2,12,12,3,gold,ink,2.5);box(-15,-14,29,4,2,'#ffe8a8')}
 if(name==='shop'){box(-21,-10,42,33,4,'#ffda85',ink,3);box(-13,6,26,14,2,'#75455b');for(let j=0;j<5;j++)box(-25+j*10,-17,10,20,4,j%2?white:'#ff7474',ink,2);box(-21,-23,42,7,3,'#edb258',ink);star(0,12,10,gold,ink)}
 if(name==='map'){poly([-22,-17,-6,-22,9,-16,23,-21,23,17,8,22,-8,16,-23,21],'#ffecad',ink,3);poly([-7,-20,8,-14,8,19,-7,14],'#e3bb6d');shape('M-19 8 Q-10 -7 3 7 L17 3',null,'#619e60',5);shape('M6 9 Q-15 -13 5 -21 Q25 -22 6 9Z','#ff6363',ink,2.6);dot(6,-11,4,white)}
 if(name==='armor'){shape('M-22 -16 L-9 -22 Q0 -12 9 -22L22 -16V4 Q21 17 0 25 Q-22 17 -22 4Z',gold,ink,3);shape('M-16 -12Q0 -6 16 -12V4Q13 15 0 19 Q-16 12 -16 4Z','#58b9e9',ink);star(0,1,11,white,null)}
 end()
}
function token(x,y,s=1){
 at(x,y,s,.08*sin(t*4+x));
 for(let j=3;j>0;j--)dot(0,0,13+j*6,'#fff79936');
 shape('M-3 6V-15Q11 -12 12 -3L3 -6V9C3 20 -15 20 -15 12 Q-15 6 -3 6Z','#ffc11b','#b66821',5);
 shape('M-3 6V-15Q11 -12 12 -3L3 -6V9C3 20 -15 20 -15 12 Q-15 6 -3 6Z','#ffca21','#fff5b1',2.6);
 oval(-9,10,3,2,white);star(11,-12,4+sin(t*5)*2,white,null,2,4);end()
}
function critter(kind,boss,pace){
 let palettes=[['#bbf9fe','#4bbce3','#3e79b7'],['#ffe6ff','#bc81e5','#6944a0'],['#ffeb95','#ff9565','#cd5278'],['#c8ffbc','#55db9e','#327992'],['#fbcdff','#8462cf','#40397e'],['#ffe2ec','#f893c4','#b33e77']];
 let [a,b,d]=palettes[kind%6];
 at(0,0,boss?1.85:1);
 if(boss||kind%3===1)for(let i of [-1,1]){
 at(i*17,-26,i,sin(t*9)*.3*i,1);
 shape('M0 0 Q17 -25 36 -16 Q24 -10 28 1 Q17 -2 14 10 Q8 5 2 14Z',d,ink,2.6);end()}
 for(let i of [-1,1])oval(i*14,-5+pace*i*4,10,5,d,ink,2);
 at(0,-24+abs(pace)*3,1,0,1-.05*cos(t*6));
 if(kind%3===0){shape('M0 -17 Q-25 -19 -19 -36 Q-1 -36 0 -17 Q3 -39 19 -37 Q18 -17 0 -17','#99df56','#3a6547',2.6);shape('M0 -18 L-12 -29 M0 -18 L12 -30',null,'#59964e',2)}
 if(kind%3===2)for(let i of [-1,1])poly([i*7,-14,i*18,-32,i*20,-6],a,ink,3);
 shape('M-27 6 C-27 -30 17 -34 25 -4 Q36 19 3 19 Q-27 21 -27 6Z',grad(-20,40,a,b,d),ink,2.8);
 oval(-10,-12,6,3,'#ffffffa8',null,0,-.4);
 for(let i of [-1,1]){oval(-2+i*9,1,3.4,5.6,ink);dot(-3+i*9,0,1.1,white);oval(-2+i*16,7,4,2.3,'#ff9d9d');if(boss)poly([i*5,-4,i*15,-9],null,ink,3)}
 shape('M-5 8 Q-2 5 1 8',null,ink,2);
 if(boss){poly([-15,-19,-20,-36,-7,-30,0,-41,7,-30,19,-36,15,-19],gold,ink,2);dot(0,-27,4,'#f25676',ink)}
 end();end()
}

// Separate cached scenery layers scroll at different depths.
const palettes=[
 ['#51bdf5','#a6edff','#fff9cf','#7dcee1','#55b79e','#aada39','#48a546','#48852b','#ff825a'],
 ['#73ccc3','#c4f7d5','#fff9bd','#6bc9b2','#298984','#c7ed4f','#4cb450','#26654a','#ff9475'],
 ['#a88adb','#ffbd98','#fff29c','#db9ca7','#ba6883','#ffd152','#d97e35','#ad4d40','#f76455'],
 ['#5766b9','#df9ade','#ffdfd2','#967ebe','#6c589a','#ffbde6','#d16cbd','#814994','#ffc062'],
 ['#193674','#487ade','#c6edff','#517dbb','#30538d','#9bf6fb','#439ede','#2359a9','#86dfff'],
 ['#171940','#503675','#f79b92','#825e95','#503868','#fe9f85','#903e82','#4d3165','#dc6176'],
 ['#191743','#413996','#f39ac1','#664f99','#2b2957','#ffd3a8','#c46b99','#5e355f','#ff7992']
];
let theme,sky,far,near,scenery=[],millBlades=[],falls=[];
function cloud(x,y,s,col){
 at(x,y,s);let g=grad(-64,80,col,'#ffffffe0','#def4ffbb');
 shape('M-130 7Q-124 -12 -85 -11 Q-84 -46 -44 -36C-22 -93 45 -81 50 -36Q87 -49 96 -14Q135 -17 153 5Q69 21 -130 7Z',g);
 shape('M-82 -9Q-70 -40 -40 -30Q-12 -85 31 -56Q-6 -70 -27 -20Q-61 -30 -82 -9',col);end()
}
function crown(x,y,s,color1,color2,r){
 at(x,y,s);let g=grad(-52,65,color1,color2);
 for(let j=0;j<14;j++){let a=j*TAU/14;dot(38*cos(a),-13+25*sin(a),14+r()*12,g)}
 oval(0,-15,45,31,g);
 for(let j=0;j<38;j++){let dx=r()*92-46,dy=-38+r()*40+abs(dx)*.18;oval(dx,dy,r()*6+3,3,j%3?'#ffffac47':'#153d471e',null,0,r()*2-1)}
 end()
}
function mill(x,y,s,roof){
 at(x,y,s);
 poly([-45,2,-25,-114,24,-114,49,2],grad(-110,112,'#f6c473','#fff7cc','#ffc286'),'#a96453',3);
 for(let i of [-1,1]){poly([i*25,-111,i*40,0],null,'#bd7651',6);box(i*21-5,-50,10,20,4,'#497188','#ac6553',3)}
 box(-11,-32,22,36,9,'#a36653','#773c3f',3);
 shape('M-41 -103Q-31 -142 0 -158Q25 -147 42 -105Q15 -92 -41 -103Z',grad(-157,62,'#fffcc3',roof,'#b84448'),'#ad5141',3);
 box(-49,-71,98,7,2,'#d58655','#94564d',2);
 poly([0,-156,0,-183],null,'#994d45',3);poly([0,-182,34,-175,0,-168],roof);
 end()
}
function rotor(x,y,s){
 at(x,y,s,t*.34);
 for(let j=0;j<4;j++){c.rotate(Math.PI/2);poly([-5,5,-5,-100,0,-106,0,0],'#985742');poly([0,-32,20,-36,24,-104,0,-106],'#fff6cd','#c78959',2);for(let n=0;n<5;n++)poly([1,-40-n*14,21,-42-n*14],null,'#e8ba81',2)}
 dot(0,0,10,'#ffe18d','#aa5b40',3);dot(-1,-1,4,'#a66351');end()
}
function island(x,y,s,r,withMill,water){
 at(x,y,s);
 let p=theme;
 shape('M-159 0L-138 51L-118 60L-92 110L-65 111L-35 152L-20 127L12 173L45 126L66 132L97 90L126 86L153 -4Z',grad(0,169,'#945d60','#bb856b',p[3]));
 for(let i=0;i<18;i++){let u=r()*252-126;poly([u,-1,u+16,3,u+10,128-abs(u)*.68],i%2?'#723b522e':'#ffd19157')}
 if(water){
 shape('M-89 2L-38 3Q-33 137 -20 340L-125 340Q-87 144 -89 2',grad(0,340,'#c4ffff','#58cef4','#87eafb00'));
 for(let i=0;i<6;i++){let u=-86+i*9;poly([u,2,u+(i-3)*6,260],null,grad(0,260,'#fff','#c8ffff00'),2+r()*5)}
 falls.push([x-63*s,y,s])
 }
 oval(0,-2,158,29,p[6]);oval(0,-12,157,23,p[5]);
 for(let i=0;i<8;i++)crown(-128+i*36,-21-r()*8,.55+r()*.44,p[5],p[6],r);
 if(withMill){
 if(zone===0){mill(25,-18,1,p[8]);millBlades.push([x+25*s,y-112*s,s])}
 else if(zone===1||zone===3){
 for(let i=-1;i<2;i++){at(58*i,-26,i?1:1.38);shape('M-23 0 Q1 -57 -11 -98 H11 Q8 -24 26 0Z','#894e47');crown(0,-84,1.2,p[5],p[6],r);crown(-24,-107,.94,p[5],p[6],r);crown(25,-116,.91,p[5],p[6],r);end()}
 }else if(zone===2){
 poly([-44,-12,-22,-149,23,-149,44,-12],white,'#9d4c44',4);poly([-36,-59,36,-59,30,-92,-30,-92],p[8]);box(-35,-181,70,39,4,'#ffc557','#784858',6);poly([-44,-179,0,-212,44,-179],p[8],'#784858',4);dot(0,-162,13,white)
 }else if(zone!==6){
 for(let i=-1;i<2;i++){at(68*i,-15,i?.82:1.24);box(-35,-120,70,123,4,p[4],'#41325c',3);poly([-48,-110,0,-201,48,-110],p[8],'#41325c',4);for(let j=0;j<3;j++)box(-8,-97+30*j,16,23,8,'#ffed99','#55385e',3);end()}
 }}

 for(let i=0;i<12;i++){let u=-142+i*26;if(!water||u< -100||u> -34)crown(u,4,.32+r()*.24,p[5],p[7],r)}
 end()
}
function skyLayer(p,r){
 box(0,0,1280,720,0,grad(0,615,p[0],p[1],p[2]));
 let glow=c.createRadialGradient(875,120,8,875,120,386);
 glow.addColorStop(0,'#fffbdac4');glow.addColorStop(1,'#fffca500');box(0,0,1280,600,0,glow);
 if(zone>=2)dot(875,160,65,zone>=4?'#fff5d9':'#fff5ba');
 if(zone>=4)for(let i=0;i<130;i++)star(r()*1280,r()*420,r()*4+1,white,null,1,4);
 for(let i=0;i<10;i++)poly([870,75,-300+i*220,720,-235+i*235,720],'#fff9c21a');
 c.globalAlpha=zone>=4?.24:.78;
 cloud(60,134,1.6,white);cloud(358,184,.83,white);cloud(774,225,1.5,white);cloud(1220,129,1.6,white);
 for(let i=0;i<9;i++)cloud(i*183,380+r()*99,1.5+r()*1.9,white);
 c.globalAlpha=1;
}
function distanceLayer(p,r){
 c.globalAlpha=.31;
 for(let i=0;i<17;i++){let x=i*130,y=320+120*r();box(x-110,y,210,450,103,p[3]);oval(x,y+44,90,46,p[3])}
 c.globalAlpha=.6;
 for(let i=0;i<10;i++){let x=30+i*230,y=445+r()*123;box(x-135,y-70,270,480,124,p[4]);crown(x,y,2.4,p[3],p[4],r)}
 c.globalAlpha=.62;island(222,324,.43,r,false,false);island(768,320,.32,r,false,true);island(1450,248,.57,r,true,true);c.globalAlpha=1
}
function middleLayer(p,r){
 if(zone===6)return;
 for(let i=0;i<36;i++)crown(i*98,530+sin(i*1.9)*60,2.05,p[5],p[4],r);
 if(zone===1||zone===3){
 for(let i=0;i<9;i++){let x=i*418+100;at(x,557,1,.13*sin(i));shape('M-72 20 Q-7 -128 -34 -345 L28 -356Q15 -88 70 12Z',grad(-350,380,p[7],'#6c4c59'));for(let j=0;j<7;j++)crown(r()*200-100,-370+r()*130,1.65+r(),p[5],p[6],r);end()}
 }
 if(zone>=4&&zone!==6)for(let i=0;i<22;i++){let x=i*152,h=140+r()*220;poly([x-55,520,x-31,520-h,x,464-h,x+29,527-h,x+46,520],grad(500-h,h,p[5],p[4]));poly([x-31,520-h,x,464-h,x-5,510], '#fff5')}
 island(557,256,.76,r,true,true);
 island(1202,264,.68,r,false,true);
 island(1790,290,.94,r,true,false);
 island(2500,306,.74,r,false,true);
 box(0,0,3072,720,0,grad(100,480,'#ffffeb08',p[1]+'72'))
}
function house(){
 at(91,0,.95);
 box(-122,-145,244,146,14,grad(-144,144,'#f7bc70','#fff8c0','#eeb576'),'#925540',5);
 box(-101,-230,38,95,5,'#c88252','#925540',4);box(-109,-232,53,20,4,'#ffc785','#925540',4);
 for(let n=0;n<5;n++){let w=93+n*19,y=-235+n*28;
 shape('M-'+w+' '+y+' Q0 '+(y-92+n*19)+' '+w+' '+y+' l14 38 Q0 '+(y+12)+' -'+(w+14)+' '+(y+38)+'Z',grad(y-22,61,'#ffbd69','#f67545','#ba413e'),'#a94936',4);
 for(let j=-4;j<=4;j++)poly([j*w/5,y-12,j*(w+12)/5,y+25],null,'#af443765',4)}
 shape('M-56 -133L0 -200L56 -133Z','#ffe6a5','#8a503e',6);
 poly([-62,-132,0,-206,63,-132],null,'#814434',15);poly([-62,-136,0,-210,63,-136],null,'#ffc464',8);
 dot(0,-154,24,'#fff7c1','#9a5544',4);star(0,-154,19,gold,'#ce6a2e');
 for(let i of [-1,1]){box(i*87-23,-88,46,58,21,'#83dfeb','#a0563a',6);poly([i*87,-86,i*87,-34],null,white,5);poly([i*87-20,-59,i*87+20,-59],null,white,5);box(i*87-30,-34,60,12,3,'#b86c3a','#864036',3)}
 box(-41,-106,82,135,40,grad(-100,100,'#ba7644','#633953'),'#874433',6);dot(0,-71,22,'#fff298','#7f4641',4);poly([-21,-71,21,-71],null,'#b76437',4);poly([0,-92,0,-51],null,'#b76437',4);dot(24,-26,6,gold,ink);
 end()
}
function fence(x,y,n){
 at(x,y);
 for(let j=0;j<2;j++)box(-5,-36+j*21,44*n,11,3,'#d38d4c','#99603b',2);
 for(let i=0;i<n;i++){let u=44*i;at(u,0,1,.07*cos(i));poly([-10,12,-10,-45,0,-57,10,-45,10,12],grad(-55,60,'#ffea9b','#db9755'),'#9c5938',2);dot(0,-30,3,'#8b5743');end()}end()
}
function flags(x,y,w){
 at(x,y);shape('M0 0 Q'+w*.5+' 116 '+w+' -25',null,'#7a5144',3);
 for(let j=0;j<12;j++){let f=(j+.5)/12;at(w*f,232*f*(1-f)-25*f*f,1,.5-f);poly([-13,0,13,0,0,32],['#ff686a','#ffda53','#65cde8',white][j%4],'#ffffffbf',1.4);end()}end()
}
function flowers(x,y,r,n){
 for(let j=0;j<n;j++){
 at(x+j*12,y,.5+r()*.67,r()-.5);poly([0,0,0,-17],null,'#488938',3);oval(-5,-7,7,3,'#74b733',null,0,.5);
 let f=[white,'#ffe551','#ff8f91',white][floor(r()*4)];
 for(let i=0;i<5;i++)dot(5*sin(i*1.257),-17+5*cos(i*1.257),3.8,f);
 dot(0,-17,3,'#ee9726');end()}
}
function ground(p,r,w,h,floating){
 if(zone===6){
 box(-6,-5,w+12,h,8,grad(0,h,'#ebafcd','#482959','#231f49'));
 for(let x=0;x<w;x+=80){poly([x,-2,x-80,36],null,'#fff8d555',2);box(x,55,76,115,6,'#251e3a','#a56c94',2);dot(x+38,106,31,'#3f2a56','#895b80',3);dot(x+38,106,15,'#281e42')}
 box(0,35,w,8,3,'#ffd5ec');for(let j=15;j<w;j+=40)dot(j,52,4,'#ffedb0');return
 }
 if(!floating){for(let j=0;j<w;j+=100){crown(j,-10,1+r()*.6,p[5],p[7],r)}
 if(zone===0){house();flags(186,-196,462);box(643,-235,10,238,4,'#a96b47','#754e49',3);dot(648,-238,9,gold,'#9d5935');fence(505,-10,5)}
 if(zone===2)for(let j=265;j<w;j+=690){at(j,0);box(-11,-177,22,180,5,'#995239','#473541',3);poly([14,-164,105,-57,14,-57],white,'#b65d50',3);poly([-12,-132,-75,-52,-12,-52],'#ff9965','#a35044',3);end()}
 if(zone!==6)for(let j=1010;j<w;j+=850)fence(j,0,6);
 for(let j=0;j<w;j+=80){if(zone===0&&j<160)continue;crown(j,-5,.35+r()*.33,p[5],p[6],r)}
 }
 box(0,0,w,h,26,grad(0,h,'#aa6644','#78423b','#52354a'),'#603742',3);
 c.save();c.beginPath();c.roundRect(0,0,w,h,26);c.clip();
 for(let j=0;j<h/37;j++)for(let i=-1;i<w/47;i++){
 let x=i*47+(j%2)*25,y=j*37+8;
 box(x,y,45,35,10,grad(y,38,j<2?'#e29b54':'#b26b48',j<2?'#ac5c37':'#673e43'),'#542f3636');
 oval(x+10+r()*22,y+6,6,3,'#fff3c12c');dot(x+14,y+21,3,'#4f202c33')}
 endClip();
 for(let i=12;i<w-6;i+=17){let a=r()*12+10;oval(i,17,13,a+4,'#714330');oval(i,13,13,a,p[7]);oval(i,10,13,a-2,p[6])}
 box(-3,-5,w+6,24,12,p[6],p[7],2);box(-4,-7,w+8,19,10,grad(-7,20,'#f8ff99',p[5],p[6]));
 for(let i=5;i<w-5;i+=5){let a=r()*9;poly([i,2,i-4,-3-a,i+6,0],r()>.5?p[5]:'#fcff945e');if(i%3===0)oval(i,9+r()*8,5,2,'#fcff955f')}
 for(let j=14;j<w-30;j+=90+r()*90)flowers(j,-4,r,2+floor(r()*4))
}
function endClip(){c.restore()}
function backdrop(){
 let p=theme=palettes[zone],r=seed(101+zone);
 millBlades=[];falls=[];
 sky=buffer(1280,720,()=>skyLayer(p,r));
 far=buffer(2112,720,()=>distanceLayer(p,r));
 near=buffer(3072,720,()=>middleLayer(p,r));
 scenery=platforms.map(([x,y,w],i)=>{let h=i?68:240,top=i?46:310;
 return {x:x-30,y:y-top,img:buffer(w+60,h+top+10,()=>{at(30,top);ground(p,r,w,h,i>0);end()})}})
}
function drawSky(cam,lift){
 c.drawImage(sky,0,0);
 at(-cam*.17,lift*.12);c.drawImage(far,0,0);if(millBlades.length)rotor(...millBlades[0]);end();
 at(-cam*.38,lift*.35);c.drawImage(near,0,0);
 for(let [x,y,s] of millBlades.slice(1))rotor(x,y,s);
 for(let [x,y,s] of falls.slice(2)){for(let i=0;i<25;i++){let a=(t*124+i*27)%280;oval(x+sin(i*91)*23*s,y+a*s,s,10*s,'#ffffff77')}}
 end();
 if(zone<4)for(let j=0;j<6;j++){at(1000+j*26-cam*.12+sin(t*.22)*50,162+19*sin(j*4+t*.8),.8);let b=sin(t*5+j)*5;shape('M-9 '+b+' Q-4 -2 0 4 Q4 -2 9 '+b,null,'#436687',2);end()}
 for(let i=0;i<30;i++){let x=((i*437+t*16-cam*.28)%1330+1330)%1330,y=110+((i*83+t*8)%450);star(x,y,3+sin(t*4+i)*2,'#fffacacc',null,1,4)}
}
function gate(x,y,open){
 at(x,y);let glow=open?'#71ffef':'#a7b7d2';oval(0,-61,49,70,'#48396694','#543b50',12);oval(0,-61,43,65,grad(-124,128,open?'#8154fa':'#443952',open?'#22c6ff':'#746789',glow),glow,5);
 for(let i of [-1,1]){box(i*49-9,-75,18,74,5,'#f3b56b','#7b4f49',3);dot(i*49,-78,12,gold,ink,3);dot(i*49,-78,7,glow)}
 for(let i=0;i<4;i++){let k=(i+t*1.5)%4;oval(0,-61,9*k,14*k,null,'#ffffff6b',2)}
 star(0,-127,24,gold,ink,3);star(0,-127,13,white,null);label(open?'다음 섬':'봉인된 문',0,-165,18);end()
}
