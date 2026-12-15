// 观海平台、天象厅与春涛园入口。复用实拍描出的「金中」字架及原水池的标高。
const {sin,cos,PI,ceil,hypot,max,min,abs,asin}=Math,T=2*PI
const lerp=(a,b,t)=>a+(b-a)*t

function planetarium({group,cyl,solid,mat,stone,tile,dark,metal,glass,rod,rail,box,block,sign}){
 group('planetarium/0')
 const radius=5.5,base=5.06,low=3.25,cy=5.48
 cyl(tile,0,1.55,0,base,3.1,72)
 cyl(stone,0,.16,0,5.12,.32,72)
 cyl(0xeee9dd,0,3.035,0,5.27,.22,72)
 cyl(metal,0,3.215,0,5.14,.158,72)
 // 用径向法线连续的半球面替换旧平面拼板。实拍中存在三角分缝，仅保留细压条。
 const start=asin((low-cy)/radius),angle=t=>lerp(start,PI/2,t)
 const unit=(a,t)=>[cos(angle(t))*cos(a),sin(angle(t)),cos(angle(t))*sin(a)]
 const dome={p:[],n:[],i:[]},N=96,B=36
 for(let j=0;j<=B;j++)for(let k=0;k<(j===B?1:N);k++){
  const n=unit(k*T/N,j/B)
  dome.p.push(...n);dome.n.push(...n)
  if(j===B)break
  const a=j*N+k,b=j*N+(k+1)%N
  if(j<B-1)dome.i.push(a,a+N,b,b,a+N,b+N)
  else dome.i.push(a,N*B,b)
 }
 solid(mat(4,0xd8dcdf),dome,[0,cy,0],radius,radius,radius)
 const p=(a,t)=>unit(a,t).map((u,i)=>u*(radius+.006)+(i===1?cy:0))
 const seam=mat(4,0x888e92)
 for(let j=0;j<10;j++){
  const n=j<7?30:j===7?24:j===8?18:9
  for(let k=0;k<n;k++){
   const a=(k+.5*(j%2))*T/n
   for(const d of [0,1,-1]){
    if(d<0&&j===9)continue
    let from=p(a,j/10)
    for(let i=1;i<=4;i++){
     const t=i/4,to=p(a+(d?d*.5:1)*T/n*t,(j+(d?t:0))/10)
     rod(seam,from,to,.008,5);from=to
    }
   }
  }
 }
 box(dark,0,1.6,5,1.95,2.7,.22)
 for(const s of [-1,1]){
  box(glass,s*.448,1.64,5.14,.84,2.14,.09)
  box(metal,s*.095,1.6,5.21,.048,.49,.047)
  rail([s*1.2,.76,5.14],[s*1.2,.035,7.09],.92,2)
  rod(metal,[s*1.17,3.1,4.94],[s*1.17,2.89,6.62],.032)
 }
 box(mat(4,0x8098a2),0,2.85,5.78,2.85,.12,1.77)
 for(let i=0;i<5;i++)block(stone,0,.76-i*.15,5.26+.391*i,2.56,.78-i*.15,.395)
 const a=-.42
 sign('天象厅',0x242a2e,-5.12*sin(a),2.55,5.12*cos(a),1.35,.43,a,'黑体')
}

// 广场上枝干分叉的老榕，露根和下垂的气根均落在树池内。
function banyan({cyl,mat,ball,rod,ring,rng,pick,grass,stone},x,y,z,r){
 const bark=mat(10,0x715139),lime=0xe7e1d2
 const at=(u,v,w)=>[x+r*u,y+r*v,z+r*w]
 cyl(grass,x,y+.041,z,2*r,.095,36)
 ring(stone,x,z,2.17*r,2.17*r,.22*r,y+.12,.21,36)
 for(let k=0;k<10;k++){
  const a=T*k/10,u=cos(a),v=sin(a)
  rod(k%3?lime:bark,at(1.6*u,.07,1.6*v),at(.23*u,.81,.23*v),r*.143,7)
  rod(lime,at(.31*u,.14,.31*v),at(.27*u,1.25,.27*v),r*.214)
  const fork=at(-.25+.33*u,3.16+.51*sin(a),.34*v)
  rod(bark,at(.27*u,1.25,.27*v),fork,.208*r)
  const elbow=at(1.98*u,4.39+rng(),2.08*v)
  rod(bark,fork,elbow,.175*r)
  if(k%3===0)rod(bark,elbow,at(1.42*u,.15,1.42*v),.049*r)
  for(const t of [-.3,.27]){
   const b=a+t,d=3.7+.85*rng(),U=d*cos(b),V=d*sin(b),h=6.45+rng()*1.46
   rod(bark,elbow,at(U,h,V),.094*r)
   for(let j=0;j<7;j++){
    const f=2.4*j,bud=r*(.96+rng()*.78)
    ball(mat(5,pick([0x396a36,0x447e3e,0x537a2f,0x659237,0x538433])),
     ...at(U+cos(f),h+.53*sin(2*f),V+sin(f)),bud,bud*.8,bud,8)
   }
  }
 }
 for(let i=0;i<12;i++)ball(mat(5,pick([0x608334,0x528439,0x648c42])),
  ...at(1.72*cos(i*2.4),8.4+.9*sin(3*i),1.72*sin(i*2.4)),2.13*r,1.74*r,2.12*r,9)
}

