// 礐石校本部山侧。所有建筑均按分层局部坐标生成，室外场地沿用全校沙盘米制标高。
export function hillside({ref,sc,solid,box,beam,quad,mat,group,extrusion}){
 const {PI,cos,sin,hypot,atan2}=Math
 const building=id=>ref.buildings.find(b=>b.id===id)
 const blend=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
 const rod=(c,a,b,r,n=8)=>beam(c,a,b,r,r,n)
 const round=(c,x,y,z,r,h,n=14,d=r)=>solid(c,'cyl(1,1,segs='+n+')',[x,y,z],r,h,d)
 const ball=(c,x,y,z,r,h=r,d=r,n=8)=>solid(c,'sphere(1,segs='+n+')',[x,y,z],r,h,d)
 const slab=(c,x,y,z,w,h,d,a=0)=>box(c,x,y-h/2,z,w,h,d,a)
 const paving=mat(17,0xbab8ad),silver=mat(4,0xc2ccd0),hand=mat(4,0x8da0ad),iron=0x424f58
 const white=0xeeeae1,ochre=0xbe834e,glass=mat(13,0x354854),charcoal=0x495159
 let seed=67713
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 function frame(x,z,a){
  const at=(u,y,v)=>[x+u*cos(a)-v*sin(a),y,z+u*sin(a)+v*cos(a)]
  const block=(c,u,y,v,w,h,d,angle=0)=>box(c,...at(u,y,v),w,h,d,a+angle)
  const bar=(c,p,q,r,n=7)=>rod(c,at(...p),at(...q),r,n)
  return {at,block,bar}
 }
 // 129 楼，补足条石转角、窗檐、排水和设备支架，门厅对正球场下行梯。
 function aFloor(b,i,h,o){
  const {block:B,bar}=frame(o.x-b.x,o.z-b.z,o.angle)
  const sand=[0xc1b6a3,0xb4a999,0xbfb5a7,0xa59a8a],pipe=0xb3b7af
  function unit(x,z,side){
   B(0xd7d9d4,x,.66,z,.94,.62,.5)
   B(0x73848a,x+.12,.66,z+.257*side,.53,.55,.026)
   bar(0x384953,[x+.12,.66,z+side*.26],[x+.12,.66,z+side*.284],.223,16)
   for(let j=-2;j<=2;j++)B(0x96a5a5,x+.12,.66+.076*j,z+side*.287,.355,.016,.016)
   for(let s of [-1,1])B(iron,x+s*.34,.315,z,.048,.061,.67)
   bar(pipe,[x-.43,.55,z],[x-.7,.39,z-.18*side],.032)
  }
  for(const s of [-1,1]){
   for(let n=0;n<6;n++){
    const y=(n+.5)*h/6,w=(n%2?1.18:.73)
    for(const d of [-1,1]){
     const c=pick(sand)
     B(c,s*(17.44-w/2),y,d*10.23,w,h/6-.02,.114)
     B(c,s*17.4,y,d*(10.23-(1.91-w)/2),.112,h/6-.02,1.91-w)
    }
    B(pick(sand),s*(8.99+w/2),y,10.24,w,h/6-.02,.11)
   }
   B(0x94887a,s*13.19,.11,10.25,8.3,.19,.24)
   B(0x82796b,s*13.19,h-.27,10.25,8.3,.064,.22)
   for(const x of [9.19,16.34])bar(pipe,[s*x,0,10.49],[s*x,h,10.49],.055)
   if(i<2)unit(s*11.24,10.62,1)
   if(i===1)unit(s*15.35,10.62,1)
   if(!i)B(0x81796d,s*17.42,.31,0,.17,.62,20.5)
  }
  for(let j=-4;j<=4;j++){
   const x=o.bay*j
   if(j===1)continue
   B(0xb7aa97,x,2.94,-10.43,1.92,.135,.64)
   B(0x928672,x,2.857,-10.47,1.83,.039,.54)
   if(i<2&&(j%2===0||j===3))unit(x,-10.57,-1)
   if(j%2===0){
    bar(0x949c9d,[x-.93,0,-10.37],[x-.93,h,-10.37],.047)
    B(iron,x-.93,1.08,-10.37,.16,.058,.125)
   }
  }
  if(!i){
   B(0x898173,-7.83,.26,-10.22,19.13,.52,.2)
   B(0x898173,11.5,.26,-10.22,11.8,.52,.2)
  }
  if(i===2){
   for(let j=0;j<19;j++)B(0x775447,5.7,h+.369,-9.77+j*1.07,22.6,.017,.046)
   for(let j=0;j<35;j++)B(0xad7658,-5.3+j*.65,h+.367,0,.086,.02,20.06)
   for(const x of [-6,6])for(const side of [-1,1])bar(iron,[x,h+2.86,4],[x+side*1.14,h+.46,4.72],.038)
   for(const x of [-12,-7,0,7,12])bar(pipe,[x,h+.56,-8.9],[x,h+.56,2.95],.043)
  }
  for(let j=-2;j<=2;j++){
   const x=j*3.42,z=9.8+1.25*(1-x*x/81)
   if(i===1){
    for(const s of [-1,1]){
     const u=x+s*.37
     B(0xe2dfd6,u,1.58,z+.156,.324,.674,.063)
     B(0xa5b0bd,u,1.673,z+.14,.553,.204,.092)
    }
   }
   if(i){
    B(0xa19b8f,x,.969,z+.089,3.48,.093,.187,-.03*x)
    B(iron,x,1.214,z+.089,3.48,.043,.064,-.03*x)
    B(0x898677,x,.612,z+.183,.154,1.215,.095)
   }
  }
  if(i===1){
   for(let j=-2;j<=2;j++)for(const s of [-1,1]){
    let x=j*3.42+s*.18
    bar(iron,[j*3.42,2.07,11.2],[x,1.83,11.2],.012)
   }
  }
 }
 // 92 楼。以广场端山墙左角为原点，长轴沿测绘轮廓；钢梯、平台和护栏均随所属层拆开。
 function cFloor(b,i,h){
  const [x,z]=b.outline[0],a=atan2(6.49,20.22)
  const {at,block:B,bar}=frame(x-b.x,z-b.z,a)
  const top=i===b.floors-1,shell=mat(2,0xe1e0d6),rail=0x929fa2,steel=0x475868
  const shape=b.outline.map(([u,v])=>[u-b.x,v-b.z])
  solid(shell,extrusion(shape),[0,h/2,0],1,h,1)
  // 外廊转过凹口，梯侧山墙只留出口与楼名。
  for(const [edge,[u,v]] of shape.entries()){
   let [U,V]=shape[(edge+1)%shape.length],len=hypot(U-u,V-v),ang=atan2(V-v,U-u)
   const {block:D}=frame(u,v,ang),walk=[1,2,4].includes(edge)
   const bays=Math.max(1,Math.round(len/3.65)),pitch=len/bays
   D(0xabb0aa,len/2,h-.15,.048,len+.1,.21,.178)
   if(top){
    D(0x666560,len/2,h+.22,0,len+.12,.49,.23)
    D(ochre,len/2,h+.28,.134,len+.1,.68,.2)
    D(0xedbd83,len/2,h+.64,.12,len+.16,.081,.29)
   }
   if(!edge||edge===3||edge===5)continue
   if(walk){
    D(0xd8d6cb,len/2,.026,.92,len+.11,.13,1.91)
    D(0x95938c,len/2,h-.155,.95,len+.09,.105,1.96)
    D(top?ochre:0xe4ded0,len/2,h-.04,.95,len+.17,top?.43:.17,1.98)
    if(top)D(ochre,len/2,h+.29,1.87,len+.23,.75,.22)
    for(let k=0;k<=bays;k++)D(shell,k*pitch,h/2,1.67,.18,h,.23)
    if(i){
     D(0x858882,len/2,.27,1.82,len,.42,.116)
     for(const y of [.52,.95,1.084])D(rail,len/2,y,1.82,len,.047,.056)
     for(let j=.09;j<len;j+=.175)D(rail,j,.741,1.82,.025,.56,.029)
    }
   }
   for(let j=0;j<bays;j++){
    const mid=(j+.5)*pitch,wx=mid+(walk?.51:0),w=walk?1.28:1.79
    D(0xf6f3e7,wx,1.73,.052,w+.16,1.68,.14)
    D(glass,wx,1.73,.137,w,1.51,.04)
    D(0xc6c8bd,wx,1.73,.18,.061,1.51,.056)
    D(0xc6c8bd,wx,2.1,.18,w,.052,.063)
    D(0xd3d4c9,wx,.88,.17,w+.22,.115,.36)
    if(walk){
     D(0x726252,mid-.94,1.24,.084,.88,2.39,.15)
     D(glass,mid-.94,2.127,.18,.75,.47,.06)
     D(0xd2be88,mid-.94,2.63,.12,.42,.19,.042)
    }else if(j%2===0){
     D(0xd0d2cc,mid,.49,.33,.9,.58,.48)
     D(0x6e8287,mid+.15,.5,.58,.46,.44,.046)
     D(0x979e9e,mid-1.28,h/2,.13,.095,h,.133)
    }
   }
  }
  B(0xced1cc,-.052,h/2,1.21,.2,h,1.79)
  B(glass,-.11,1.2,9.74,.23,2.38,1.31)
  const post=(u,v)=>B(steel,u,h/2,v,.16,h,.17)
  const bars=(u,L,R,Y,H)=>{
   for(const y of [.095,.92,1.04])bar(rail,[u,Y+y,L],[u,H+y,R],.025)
   const n=Math.ceil((R-L)/.177)
   for(let k=0;k<=n;k++)B(rail,u,Y+.5+(H-Y)*k/n,L+(R-L)*k/n,.028,.91,.032)
  }
  for(const u of [-.17,-3.43]){
   for(const v of [2.67,4.41,8.52,10.44])post(u,v)
   B(steel,u,h-.095,6.555,.161,.19,7.97)
  }
  for(const v of [2.67,10.44])B(steel,-1.8,h-.094,v,3.44,.19,.16)
  if(!top){
   for(const [v,y] of [[3.52,h*.5],[9.5,h]]){
    B(steel,-1.8,y-.091,v,3.49,.176,1.93)
    B(0xb1826e,-1.8,y,v,3.43,.048,1.86)
    if(y<h||i<4){
     bars(-3.47,v-.87,v+.87,y,y)
     const end=v+(v<6?-1:1)*.92
     for(let k=0;k<=19;k++)B(rail,-3.49+.176*k,y+.55,end,.029,.95,.032)
     B(rail,-1.8,y+1.04,end,3.42,.063,.055)
    }
   }
   for(let j=0;j<2;j++){
    const u=j===0?-1:-2.62,start=j===0?8.53:4.48,end=13.01-start
    for(let k=0;k<10;k++){
     const v=start+(end-start)*(k+.5)/10,Y=(j*10+k+1)*h/20
     B(0xa3634d,u,Y-.062,v,1.55,.121,.413)
     B(0xe1cab2,u,Y-.017,v,1.56,.042,.416)
    }
    for(const side of [-1,1]){
     const U=u+.737*side,lo=Math.min(start,end),hi=Math.max(start,end)
     beam(steel,at(U,h*j/2-.126,start),at(U,h*(j+1)/2-.126,end),.097,.172)
     bars(U,lo,hi,h/2,h*j)
    }
   }
  }else{
   B(0x929997,-1.8,h-.02,6.53,3.62,.12,8.05)
   B(rail,-.973,1.03,8.57,1.612,.063,.053)
   for(let j=0;j<10;j++)B(rail,-.22-j*.165,.51,8.57,.033,1.04,.033)
   bars(-3.47,8.57,10.44,0,0)
   B(rail,-1.8,1.04,10.44,3.45,.06,.06)
   for(const [u,v] of [[24,4],[22.6,23]]){
    B(shell,u,h+1.55,v,6,3.1,5.08)
    B(ochre,u,h+3.25,v,6.62,.55,5.69)
    B(glass,u-3.04,h+1.73,v,.17,1.26,2.58)
   }
   for(const v of [4.3,6.05,7.8]){
    round(silver,...at(13,h+1.05,v),.697,1.97,16)
    for(let j=0;j<5;j++)round(0x7a8588,...at(13,h+.26+j*.4,v),.721,.046)
   }
  }
 }
 // 以 Sculta 球体为母体，沿三组节理压切。重算法线，保留大小石块各自不规则的轮廓。
 function granite(c,x,y,z,r,h,d,tilt=0,flat=false){
  const base=sc('sphere(1,segs=18)'),p=new Float32Array(base.p),n=new Float32Array(p.length)
  const key=rnd()*4
  for(let i=0;i<p.length;i+=3){
   let X=p[i],Y=p[i+1],Z=p[i+2],k=1+.098*sin(4*X+2*Z+key)*cos(4*Y-key)+.047*sin(7*Z+9*Y)
   p[i]=Math.max(-.91,Math.min(.94,k*X))+tilt*Y
   p[i+1]=Math.min(.87+.08*X,k*Y)
   p[i+2]=Math.min(flat?.75:.86-.21*X,k*Z)
  }
  for(let i=0;i<base.i.length;i+=3){
   const ids=[base.i[i]*3,base.i[i+1]*3,base.i[i+2]*3], [a,b,c]=ids
   for(let j=0;j<3;j++){
    let u=(j+1)%3,v=(j+2)%3,norm=(p[b+u]-p[a+u])*(p[c+v]-p[a+v])-(p[b+v]-p[a+v])*(p[c+u]-p[a+u])
    for(let k of ids)n[k+j]+=norm
   }
  }
  for(let j=0;j<p.length;j+=3)if(hypot(n[j],n[j+1],n[j+2])<1e-7)n.set(base.n.slice(j,j+3),j)
  solid(mat(18,c),{p,n,i:base.i},[x,y,z],r,h,d)
 }
 function hedge(a,b,r,h){
  let count=Math.ceil(hypot(...a.map((v,i)=>v-b[i]))/(r*1.11))
  for(let j=0;j<=count;j++){
   const [x,y,z]=blend(a,b,j/count)
   ball(mat(5,pick([0x526d30,0x557c34,0x61843c,0x70903c])),x,y+h*.72,z,r*(1+rnd()*.28),h*(.86+rnd()*.32),r,7)
  }
 }
 function stoneTable(x,y,z){
  const stone=mat(18,0xc8b2a4)
  round(stone,x,y+.366,z,.196,.732)
  round(stone,x,y+.713,z,.38,.12)
  round(stone,x,y+.81,z,.695,.111,28)
  for(let i=0;i<4;i++){
   let u=x+cos(i*PI/2)*1.03,v=z+sin(i*PI/2)*1.03
   round(stone,u,y+.21,v,.21,.42,12)
   round(stone,u,y+.431,v,.235,.064,16)
  }
 }
 // 六角攒尖顶：每坡独立起翘，筒瓦沿曲面布置，檐角和脊收头上挑。
 function gazebo(X,Y,Z,main){
  const column=mat(2,0xebece6),terra=0xbc5428,lip=0xe48234
  const scale=main?1:.89
  function pt(a,r,y){return [X+sin(a)*r*scale,Y+y*scale,Z+cos(a)*r*scale]}
  const ring=(r,y,h,c)=>solid(c,extrusion(Array.from({length:6},(_,i)=>[(r*scale)*sin(PI*(i+.5)/3),(r*scale)*cos(PI*(i+.5)/3)])),[X,Y+(y+h/2)*scale,Z],1,h*scale,1)
  for(let k=0;k<3;k++){
   ring(3.13-k*.3,.155*k,.148,mat(1,0xb0b2ac))
   ring(3.17-k*.3,.155*k+.119,.041,mat(1,0xd2d3c8))
  }
  ring(2.48,3.385,.148,column)
  ring(3.08,3.571,.115,0xdfdbcd)
  for(let j=0;j<6;j++){
   const a=(j-.5)*PI/3,b=a+PI/3
   const edge=(t,y,r=2.06)=>blend(pt(a,r,y),pt(b,r,y),t)
   const across=(r,y,w,h,c)=>beam(c,pt(a,r,y),pt(b,r,y),w,h)
   round(column,...pt(a,2.06,1.942),.164*scale,2.961*scale,18)
   for(const [y,h,r] of [[.53,.11,.225],[.656,.13,.193],[3.014,.11,.186],[3.147,.157,.205],[3.318,.184,.276]])
    round(column,...pt(a,2.06,y),r*scale,h*scale,12)
   across(2.06,3.266,.29,.31,column)
   across(2.67,3.493,.22,.18,column)
   for(const s of [0,1]){
    beam(column,edge(s,2.838),edge(s? .748:.252,3.217),.159,.132)
    for(let k=0;k<3;k++)beam(column,edge(s,3.074+.118*k),edge(s? .85-k*.048:.15+k*.048,3.074+.118*k),.307+k*.058,.127)
   }
   if(j!==0&&j!==4){
    across(2.01,.844,.405,.124,0xc4c6ba)
    across(2.11,1.45,.196,.127,column)
    for(let k=1;k<=6;k++){
     round(column,...edge(k/7,1.127,2.11),.047,.565*scale,8)
     round(column,...edge(k/7,1.34,2.11),.066,.113*scale,8)
    }
    for(const t of [.21,.79])round(column,...edge(t,.66),.084,.39*scale,8)
   }
   const tile=(t,f)=>edge(f,3.696+1.863*(1-t)**1.82+.34*t**4*(2*f-1)**6,3.37*t)
   const N=18,M=8
   for(let k=0;k<N;k++){
    const f=k/N,tint=mat(15,pick([0xd66e2b,0xd3752d,0xe68e3c,0xe7943b,0xb95523]))
    for(let m=0;m<M;m++){
     let lo=.02+.98*m/M,hi=.02+.98*(m+1)/M,p=tile(lo,f),q=tile(hi,f)
     quad(terra,p,q,tile(hi,f+1/N),tile(lo,f+1/N),true)
     if(k===0||m>=2||k%3===0)rod(k?tint:lip,p,q,k?.047:.102,6)
    }
    let p=tile(1,f),q=tile(1,f+1/N)
    beam(lip,p,q,.112,.162)
    ball(terra,...p,.062,.085,.062,7)
   }
   for(const [r,R,y,H] of [[3.2,3.48,3.951,4.083],[3.48,3.585,4.083,4.226],[3.585,3.555,4.226,4.396]])rod(terra,pt(a,r,y),pt(a,R,H),.072)
   for(let k=1;k<6;k++)beam(column,edge(k/6,3.496,2.08),edge(k/6,3.615,3.24),.104,.149)
  }
  for(const [y,r,h] of [[5.51,.248,.17],[5.658,.172,.15],[5.82,.092,.3]])round(lip,X,Y+y*scale,Z,r*scale,h*scale,14)
  ball(terra,X,Y+5.984*scale,Z,.093,.133,.093)
  if(main){
   box(0x9c7737,X,Y+3.208,Z+1.95,1.57,.59,.118)
   box(0x293c3c,X,Y+3.208,Z+2.018,1.505,.53,.053)
  }
 }
 const H=ref.landmarks.pavilion.ground,L=H-2.45
 function pavilion(){
  group('12 守素亭 · 校训石台')
  const [x,z]=ref.landmarks.pavilion.location
  gazebo(x,H,z,true)
  // 石平台、二层低墙、与下坪相连的十五级踏步。
  slab(mat(14,0x918b7d),23.92,H-.103,-39.35,14.21,6,8.73)
  slab(paving,23.92,H,-39.35,14.36,.127,8.86)
  slab(0x809955,22.91,L,-31.89,12.16,4.4,6.11)
  slab(0xaaa493,30,L-.015,-28.92,3.02,4.6,2.37)
  for(let i=0;i<15;i++){
   let h=H-(H-L)*(i+1)/15,Z=-34.74+i*.36
   slab(mat(1,0xafa899),30,h,Z,2,3.15,.362)
   slab(0xe0dcd1,30,h+.004,Z+.157,2.02,.038,.049)
   if(i%3===0)for(let s of [-1,1])round(hand,30+.966*s,h+.498,Z,.037,1)
  }
  for(let s of [-1,1])for(let y of [.45,.97])rod(hand,[30+.966*s,H+y,-34.956],[30+.966*s,L+y,-29.642],.036)
  for(let y of [.12,.852,1.052])rod(hand,[16.93,H+y,-35],[28.95,H+y,-35],.034)
  for(let i=0;i<=10;i++)round(hand,16.93+i*1.202,H+.524,-35,.037,1.08)
  for(let j=0;j<20;j++){
   const x=17.23+j*.601,p=(s,y)=>[x+s,H+y,-35]
   for(let s of [-1,1])rod(hand,p(.116*s,.27),p(.116*s,.705),.017)
   for(let s of [-1,1])for(let k=0;k<6;k++){
    const turn=t=>p(.116*cos(t),.487+s*(.217+.116*sin(t)))
    rod(hand,turn(PI*k/6),turn(PI*(k+1)/6),.015,5)
   }
  }
  for(const u of [18.5,21.65,24.79])stoneTable(u,H,-36.83)
  for(const [u,v] of [[19.83,-40.14],[23.08,-40.14]])stoneTable(u,H,v)
  granite(0xe5e7df,22.09,L+.18,-32.83,4.12,1.87,1.11,.146,true)
  granite(0x877769,17.73,L+.35,-33.89,1.12,1.34,.88,-.3)
  for(let j=0;j<3;j++)beam(0xc29745,[19.274+j*.17,L+.46,-31.957],[19.66+j*.12,L+.94,-31.957],.04,.065)
  hedge([17.32,L,-34.55],[28.36,L,-34.55],.54,.65)
  hedge([28.38,L,-34.38],[28.38,L,-30.82],.441,.31)
  hedge([17.32,H,-43.08],[30.18,H,-43.08],.531,.51)
  slab(mat(14,0x807f75),23.75,H+1.8,-43.77,15,6,.633)
  // 台前木棉，花序集中于枝梢。
  group('10 守素亭 · 木棉')
  const bark=mat(10,0x655347),root=[17.7,L-.6,-30.4],fork=[17.18,L+5.34,-30.34]
  rod(bark,root,fork,.25,10)
  for(let j=0;j<11;j++){
   const u=cos(2.4*j),v=sin(2.4*j),K=[17+u*1.57,L+6.68+j*.32,-30.11+v*1.75]
   rod(bark,blend(root,fork,.67+j*.032),K,.101)
   for(let k=-1;k<=1;k++){
    const T=[K[0]+1.46*u+v*k,K[1]+.56+rnd(),K[2]+1.46*v-u*k]
    rod(bark,K,T,.041,6)
    for(let m=0;m<8;m++)ball(pick([0xcc392c,0xe45835,0xb7232c]),T[0]+rnd()-.5,T[1]+rnd()*.6-.18,T[2]+rnd()-.5,.111,.084,.113,6)
   }
  }
 }
 const Y=ref.areas.find(a=>a.id===12).ground+.18,stone=Y+.22
 function cave(){
  group('13 硕洞 · 榕根与题刻')
  // 悬石由侧壁夹持。背面留暗隙，洞口与碎石小径相接。
  granite(0x63594b,63.84,stone+1.34,-35.25,1.91,2.36,2.37,.24)
  granite(0x655c4c,69.51,stone+1.49,-35.76,1.82,2.54,2.42,-.19)
  granite(0x655845,66.12,stone+2.97,-37.35,2.5,2.46,1.82,-.22)
  granite(0x897662,66.56,stone+2.92,-35.11,3.22,1.712,2.48,.33,true)
  box(0x282722,66.34,stone+1.22,-36.04,3.59,2.44,.51)
  slab(0x312e28,66.48,stone+.046,-35.63,2.6,.15,2.28)
  granite(0x786353,63.99,stone+.39,-31.56,1.79,.854,1.15,.31,true)
  granite(0x605744,69.87,stone+.44,-34.45,.819,.73,1.49,.28)
  for(const x of [66.21,66.89]){
   box(0xc3ad90,x,stone+2.435,-33.199,.63,.826,.083)
   for(let k=0;k<9;k++)box(0x917c66,x,stone+2.72-.078*k,-33.149,.474-k%3*.036,.014,.014)
  }
  slab(mat(18,0x373329),66.48,stone+.047,-34.85,2.81,.16,3.35)
  for(let j=0;j<4;j++)slab(mat(1,0x98806a),66.52,stone+.06+j*.088,-32.84-j*.39,1.81,.37,.405)
  group('10 硕洞 · 榕树盘根')
  for(const side of [-1,1]){
   const bark=mat(10,0x635441),x=66.29+side*2.45
   for(let j=0;j<9;j++){
    let a=j*2.397,root=[x+side*(1.05+cos(a)*.65),stone,-35.7+sin(a)*1.87]
    let T=[x+.34*cos(a),stone+5.32,-37.22+.4*sin(a)]
    let prev=root
    for(let k=1;k<=9;k++){
     const p=blend(root,T,k/9)
     p[0]+=side*.63*sin(k*.36)+.14*sin(a+k*1.23)
     p[2]+=.78*sin(k*.31)
     rod(bark,prev,p,.058+.077*k/9,6);prev=p
    }
    const tip=[x+cos(a)*2.05,stone+7.28+j*.18,-37+sin(a)*2.08]
    rod(bark,prev,tip,.116)
    const start=blend(prev,tip,.735)
    rod(bark,start,[start[0],start[1]-1.72-rnd(),start[2]],.013,5)
   }
   for(let j=0;j<26;j++){
    const a=j*2.4
    ball(pick([0x465e31,0x697d38,0x395b2f]),x+side*1.1+cos(a)*.826,stone+.213,-35+sin(a)*1.91,.33,.32+rnd()*.4,.46,7)
   }
  }
  for(let i=0;i<184;i++){
   let x=61.56+20.36*rnd(),z=-26.13-rnd()*.23
   if(Math.abs(x-70.8)>1.45)ball(pick([0x73984e,0x738441,0x91a854]),x,stone+.019,z,.13,.054,.108,6)
  }
  hedge([61.46,stone,-46.23],[65.62,stone,-46.23],.48,.65)
  hedge([80.81,stone,-45.71],[81.38,stone,-40.97],.42,.71)
 }
 function volley(){
  group('07 双排球场 · 弹性面层与球网')
  const red=mat(19,0xaf4834),green=mat(19,0x277e58),paint=0xf6f4e7
  solid(red,extrusion(ref.areas.find(a=>a.id===12).outline),[0,Y-.04,0],1,.08,1)
  const x=73.5,y=Y+.036
  for(const z of [-14.18,-3.25]){
   slab(green,x,y,z,18.05,.033,9.06)
   const mark=(u,v,w,d)=>slab(paint,x+u,y+.012,z+v,w,.015,d)
   for(let dx of [-9,-3,0,3,9])mark(dx,0,.054,9.05)
   for(let s of [-1,1]){
    mark(0,s*4.5,18,.054)
    for(let dx of [-3,3])for(let k=0;k<2;k++)mark(dx,s*(4.74+.32*k),.055,.153)
    const v=z+s*4.987
    round(silver,x,y+1.282,v,.048,2.565)
    round(0x135069,x,y+.836,v,.104,1.67)
    round(0x213941,x,y+.036,v,.166,.072)
    for(let h of [.215,1.49,1.645])round(0x4093a2,x,y+h,v,.109,.033)
    for(let h of [1.47,2.43]){
     round(iron,x,y+h,v,.076,.093,8)
     rod(0x393f3e,[x,y+h,v],[x,y+h,z+4.51*s],.019,6)
    }
    for(let j=0;j<9;j++)round(j%2?0xc6332b:white,x,y+2.452+.097*j,z+4.5*s,.014,.098,6)
   }
   const cable=(v,h)=>[x,y+h-.052*(1-(v/4.53)**2),z+v]
   for(let j=0;j<=90;j++){
    let v=-4.5+j*.1
    beam(0x253e37,cable(v,1.46),cable(v,2.43),.012,.012)
   }
   for(let j=0;j<12;j++)for(let k=0;k<=10;k++){
    const v=-4.5+j*.75,h=1.46+.097*k
    beam(k===10||!k?white:0x253e37,cable(v,h),cable(v+.75,h),k===10||!k?.026:.013,k===10?.068:k?.012:.051)
   }
   for(const s of [-1,1])box(white,x,y+1.942,z+s*4.5,.058,1.028,.059)
  }
  // 石砌墙基向两边延伸，端部让出上山梯。
  group('14 排球场 · 校训坡')
  const bank=mat(14,0x807c6b)
  slab(bank,86.86,46.872,-24.06,2.31,8.68,3.16)
  for(let j=0;j<=6;j++)round(hand,85.79,47.375,-25.51+j*.484,.028,1)
  for(let j=0;j<3;j++)rod(hand,[85.78,47.24+j*.31,-25.53],[85.78,47.24+j*.31,-22.59],.026)
  slab(bank,90.57,41.184,4.64,2.72,4.1,5.28)
  slab(bank,92.54,43.44,4.405,1.32,6.76,4.806)
  slab(0x668646,90.57,41.215,4.64,2.65,.051,5.19)
  slab(0x637c3f,92.54,43.47,4.405,1.295,.056,4.72)
  hedge([89.51,41.22,2.31],[89.51,41.22,6.91],.398,.516)
  hedge([92.02,43.47,2.32],[92.02,43.47,6.44],.387,.46)
  for(let k=0;k<5;k++){
   const z=2.54+k*.864
   granite(0x928775,90.73,41.354,z,.684,.637+rnd()*.62,.53,.276)
  }
  for(const [h,z,Z,x] of [[4.14,-19.51,1.53,88.91],[5.26,-19.52,2.01,89.64],[7.84,-19.5,2.01,92.71]]){
   slab(bank,x,Y+h,(z+Z)/2,.69,h+.55,Z-z)
   slab(0xb8b19c,x,Y+h+.04,(z+Z)/2,.79,.15,Z-z+.11)
  }
  for(const z of [-19.2,-3.04]){
   for(let j=0;j<2;j++)round(hand,86.47,Y+2.63,z+.26*j,.041,5.24)
   beam(iron,[86.46,Y+5.21,z-.41],[86.46,Y+5.21,z+.72],.063,.081)
   for(let s of [-1,1]){
    box(iron,86.44,Y+5.28,z+.13+s*.38,.254,.284,.453)
    box(mat(16,0xf1e9d1),86.298,Y+5.28,z+.13+s*.38,.052,.224,.394)
   }
  }
  group('10 排球场 · 三层绿篱')
  for(const [u,h] of [[88.63,3.56],[89.26,5.073],[92.12,7.952]])hedge([u,Y+h,-19.44],[u,Y+h,1.78],.296,.23)
  for(let j=0;j<130;j++){
   const z=-19.27+20.87*rnd(),h=.45+1.37*rnd()
   ball(mat(5,pick([0x516e35,0x597b3d,0x354c26])),88.49,Y+3.65-h/2,z,.099,h*.51,.046+rnd()*.124,6)
  }
 }
 function backHill(){
  const base=building('dorm-a').ground-.03,mid=base-3.4,low=mid-4.08
  const {block:B}=frame(170.57,61.4,.1013)
  group('15 后山 · 宿舍庭院和山径')
  // A 栋弧廊下围墙的通风孔、门和两扇门柱。
  for(let j=0;j<24;j++){
   const u=j*.75-8.625,v=12.18-.0149*u*u,theta=atan2(-.0298*u,1)
   if(Math.abs(u)<1.45)continue
   B(mat(14,0x796e5f),u,base+.434,v,.787,.874,.344,theta)
   B(0xa0998a,u,base+1.044,v,.785,.36,.306,theta)
   B(0x989480,u,base+1.43,v,.233,.466,.284,theta)
   B(0x716756,u,base+1.699,v,.794,.137,.468,theta)
   B(0x483e37,u,base+1.761,v,.791,.033,.48,theta)
  }
  for(const s of [-1,1]){
   B(mat(14,0xa99e8c),s*1.46,base+1,12.13,.346,2,.406)
   B(0xb9ac9a,s*1.46,base+2.05,12.13,.502,.116,.548)
   for(let k=0;k<12;k++)B(0x537776,s*(.056+k*.114),base+.913,12.122,.042,1.81,.04)
   for(const h of [.094,.94,1.76])B(0x608687,s*.675,base+h,12.124,1.365,.08,.076)
  }
  B(0x66918a,0,base+2,12.085,3.05,.083,1.14)
  for(let j=0;j<4;j++)B(0x527473,0,base+.163+j*.41,12.156,2.7,.046,.055)
  for(const [u,v] of [[154.16,86.09],[177.43,85.82]])stoneTable(u,low,v)
  gazebo(172,mid,78.15,false)
  for(let k=0;k<10;k++){
   const z=82.28+.52*k
   if(k%2)continue
   for(let j=0;j<37;j++)slab(mat(11,pick([0xad6556,0xb77861,0xb4624e])),150+j,low+.009,z,.986,.026,.496)
  }
  slab(paving,168.68,mid+.016,78.462,17.34,.06,6.848)
  for(const [x,z,h,w,d] of [[161.04,79.81,mid,1.44,.934],[166.32,80.71,mid,2.7,.97],[181.88,80.21,low+.2,3.61,1.15],[186.66,79.85,low+.19,1.31,.86]]){
   granite(0x847a6d,x,h+.48*d,z,w,1.68*d,d,-.24)
   granite(0x676251,x-.557*w,h+.23,z+.74*d,.71*w,.74*d,.63*d,.26)
  }
  for(let j=0;j<17;j++){
   const u=150.85+j*1.51,z=74.131
   if(u>162&&u<179)continue
   slab(mat(1,0x918778),u,base+.019,z,1.489,.05,1.481)
  }
  for(const [x,z] of [[155.2,85.45],[169.46,85.61],[182.15,85.65]]){
   round(0x83735e,x,low+.049,z,.858,.093,10)
   round(0x627638,x,low+.099,z,.721,.034,10)
  }
  group('10 后山 · 绿化带')
  hedge([160.48,low+.03,82.46],[176.92,low+.03,82.46],.353,.262)
  hedge([161.41,mid+.04,81.21],[168.79,mid+.04,81.21],.354,.232)
  hedge([177.56,low+.3,81.62],[186.35,low+.3,81.62],.514,.436)
  hedge([160.36,mid-.37,82.15],[176.77,mid-.37,82.15],.36,.22)
  for(let j=0;j<126;j++)ball(mat(5,pick([0x425f2d,0x697c32,0x55733b])),160.56+16.34*rnd(),mid-.31,82.24,.177,.57*rnd()+.169,.165,6)
 }
 function square(){
  group('16 七一广场 · 铺石与花池')
  const Q=ref.areas.find(a=>a.id===3).ground+.02
  // 广场外围深灰车道，石坪用错色的花岗岩和嵌边分隔。
  slab(mat(7,0x525552),120,Q+.013,-37.92,38.04,.14,19.86)
  slab(mat(7,0x535754),132,Q+.011,-25.21,39.2,.22,6.6)
  slab(mat(7,0x545756),144,Q+.006,-33.04,10.11,2.86,16.46)
  slab(mat(1,0x847f73),120,Q+.052,-38.49,33.88,.124,13.08)
  slab(mat(17,0xc6c5b9),120,Q+.093,-38.49,33.43,.057,12.61)
  for(let j=0;j<5;j++)slab(0xa49e92,106.88+j*6.56,Q+.1,-38.49,.058,.022,12.64)
  for(let s of [-1,1]){
   slab(0x8e9086,120,Q+.102,-38.49+5.94*s,33.36,.026,.063)
   for(const x of [105.7,134.43]){
    const z=-38.43+6.84*s
    slab(mat(1,0xb3ad9d),x,Q+.261,z,5.37,.227,1.33)
    slab(0x668142,x,Q+.285,z,5.17,.073,1.112)
    hedge([x-2.17,Q+.29,z],[x+2.17,Q+.29,z],.464,.272)
    for(let j=0;j<28;j++)ball(pick([0xd05960,0xe09777,0xf1cac0]),x-2.16+rnd()*4.38,Q+.651+rnd()*.101,z+rnd()*.69-.35,.091,.079,.108,6)
   }
  }
  // 依全景将展板放在宿舍前路两端，正中让出通往钢楼梯的通道。
  for(const [X,Z,len] of [[140.21,-31.68,3.25],[140.21,-39.72,3.31]]){
   slab(mat(14,0x8a8270),X,Q+.392,Z,.82,.422,len+.57)
   for(let s of [-1,1])round(charcoal,X,Q+1.01,Z+len*s/2,.062,1.96)
   box(0xede8da,X,Q+1.33,Z,.125,1.13,len)
   box(0x963928,X,Q+1.784,Z,.14,.258,len+.04)
   box(0xa6743b,X,Q+1.969,Z,.495,.126,len+.345)
   for(let j=0;j<4;j++){
    box(pick([0xb66049,0x548f98,0x8d9f76]),X-.071,Q+1.382,Z+(j-1.5)*.741,.036,.413,.633)
    for(let k=0;k<3;k++)box(0x88918d,X-.071,Q+.927+.069*k,Z+(j-1.5)*.741,.036,.019,.603)
   }
  }
  for(const [x,z] of [[112,-27.61],[139.16,-25.5],[145.58,-22.08],[107,-46.18]]){
   round(mat(1,0xada897),x,Q+.16,z,1.065,.352,12)
   round(0x6e8840,x,Q+.369,z,.914,.083,12)
   for(let j=0;j<14;j++)ball(0x59783a,x+.754*cos(j*.45),Q+.483,z+.754*sin(j*.45),.246,.211,.219)
  }
  const {block:B,at}=frame(129.48,-14.74,-atan2(2.9,13.76))
  for(const s of [-1,1]){
   for(let j=0;j<13;j++){
    const u=s*(6.75+j*.465)
    for(const v of [4.99,7.53]){
     const y=49.62-(v-4.5)*1/3.6
     const p=at(u,y-.02,.008*u*u-v)
     ball(pick([0x587638,0x6e913f,0x628437]),...p,.31,.147,.241,6)
    }
   }
   for(let k=0;k<2;k++)B(0x7b4331,s*(2.65+.89*k),50.064,-.793,.489,.85,.583)
  }
 }
 function grounds(){
  backHill()
  square()
  volley()
  cave()
  pavilion()
 }
 return {aFloor,cFloor,grounds}
}
// 与全校树冠共用实例，避免给每棵树单独复制高精度树叶。
export function hillTrees(veg){
 veg.push(
  [23.55,43.79,-42.39,10.3,4.11],[18.19,43.79,-42.03,8.55,3.52],[30.21,43.78,-42.11,10.86,4.72],
  [16.91,41.45,-34.56,7.18,2.31],[33.74,40,-36.47,10.14,2.49],
  [63.93,39.08,-37.21,10.68,5.04],[68.57,39.03,-37.17,11.07,4.76],[81.42,39.08,-33.28,9.72,4.78],[61.09,39.09,-29.77,8.52,3.22],
  [89.57,43.04,-19.47,7.37,3.04],[94.14,46.74,-6.21,8.66,3.81],[92.87,46.86,1.28,9.32,3.5],
  [95.56,46.88,-13.21,7.15,2.97],[90.78,41.06,6.04,11.57,4.32],
  [112,48.85,-27.61,7.87,3.1],[139.16,48.74,-25.5,8.83,3.28],[145.58,48.83,-22.08,9.23,3.78],[107,48.88,-46.18,7.92,3.06],
  [152.95,59.55,47.84,7.32,2.68],[167.58,59.55,47.3,6.12,2.05],[170.36,59.55,47.67,6.96,2.19],
  [155.2,52.05,85.45,6.49,2.06],[169.46,52.05,85.61,6.27,2.48],[182.15,52.05,85.65,6.82,2.32],
  [161.34,56.15,80.03,7.65,2.92],[166.76,56.16,80.93,6.89,2.29],[182.64,52.16,80.48,9.78,4.16],
  [188.42,59.14,46.32,10.21,3.86],[190.14,58.93,35.23,13.36,4.37],[189.16,59.13,27.09,11.42,4.53],
  [143.54,47.28,-44.36,9.15,3.65],[148.92,47.29,-45.37,8.68,3.9],[157,46.29,-41.91,7.81,3.49],
  [190.36,58.17,59.11,11.1,3.64],[191.45,58.19,67.19,12.4,4.07],[190.83,57.7,73.51,9.21,3.64],
  [164.07,57.24,19.01,10.72,3.33],[171.36,57.24,18.36,10.16,3.54],[183,58.33,18.72,10.15,3.88],
  [85.06,46.69,-25.74,7.36,3.01],[97.21,44.47,4.56,9.84,3.63]
 )
}
