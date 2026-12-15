// 720Yun 6_食堂、1_高三楼。大路入口和楼梯以一食堂斜立面为局部坐标基线。
const {PI,atan2,ceil,cos,sin,hypot,min,max}=Math
const yard=36.93,threshold=yard+1.02
const notes='四层，两个入口均朝向食堂间大路，下行梯井位于两门之间。'
export function dining(ctx){
  const {ref,group,block,box,poly,cyl,rail,rock,hedge,ball,pick,rng,quad,beam,veg,mat,wall,metal,glass,tile,stone,paving,grass,dark,jade}=ctx
  const first=ref.buildings.find(b=>b.id==='canteen1')
  first.notes=notes
  ref.buildings.find(b=>b.id==='canteen2').ground=threshold
  group('25 仲和堂后巷 · 大石阶')
  const high=43.96,mid=yard,low=yard
  const tread=mat(18,0xa39687),coping=mat(1,0xd5cab8)
  // 朝 +Z 下行，栏杆分段跟随踏面和休息坪。
  function steps(x,w,z,top,bottom,n,run,flights,rest,edges){
   const dh=(top-bottom)/(flights*n)
   for(let j=0;j<flights;j++){
    let h=top-j*n*dh
    for(let k=0;k<n;k++){
     const y=h-(k+1)*dh,v=z+k*run
     block(wall,x,y-.101,v+run/2,w,9,run+.002)
     block(mat(18,pick([0xb7a994,0xb1a490,0xc2b39f,0xa99e90])),x,y,v+run/2,w,.14,run+.002)
     block(coping,x,y+.004,v+run-.031,w,.054,.063)
     for(let s of [-1,1])block(gray,x+s*w*.466,y+.041,v+run/2,.166,.31,run+.002)
     for(let i=1;i<4;i++)box(gray,x+w*(i/4-.5)+(k%2?.27:0),y+.002,v+.5*run,.012,.007,run-.07)
    }
    const end=z+run*n,H=h-n*dh
    for(const s of edges){
     const X=x+s*w*.467
     rail([X,h,z],[X,H,end])
     if(j<flights-1)rail([X,H,end],[X,H,end+rest])
    }
    z=end
    if(j<flights-1){
     block(tread,x,H,z+rest/2,w,8.85,rest+.002)
     z+=rest
    }
   }
   return z
  }
  const gray=0x817666
  // 主阶与礼堂之间为底层通道，沿山墙向第一食堂延伸。
  block(paving,84.65,35.988,88.62,25.33,6.07,7.15)
  block(paving,70.73,35.975,89.15,7.45,5,5.91)
  const alley=(x,z)=>[x,35.986+.95*(z-89)/26,z]
  quad(paving,alley(93.47,89),alley(93.47,115),alley(97.36,115),alley(97.36,89))
  for(let j=0;j<26;j++)block(wall,95.41,alley(95.41,89+j)[1]-.027,89.5+j,3.89,6.1,1.004)
  for(let j=0;j<5;j++)rock(83.1+1.75*j,36.27,86.33,1,.95+.43*rng(),.78)
  hedge([74,36.04,86.31],[92.47,36.04,86.31],.65,.88)
  veg.push([78,35.86,86.29,7.85,3.26],[90.32,35.88,86.28,9.31,3.58])
  // 平台在地图等高线之间补齐，入口由同一层铺地衔接两处梯脚。
  block(paving,47.98,35.974,101.38,9.12,6.09,28.64)
  block(paving,58.51,35.967,89.37,15.94,6.16,5.7)
  block(paving,61.23,35.977,114.98,18.75,6,3.86)
  rail([43.46,35.97,97.5],[43.46,35.97,113.45])
  hedge([43.83,36,98.12],[43.83,36,112.86],.31,.51,true)
  // 上口与高三楼平台平齐，左手是后巷，右手石墙在梯脚转角。
  block(paving,99.68,44,87.84,4.75,9.1,5.34)
  rail([97.37,44,85.23],[97.37,44,90.5])
  rail([97.37,44,85.23],[101.96,44,85.23])
  const end=steps(99.68,4.73,90.5,44,low,14,.403,3,1.525,[-1])
  block(tread,99.64,low,(end+113.6)/2,4.88,6,113.6-end+.02)
  block(paving,104.31,high,100.3,4.65,9.5,18.45)
  block(paving,119.41,high,107.51,30.61,8.75,4.03)
  // 楼脚种植槽与栏杆
  for(const [a,b] of [[90.52,95.34],[95.34,105.61],[105.61,109.43]]){
   rail([102.22,high+.17,a],[102.22,high+.17,b])
   block(stone,102.64,high+.22,(a+b)/2,1.16,.34,b-a)
   hedge([102.72,high+.19,a],[102.72,high+.19,b],.45,.54,b<96)
  }
  veg.push([103.32,43.68,96.7,6.13,1.92],[103.47,43.62,104.34,6.7,2.05])
  function stoneWall(a,b,top,base){
   const [x,z]=a,[X,Z]=b,L=hypot(X-x,Z-z),A=atan2(Z-z,X-x)
   const at=(u,y)=>[x+u*cos(A),y,z+u*sin(A)]
   const n=ceil(L/1.02)
   for(let j=0;j<ceil((top-base)/.408);j++)for(let k=0;k<n+j%2;k++){
    const u=max(0,k-.5*(j%2)),v=min(n,k+1-.5*(j%2))
    box(mat(18,pick([0x887b68,0x7e7768,0x999184,0x8d816e,0x9c907d])),...at((u+v)*L/(2*n),top-.32-j*.408),L*(v-u)/n-.018,.395,.18+rng()*.045,A)
   }
   box(tread,...at(L/2,top-.081),L+.131,.162,.32,A)
  }
  stoneWall([102.06,90.69],[102.06,109.49],high,low-.3)
  stoneWall([97.29,85.25],[97.29,90.49],44,35.68)
  group('26 第二食堂 · 转角石台与侧梯')
  const deck=[[102.04,109.45],[117.16,109.45],[117.16,116.47],[114.73,118.65],[106.97,118.65],[102.04,112.91]]
  poly(wall,deck,high-.11,9.3)
  poly(mat(15,0x6b6658),deck,high,.123)
  for(let i=0;i<deck.length;i++){
   const a=deck[i],b=deck[(i+1)%deck.length]
   stoneWall(a,b,high+.114,i?mid-.38:high-.3)
   rail([a[0],high+.12,a[1]],[b[0],high+.12,b[1]])
  }
  for(const [x,z] of [[106.2,112],[114.7,115.33]]){
   block(0x918a7b,x,44.19,z,1.22,.29,1.03)
   block(stone,x,44.27,z,1.35,.137,1.15)
  }
  for(let x of [105.51,113.91])beam(gray,[x,44.014,109.58],[x,44.014,118.5],.054,.046)
  for(let j=0;j<4;j++)beam(0x749c90,[102.04,40.86,111.09+j*.77],[100.88,40.43,111.09+j*.77],.8,.11)
  for(const z of [110.8,113.59])beam(metal,[102.06,39.82,z],[100.91,40.39,z],.056)
  const bottom=steps(118.57,2.81,109.49,high,mid,14,.265,3,1.03,[-1,1])
  block(tread,118.57,mid+.014,bottom+.37,2.82,4,.76)
  // 廊下的蓝绿色雨篷和白色钢肋。
  for(let j=0;j<12;j++){
   const p=(u,v)=>[115.46+u*5.02,threshold+3.078+sin(v*PI/12)*.365,129.52+v*.205]
   quad(mat(4,0x73969d),p(0,j),p(0,j+1),p(1,j+1),p(1,j),true)
   for(let i=0;i<=5;i++)beam(metal,p(i/5,j),p(i/5,j+1),.042,.054)
  }
  // 食堂弧廊入口前的两段踏面和窄花槽
  for(let j=0;j<6;j++){
   const x=111.2+j*.38,h=mid+.17*(j+1)
   block(coping,x,h,126.65,.381,3,6.0)
   for(const z of [123.94,127.25]){
    block(gray,x,h+.19,z,.381,.38,.35)
    block(grass,x,h+.24,z,.38,.13,.31)
    ball(jade,x,h+.32,z,.196,.22,.21,8)
   }
  }
  for(const z of [126.99,127.51])rail([111.03,mid,z],[113.29,threshold,z],.89,2)
  block(paving,118.2,threshold,126.62,9.85,6,6.54)
  block(wall,115.54,threshold-.42,131.1,.68,6,3.8)
  // 高处红砖庭院和树池紧贴第二食堂弧廊。
  block(wall,127.04,high-.12,113.19,14.15,8.83,7.45)
  block(mat(11,0xae715a),127.04,high,113.19,14.15,.123,7.45)
  for(let i=0;i<38;i++)box(0x88523c,127.04,high+.002,109.57+i*.195,14.12,.007,.012)
  for(const [x,z] of [[123.32,113.7],[130.56,113.58]]){
   block(stone,x,44.21,z,2.76,.27,2.48)
   block(grass,x,44.224,z,2.5,.113,2.26)
   veg.push([x,43.81,z,8.15,3.36])
  }
  for(const [a,b] of [[[120.04,109.54],[120.04,116.84]],[[120.04,116.84],[134.02,116.84]],[[134.02,116.84],[134.02,109.54]]]){
   stoneWall(a,b,high+.08,mid-.31)
   rail([a[0],high+.08,a[1]],[b[0],high+.08,b[1]])
  }
  group('29 双食堂前坪 · 临路双门与下行梯')
  // 高三楼长阶、礼堂后巷、二食堂梯脚三面共坪。高层树池在石墙内，低坪仅留一棵树。
  const concrete=mat(17,0xaaa399)
  block(concrete,98.92,yard,119.12,24.35,8,11.49)
  block(concrete,125.31,yard-.011,120.06,28.48,9,21.19)
  block(concrete,96.1,yard-.009,124.92,7.52,8,4.83)
  const side=(x,z)=>[x,36.455+.475*(x-82)/4.8,z]
  quad(concrete,side(82,113.39),side(82,122.16),side(86.8,122.16),side(86.8,113.39))
  block(wall,84.4,36.439,117.8,4.81,6,8.82)
  for(const z of [113.39,122.16])quad(wall,side(82,z),side(86.8,z),[86.8,35,z],[82,35,z],true)
  const tx=105.08,tz=120.52
  cyl(stone,tx,yard+.025,tz,.81,.08,32)
  cyl(0x766754,tx,yard+.071,tz,.69,.019,32)
  veg.push([tx,yard-.16,tz,7.7,2.53])
  for(const [x,z] of [[92.96,115.82],[94.11,116.28],[93.06,116.93],[107.1,122.8],[109.82,128.28]]){
   cyl(dark,x,yard+.021,z,.254,.036,24)
   cyl(0x68655f,x,yard+.042,z,.206,.012,24)
   for(let j=-1;j<=1;j++)box(0x4a4845,x,yard+.05,z+j*.085,.29,.013,.017)
  }
  // 一食堂从朝礼堂的一端起算，u 顺临路长边，v 垂直建筑向外。路面在梯井处断开。
  const [[X,Z],[x,z]]=first.outline.slice(2,4)
  const a=atan2(Z-z,X-x),dx=cos(a),dz=sin(a)
  const at=(u,v,h=0)=>[x+dx*u+dz*v,yard+h,z+dz*u-dx*v]
  const B=(c,u,v,h,w,d,H)=>box(c,...at(u,v,h),w,H,d,a)
  const pad=(l,r,b,t,h)=>B(concrete,(l+r)/2,(b+t)/2,h-3.51,r-l,t-b,7.02)
  pad(0,9.45,0,9.8,.01)
  pad(9.45,14.65,0,.3,.01)
  pad(9.45,14.65,3.55,9.8,.01)
  pad(14.65,18,0,9.8,.01)
  const run=u=>min(0,(18-u)*.89/31)
  const road=(u,v)=>at(u,v,run(u)+.01)
  quad(concrete,road(18,0),road(49,0),road(49,9.8),road(18,9.8))
  for(const v of [0,9.8])quad(wall,road(18,v),road(49,v),at(49,v,-7),at(18,v,-7),true)
  quad(wall,road(49,0),road(49,9.8),at(49,9.8,-7),at(49,0,-7),true)
  for(let i=0;i<12;i++){
   const u=2.13+i*3.82
   if(u>9.3&&u<14.7)continue
   beam(0x847e78,road(u,.2),road(u,8.9),.018,.012)
  }
  // 井口在两门之间，靠墙侧下行，外侧折返。保留外侧公告栏和扶手。
  const half=1.84,n=11,ds=3.73/n
  for(let i=0;i<n;i++){
   const u=14.65-ds*(i+.5),v=10.92+ds*(i+.5)
   for(const [U,V,h] of [[u,1.08,-half*(i+1)/n],[v,2.73,-half*(1+min(i+1,8)/n)]]){
    B(stone,U,V,h-2,ds+.001,1.56,4)
    B(coping,U,V,h-.014,ds*.71,1.55,.044)
   }
  }
  pad(9.45,10.92,.3,3.55,-half)
  B(wall,14.61,2.76,-1.48,.14,1.63,4.82)
  B(wall,12.76,1.918,-2.61,3.8,.105,3.16)
  for(let j=0;j<=11;j++)B(wall,14.62-.33*j,1.918,-1.19-j*.079,.333,.109,4.01-j*.154)
  for(const [start,end] of [[[9.45,.3],[9.45,3.51]],[[9.45,3.51],[14.65,3.51]],[[14.65,3.51],[14.65,1.95]]]){
   const [u,v]=start,[U,V]=end
   B(tile,(u+U)/2,(v+V)/2,.45,Math.abs(U-u)+.12,Math.abs(V-v)+.12,.91)
   beam(metal,at(u,v,.94),at(U,V,.94),.105,.08)
  }
  beam(metal,at(14.65,.37,.91),at(10.92,.37,.91-half),.054,.054)
  beam(metal,at(14.65,1.91,.97),at(10.92,1.91,.97-half),.06,.06)
  for(const u of [10.71,12.05,13.39]){
   B(metal,u,3.65,.85,1.28,.104,1.64)
   B(tile,u,3.716,.86,1.185,.033,1.53)
   B(0x4589a7,u,3.743,1.46,1.11,.024,.23)
   for(let i=0;i<6;i++)B(i===2?0xcf8538:0x749297,u,3.747,1.16-.14*i,.89,.028,.054)
  }
  // 靠礼堂一端橱窗，向街一面有两扇入口和连通的白色挑檐。
  for(const u of [1.31,5.56])B(0x704934,u,.69,1.15,.19,.4,2.29)
  B(0x825034,3.435,.69,2.31,4.64,.58,.136)
  B(0x95714f,3.435,.69,1.43,4.23,.21,1.58)
  for(let i=0;i<5;i++){
   const u=1.83+i*.79
   B(0xe0dabe,u,.811,1.43,.74,.044,1.34)
   B(0x4390a1,u,.842,1.98,.726,.035,.18)
   for(let k=0;k<6;k++)B(0x8c9180,u,.849,1.76-k*.147,.58,.033,.052)
  }
  group('canteen1/0')
  const F=(c,u,v,h,w,d,H)=>{
   const [xi,,zi]=at(u,v)
   box(c,xi-first.x,h,zi-first.z,w,H,d,a)
  }
  for(const u of [7.4,16.5]){
   F(tile,u,-1.56,3.61,2.53,3.32,.8)
   F(dark,u,-3.14,1.61,2.48,.15,3.22)
   F(0x989286,u,-1.57,-.023,2.52,3.23,.121)
   F(glass,u,-.013,2.919,2.45,.13,.55)
   F(metal,u,.079,2.62,2.51,.089,.078)
   for(const s of [-1,1]){
    F(tile,u+1.34*s,.11,1.65,.216,.31,3.29)
    F(metal,u+1.17*s,-.61,1.32,.091,1.21,2.59)
    F(glass,u+1.11*s,-.61,1.52,.05,1.095,1.82)
   }
   F(0x648ea2,u+1.56,.078,1.98,.228,.061,.74)
  }
  for(let i=0;i<7;i++)F(stone,7.4,-.29-i*.363,.079*(i+1),2.31,.367,.158*(i+1))
  F(tile,11.91,.657,3.31,13.26,1.676,.214)
  F(stone,11.91,1.502,3.234,13.32,.086,.084)
  for(const u of [2.95,11.95,20.73,24.45,28.17,31.89,35.61,39.33,43.05]){
   F(glass,u,.068,1.98,2.65,.144,1.998)
   F(tile,u,.146,.92,2.93,.23,.136)
   F(tile,u,.151,2.42,2.69,.075,.078)
   for(const d of [-1.31,-.44,.44,1.31])F(tile,u+d,.148,1.98,.064,.074,2.052)
  }
  F(tile,23.38,.35,3.15,8.65,1.04,.185)
}