export function lookout(ctx){
 planetarium(ctx)
 const {ref,group,box,mat,block,rod,cyl,ball,poly,quad,rail,rock,hedge,sign,stone,grass,metal,veg,glow}=ctx
 const {ground:y}=ref.landmarks.lookout
 group('22 观海平台 · 红砖广场与榕树')
 // 海侧弧栏与砖地使用同一边线。两端分别接百步梯上方校道和五一楼。
 const rim=x=>-159.15+.016*(x-144)**2
 const lip=Array.from({length:49},(_,i)=>[132+i*.5625,rim(132+i*.5625)])
 const pad=[...lip,[159,-137],[132,-137]]
 poly(mat(14,0xa19584),pad,y-.29,10.9)
 poly(stone,pad,y-.072,.22)
 poly(0x8a5846,pad,y-.021,.055)
 const brick=[0xb97765,0xc88874,0xbe7a6a,0xc98271,0xc47c67,0xba7b69]
 for(let j=0;j<89;j++){
  const z=-137-j*.25-.004
  for(let i=-1;i<54;i++){
   const x=132+i*.5+(j%2)*.25,a=max(132,x)+.004,b=min(159,x+.5)-.004
   const edge=u=>max(z-.242,rim(u)+.012)
   if(a>=b||max(edge(a),edge(b))>=z)continue
   const m=Math.round((a+b)/6)*3,ends=[a,...[m-.066,m+.066].filter(q=>q>a&&q<b),b]
   for(let k=1;k<ends.length;k++){
    const l=ends[k-1],r=ends[k]
    const c=j%12===0||abs((l+r)/2-m)<.066?0xdcb89e:brick[(7*i+11*j+i*j+128)%6]
    quad(c,[l,y,edge(l)],[l,y,z],[r,y,z],[r,y,edge(r)])
   }
  }
 }
 const steel=mat(4,0xb6c0c3)
 for(let j=0;j<lip.length;j++){
  const [x,z]=lip[j]
  if(j%3===0){
   cyl(steel,x,y+.58,z+.14,.046,1.16,10)
   box(metal,x,y+.035,z+.14,.16,.07,.16)
  }
  if(!j)continue
  const [u,v]=lip[j-1]
  for(let h of [.28,.56,.84,1.13])rod(steel,[u,y+h,v+.14],[x,y+h,z+.14],h>1?.052:.024,8)
 }
 for(const x of [132.11,158.89]){
  rail([x,y,rim(x)+.15],[x,y,x<140?-149.04:-137.14],1.13,4)
  if(x<140)rail([x,y,-145.96],[x,y,-137.14])
 }
 for(const [a,b] of [[132.09,139.41],[142.59,158.9]])rail([a,y,-137.14],[b,y,-137.14])
 // 沿平台步行视线放置砥行石、白色树干的小树、石椅和 F 栋一侧的石桌。
 block(grass,148.56,y+.043,-152.1,4.5,.09,3.7)
 rock(149.34,y+1.03,-152.2,.95,1.91,.77,0xaea395)
 veg.push([147.5,y,-151.85,9.37,2.31])
 rod(0xe8e1d2,[147.5,y,-151.85],[147.5,y+1.79,-151.85],.346)
 for(const k of [-1,1])rod(0x826348,[147.5+k*1.21,y,-151.19],[147.5,y+2.12,-151.85],.052)
 rock(147.37,y+.34,-150.38,.79,.69,.51,0xbbb09f)
 sign('砥 行',0x9f241d,147.27,y+.457,-149.86,.864,.317)
 for(const x of [136.2,146.83,152.32]){
  const z=rim(x)+1.25
  for(let s of [-1,1])block(stone,x+s*.91,y+.397,z,.26,.4,.42)
  block(stone,x,y+.505,z,2.62,.16,.545)
 }
 banyan(ctx,151.12,y,-143.21,1.09)
 banyan(ctx,135.3,y,-140.21,.77)
 hedge([132.74,y,-155.83],[132.74,y,-149.59],.58,1.27,true)
 hedge([158.05,y,-155],[158.05,y,-138.24],.54,1.51)
 for(const x of [153.4,156.03]){
  cyl(stone,x,y+.37,-151,.144,.74)
  cyl(stone,x,y+.79,-151,.61,.116,22)
  for(let j=0;j<4;j++)cyl(stone,x+.93*cos(j*PI/2),y+.236,-151+.93*sin(j*PI/2),.203,.47)
 }
 for(const [x,z] of [[157.4,-146.46],[133.43,-149.5],[143.54,-138.2]])glow(x,y,z)
 // 圆形景石草坪和梦之谷。绕开连接西侧红砖步道的轴线。
 cyl(grass,144.96,y+.072,-142.5,1.79,.15,28,1.32)
 rock(144.96,y+.44,-142.5,1.19,.861,.764,0x948573)
 rock(133.81,y+.513,-144.22,1.69,1.8,1.04)
 hedge([132.67,y,-144.01],[134.8,y,-144.01],.55,.38,true)
 sign('梦之谷',0xa52b23,133.74,y+.89,-145.36,1.54,.54,PI)
 // 西侧百步梯上端通往平台，坡道向水池的一侧保留护栏。
 group('29 春涛园 · 入口题石与池边步道')
 const points=[[100.03,40.18,-142],[101,40.13,-142],[114,39.49,-146.58],[116,39.49,-146.58]]
 for(let k=1;k<points.length;k++){
  const [x,h,z]=points[k-1],[X,H,Z]=points[k]
  const p=(u,v)=>[lerp(x,X,u),lerp(h,H,u)+.032,lerp(z,Z,u)+v]
  const m=ceil(hypot(X-x,Z-z)/.4)
  for(let i=0;i<m;i++)for(let j=0;j<7;j++){
   const l=i/m,r=(i+.987)/m,a=j*.38-1.33,b=a+.375
   quad(brick[(i+j*3)%6],p(l,a),p(l,b),p(r,b),p(r,a))
  }
  if(k>1)rail(p(0,-1.23),p(1,-1.23),1.04,3)
 }
 rail([119,40.21,-148.82],[132,42.06,-148.82],1.04,3)
 rock(102.31,40.93,-140.04,1.11,2.09,.86,0x918675)
 rock(103.51,40.4,-140.19,.87,.99,.71)
 for(let j=0;j<3;j++)sign('春涛园'[j],0x17492e,102.32,41.94-j*.54,-140.94,.446,.48,PI,'楷体')
 hedge([101.05,40.11,-140.74],[103.46,40.11,-141.09],.32,.366)
}

export function lookoutPage(source){
 function edit(a,b){
  if(!source.includes(a))throw Error('观海平台模板已变动 '+a)
  source=source.replace(a,()=>b)
 }
 const a=source.indexOf('const az=oz-4.35;'),b=source.indexOf("labelAnchors.push({name:'观海平台'",a)
 if(a<0||b<a)throw Error('未找到旧观海平台树池')
 source=source.slice(0,a)+'const az=oz-4.35;\n        '+source.slice(b)
 edit('[141,-143,lookoutY]','[141,-137.04,lookoutY]')
 edit('if(x>129&&x<153&&z> -161&&z< -141)','if(x>128&&x<164&&z> -164&&z< -134)')
 edit('const canPlant = (x, z) =>','const canPlant = (x, z) => !(x>129&&x<162&&z> -164&&z< -134) &&')
 edit('{"name":"观海平台","eye":[135.3,51.6,-137.1],"target":[145,41,-163],"portraitFov":64}',
  JSON.stringify({name:'观海平台',eye:[140.2,46.75,-140.37],target:[141.3,44.61,-154.28],portraitEye:[140.1,46.05,-139.5],portraitTarget:[141.1,44.23,-154.35],portraitFov:62}))
 return source
}