export function diningPage(source){
 function replace(a,b){
  if(!source.includes(a))throw Error('食堂模板缺少 '+a)
  source=source.replace(a,b)
 }
 function slice(a,b,insert=''){
  const i=source.indexOf(a),j=source.indexOf(b,i+a.length)
  if(i<0||j<i)throw Error('食堂模板变动 '+a+' '+b)
  source=source.slice(0,i)+insert+source.slice(j)
 }
 replace('四层，入口朝仲和堂，楼间距按全景估算。',notes)
 replace('"style":"dining","ground":39.64','"style":"dining","ground":'+threshold)
 replace('[109,38.62,127,.18]','[108.4,36.94,125.42,.28]')
 slice('route(3,[69,115,35.98]','route(3,[51,115,35.98]',`route(3,[69,115,35.98],[82,115,36.455],[86.8,115,36.93],[95,115,36.93]);
      // 降阶和大路均由 Sculta 铺地，楼间通道仅在山侧接回原坡道。
      `)
 slice('// 第一食堂门前浅弧形踏步',"addBatch('roads',edging",`box(masonry,115.54,floor-1.03,131.1,.68,2.05,3.8);
        `)
 slice('box(steps,121,lower-5,114',"addBatch('roads',masonry")
 replace('if(x>=99&&x<=140&&z>105&&z<138)',`if(x>79&&x<143&&z>103&&z<157)height=Math.min(height,35.07);
        if(x>94&&x<116&&z>116&&z<143)height=Math.min(height,32.16);
        if(x>=99&&x<=140&&z>105&&z<138)`)
 replace("else if(b.id==='canteen2')foundations.push(prism(outline,ground-4,3.99,true));",
    "else if(['canteen1','canteen2'].includes(b.id))foundations.push(prism(outline,ground-9,8.994,true));")
 replace('const canPlant = (x, z) =>','const canPlant = (x, z) => !(x>81&&x<142&&z>111&&z<146) &&')
 return source
}
