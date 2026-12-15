import {dining,diningPage} from './dining.mjs'
import {lookout,lookoutPage} from './lookout.mjs'
import {media,mediaPage} from './media.mjs'
import {readFileSync} from 'node:fs'
import {posix} from 'node:path'

// 从入口沿静态依赖收集 Three.js r180。data: 模块没有相对路径基址，改用导入映射。
function offlineImports(source){
 const root=new URL('../',import.meta.resolve('three'))
 const imports={}
 const name=path=>path==='build/three.module.js'?'three':path.replace(/^examples\/jsm\//,'three/addons/')
 function pack(path){
  const key=name(path)
  if(key in imports)return key
  imports[key]=''
  const text=readFileSync(new URL(path,root),'utf8').replace(/\bfrom\s+(['"])(\.\.?\/[^'"]+\.js)\1/g,
   (_,q,dep)=>'from '+q+pack(posix.join(posix.dirname(path),dep))+q)
  imports[key]='data:text/javascript;base64,'+Buffer.from(text).toString('base64')
  return key
 }
 pack('build/three.module.js')
 for(const [,path] of source.matchAll(/import\('three\/addons\/([^']+)'\)/g))pack('examples/jsm/'+path)
 const license=readFileSync(new URL('LICENSE',root),'utf8')
 return '<!-- '+license+' -->\n<script type="importmap">'+JSON.stringify({imports})+'</script>'
}
// node jinshan.mjs --photos   金中/ 2026-12 新参考。图像用于判断形制，沿用沙盘米制坐标。
// 场地用世界坐标，楼层用各自局部坐标。网页版恢复楼层位置，GLB 阅读器直接使用节点变换。
const {PI,sin,cos,hypot,atan2,sqrt,abs,floor,ceil,min,max}=Math, tau=2*PI
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function terrainY({grid,minX,maxZ,step},x,z){
 const u=(x-minX)/step,v=(maxZ-z)/step,i=floor(u),j=floor(v)
 const row=k=>grid[k][i]+(grid[k][i+1]-grid[k][i])*(u-i)
 return row(j)+(row(j+1)-row(j))*(v-j)
}
// 校长楼是九三楼的别称。原轮廓及其在山上的位置保持不变。
export function alignCampus(ref){
 const b=ref.buildings.find(b=>b.id==='sept3')
 Object.assign(b,{aliases:['校长楼'],floors:2,floorHeight:3.74,style:'stone',use:'九三楼（校长楼）',
  notes:'位置沿用原九三楼。双层外廊、深色木栏和灰瓦顶根据实拍复原。'})
}
export function positionFloors(scene,ref){
 const nodes=new Map(scene.nodes.map(n=>[n.name,n]))
 for(const b of ref.buildings){
  let y=b.ground??terrainY(ref.terrain,b.x,b.z)
  for(let i=0;i<b.floors;i++){
   nodes.get(b.id+'/'+i).translation=[b.x,y,b.z]
   y+=Array.isArray(b.floorHeight)?b.floorHeight[i]:b.floorHeight
  }
 }
 scene.materials[4].pbrMetallicRoughness.roughnessFactor=.42
}
import {characters} from './media.mjs'
export function fieldwork({ref,sc,pts,solid,mat,box,slab,beam,rod,ring,cyl,ball,quad,poly,sign,veg,palms,roadY,roadZ,group}){
 const stone=mat(1,0xc4b8a6),tile=mat(2,0xefece5),wall=mat(14,0x978c7a),paving=mat(17,0xb7aea0)
 const metal=mat(4,0x8594a0),dark=mat(4,0x38454c),glass=mat(13,0x2d424b),lit=mat(16,0xffedba)
 const grass=mat(5,0x779349),jade=mat(5,0x4a7137),red=0xa12f2a
 let seed=30129
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=arr=>arr[floor(rng()*arr.length)]
 const block=(c,x,y,z,w,h,d,a)=>slab(c,x,z,w,d,y,h,a)
 function rail(a,b,h=1.06,n=3){
  const count=ceil(hypot(...a.map((v,i)=>v-b[i]))/1.65)
  for(let i=0;i<=count;i++){
   const [x,y,z]=mix(a,b,i/count)
   cyl(metal,x,y+h*.48,z,.038,h*1.08,8)
   cyl(dark,x,y+.038,z,.078,.084,8)
  }
  for(let j=1;j<=n;j++)rod(metal,[a[0],a[1]+h*j/n,a[2]],[b[0],b[1]+h*j/n,b[2]],j===n?.044:.023,8)
 }
 function glow(x,y,z,solo=false){
  const H=solo?2.28:3.52
  cyl(dark,x,y+.13,z,.16,.26,10)
  cyl(metal,x,y+H*.5,z,.068,H,10)
  for(let i=0;i<(solo?1:5);i++){
   let a=i*PI/2,X=x+(i?.438*cos(a):0),Z=z+(i?.438*sin(a):0),h=y+H-(i?.47:0)
   if(i)rod(dark,[x,h-.22,z],[X,h-.033,Z],.042)
   cyl(dark,X,h,Z,.13,.092,10)
   ball(lit,X,h+.211,Z,.217,.222,.217,12)
  }
 }
 function hedge(a,b,r=.39,h=.38,flowers=false){
  const count=ceil(hypot(...a.map((v,i)=>v-b[i]))/(r*.94))
  for(let i=0;i<count;i++){
   let [x,y,z]=mix(a,b,(i+.5)/count)
   ball(mat(5,pick([0x3b6633,0x608436,0x4d7635,0x749344])),x,y+h*.48,z,r,h*(.66+.18*rng()),r,7)
   if(flowers)for(let k=0;k<3;k++)ball(mat(5,pick([0xc8336e,0xe75588,0x952051])),x+r*(rng()-.5),y+h*(.92+.34*rng()),z+r*(rng()-.5),.108,.089,.107,6)
  }
 }
 function rock(x,y,z,r,h,d,c=0x918272){
  const g=sc('sphere(1,segs=10)'),p=Float32Array.from(g.p)
  for(let k=0;k<p.length;k+=3){
   const [a,b,e]=p.subarray(k,k+3),f=.98+.115*sin(4*a-2*b+e)*cos(6*e+2*b+x)
   p[k]=(a-.13*b)*f;p[k+1]=min(.83,b*f);p[k+2]=e*f
  }
  solid(mat(18,c),{...g,p},[x,y,z],r,h,d)
 }
 // 观海平台下体艺馆.png、体艺馆.jpg。连续窗带在四层水平挑檐后退，顶面双向起拱。
 function gym(){
  group('gym/0')
  const b=ref.buildings.find(b=>b.id==='gym'),r=b.w/2,d=b.d/2,n=96
  cyl(0xced0cc,0,4.3,0,r-.69,8.6,n,d-.69)
  for(const [y,h] of [[2.88,2.19],[7.36,2.82]])cyl(glass,0,y,0,r-.28,h,n,d-.28)
  for(let i=0;i<n;i++){
   const a=i*tau/n,x=r*cos(a),z=d*sin(a),rot=atan2(d*cos(a),-r*sin(a))
   box(i%4?metal:tile,x,5.06,z,i%4?.092:.41,9.98,.32,rot)
   for(const y of [2.07,3.81,6.19,8.3])beam(metal,[x,y,z],[r*cos(a+tau/n),y,d*sin(a+tau/n)],.095,.085)
  }
  for(const h of [0,4.14,8.72]){
   cyl(0x756f68,0,h+.86,0,r+.12,1.74,n,d+.12)
   for(let i=0;i<4;i++)ring(i===3?tile:0xdcd7cc,0,0,r+.59,d+.59,1,h+.38+i*.445,.328,n)
  }
  const roof=(a,t)=>[r*t*cos(a),13.91-3.95*t*t,d*t*sin(a)]
  for(let i=0;i<128;i++){
   let a=i*tau/128,b=(i+1)*tau/128
   for(let j=0;j<12;j++){
    let u=.022+.978*j/12,v=.022+.978*(j+1)/12
    quad(mat(4,0xd2d5d2),roof(a,u),roof(b,u),roof(b,v),roof(a,v))
    const ridge=i%32===0
    rod(ridge?tile:mat(4,0xa5aeab),roof(a,u),roof(a,v),ridge?.131:.038,6)
   }
  }
  cyl(tile,0,13.92,0,.56,.14,32,.74)
  ring(0xe3ded2,0,0,r+.63,d+.63,.41,10.93,.51,n)
 }

 // 第一教学楼百步梯.jpg。台阶数由两端高差推算，梯名不作为测量值。
 function teachingWalk(){
  group('17 百步梯 · 灯列与花阶')
  // 沿天象厅东侧校道南北向下行。上口与高处红砖道齐平，下口接第一教学楼。
  const X=97.1,top=40.18,base=34.05,z0=-148.3,step=.362,landing=1.69
  const flight=10*step+landing,rise=(top-base)/40
  const at=i=>z0-i*step-floor(i/10)*landing
  for(let i=0;i<40;i++){
   const z=at(i),d=z-at(i+1),y=top-rise*(i+1)
   block(mat(1,pick([0xc6b0a0,0xceb9a6,0xcbb5a7])),X,y,z-d/2,4.82,10,d+.002)
   box(0xf2dbc5,X,y-.021,z-d+.037,4.78,.046,.073)
   for(const s of [-1,1]){
    const x=X+2.82*s
    block(tile,x,y+.42,z-d/2,.87,10,d+.002)
    block(grass,x,y+.45,z-d/2,.79,.075,d+.003)
    hedge([x,y+.44,z],[x,y+.44,z-d],.359,.366)
    if(i%10===0){
     const q=(u,v,h)=>[X+s*4.69+u,top-rise*(i+10*v)+h,z-v*10*step]
     quad(grass,q(-1.45,0,.08),q(1.45,0,.08),q(1.45,1,.08),q(-1.45,1,.08),true)
     for(const u of [-1.45,1.45])quad(wall,q(u,0,.08),q(u,1,.08),q(u,1,-9),q(u,0,-9),true)
     block(grass,X+s*4.69,top-rise*(i+10)+.08,z-flight+landing/2,2.89,9,landing+.003)
    }
    if(i===0){
     const x=X+s*4.69
     block(wall,x,top+.078,z+.006,2.91,8.94,.052)
    }
    if(i%10===4){
     const Z=z-.15
     for(let j=0;j<18;j++){
      const tip=k=>[x+.56*sin(tau*k/18),y+1.68+.866*cos(tau*k/18),Z]
      rod(red,tip(j),tip(j+1),.027,6)
     }
     cyl(red,x,y+.51,Z,.049,1.16,8)
     box(red,x,y+1.68,Z,.8,1.28,.082)
     for(const side of [-1,1]){
      box(0xf7e8d4,x,y+1.68,Z+.046*side,.68,1.16,.02)
      for(const [j,c] of Array.from(['进取','勤奋','朴实','严谨'][floor(i/10)]).entries())sign(c,0x9d2825,x,y+1.91-.47*j,Z+.061*side,.391,.42,side===1?0:PI)
     }
    }
    if(i%10===8)glow(x,y+.48,z-.2)
    if(i%10===2)veg.push([X+s*5.33,y-.18,z,8+rng()*2,1.98+rng()*.41])
   }
  }
  block(paving,X,base+.026,-170.18,6.56,6,1.42)
  block(stone,X,base+.024,-168.68,4.79,.116,1.69)
  // 独立低位步道从梯脚延伸到高一楼，与右侧球场分流。
  block(paving,96,base+.005,-175.52,3.2,7,9.96)
  group('18 天象厅 · 花栏与红砖步道')
  block(wall,X,top-.074,-140.15,5.91,11,16.3)
  for(let j=0;j<40;j++){
   const z=-132-(j+.5)*.4075
   for(let k=0;k<13;k++){
    const x=X+(k-6)*.452
    block(mat(11,pick([0xc0785c,0xb6735f,0xba735f,0xc27e6d])),x,top,z,.447,.096,.404)
   }
  }
  // 红砖路比天象厅入口高一层，沿栏杆俯看穹顶。保留上山岔口。
  for(const [a,b] of [[-132.1,-140.65],[-143.53,-148.3]]){
   block(wall,100.59,42.73,(a+b)/2,1.02,11,a-b)
   hedge([100.53,42.71,a],[100.53,42.71,b],.44,.55,true)
   rail([100.14,42.74,a],[100.14,42.74,b])
  }
  block(paving,86.88,35.946,-138.77,15.3,5.2,18.88)
  block(paving,86.83,35.933,-153.31,11.05,4.52,10.57)
  block(paving,88,35.95,-128.55,13.04,6,4.08)
  block(stone,94.39,top+.31,-140.12,.59,8.11,16.15)
  hedge([94.41,top+.31,-132],[94.41,top+.31,-148.27],.372,.445,true)
  rail([94.48,top+.29,-132],[94.48,top+.29,-148.3],.96,2)
  for(const z of [-133,-146.92])glow(94.45,top+.31,z,true)
  // 五一楼方向接上端，实验楼一侧另设小梯至入口石坪。
  block(mat(11,0xb87b62),X,top,-130.48,5.92,9,3.065)
  for(let i=0;i<25;i++){
   const y=top-(i+1)*(top-35.95)/25
   block(stone,94.14-(i+.5)*.345,y,-130.49,.346,6,2.81)
  }
  rail([94.12,top,-129.17],[85.52,35.95,-129.17])
  for(const [x,z,h] of [[84.84,-126.9,5.6],[88,-154,9],[89,-161,8],[78,-169,11],[84,-174,10],[123,-173,13],[129,-176,9],[136,-163,11],[145,-169,11],[156,-174,8],[153,-163,9],[99,-126,4],[104,-139,6]]){
   veg.push([x,min(terrainY(ref.terrain,x,z),z< -160?32:34.8)-1,z,h+2,h*.35])
  }
  // 实验楼靠天象厅一侧的白色框架、灰色层间墙和首层方形饰块
  const b=ref.buildings.find(b=>b.id==='lab')
  for(let i=0;i<b.floors;i++){
   group('lab/'+i)
   const h=Array.isArray(b.floorHeight)?b.floorHeight[i]:b.floorHeight
   for(const [j,n] of [[3,7],[5,3],[6,4]]){
    const [x,z]=b.outline[j],[X,Z]=b.outline[j+1],a=atan2(Z-z,X-x),w=hypot(X-x,Z-z)
    const at=(u,v)=>[x-b.x+u*cos(a)-v*sin(a),z-b.z+u*sin(a)+v*cos(a)]
    for(let k=0;k<=n;k++){
     const [u,v]=at(w*k/n,.38)
     box(tile,u,h/2,v,.44,h,.85,a)
     if(i===1)box(0xb7aa98,u,h-.5,v,.51,.52,.93,a)
    }
    const [u,v]=at(w/2,.24)
    box(i<3?0xa4a29e:0xd0cec6,u,h-.32,v,w,.64,.55,a)
    box(tile,u,h-.034,v,w+.13,.13,.68,a)
   }
  }
 }
 function familyGarden(){
  group('19 亲子园 · 棕榈草坪与汀步')
  const p=(x,d)=>[x,roadY(x),roadZ(x)+d]
  const point=(x,v,dy)=>[x,roadY(x)+dy,roadZ(x)+v]
  quad(grass,point(8,9.72,.047),point(8,18.83,.047),point(46,18.83,.047),point(46,9.72,.047))
  quad(wall,point(8,18.83,.047),point(8,18.83,-7),point(46,18.83,-7),point(46,18.83,.047),true)
  for(const x of [8,46])quad(wall,point(x,9.72,.047),point(x,18.83,.047),point(x,18.83,-7),point(x,9.72,-7),true)
  for(let i=8;i<46;i++){
   for(const s of [0,1]){
    const x=i+.25+.5*s,z=roadZ(x)+11.32+sin(x*.33)*.94
    box(mat(1,pick([0xe6dfce,0xbfb8a8,0xcac0b0])),x,roadY(x)+.087,z,.414,.146,1.39,atan2(.214+.31*cos(x*.33),1))
   }
  }
  for(let i=0;i<8;i++){
   const x=10.72+i*4.63,[,y,z]=p(x,15.43+rng()*.91)
   palms.push([x,y-.43,z,10+rng()*4.1])
   if(i%2===0)rock(x+1,y+.12,z-1.86,1.01,1.34,.92)
   if(i%3===1)glow(x+(i===7?-1.08:1.5),y,z+1.62)
  }
  for(let x of [14.8,19.1,31.8,37.5])rock(x,roadY(x),roadZ(x)+8.31,.84,1.04,.64,0x756c5f)
  for(let i=0;i<12;i++){
   const x=8+i*.379,y=28.1+(i+1)*.0611
   block(0xbd8061,x,y,80.37,.387,3.96,3.54)
  }
  for(let i=0;i<11;i++)block(stone,46.19+.381*i,roadY(46)+(35.98-roadY(46))*(i+1)/11,90.83,.384,7.55,3.1)
  for(let z of [78.65,82.08])rail([7.81,28.14,z],[12.34,28.86,z])
  rail(p(8,18.65),p(45.91,18.65))
 }
 function garden(){
  group('20 竞生园 · 刻石与小憩廊')
  const y=43.908
  for(const [x,z,w,d] of [[5.52,-33.68,23.1,8.2],[2.72,-28.09,17.49,2.98]]){
   block(wall,x,y-.1,z,w,8,d)
   block(paving,x,y,z,w,.16,d)
  }
  block(wall,18.02,y-.2,-28.73,1.88,6,4.08)
  block(paving,18.02,y,-28.73,1.88,.223,4.08)
  block(paving,17.82,y,-31.52,2.19,6,3.25)
  block(paving,18.26,41.458,-25.81,6.2,5,3.11)
  for(let i=0;i<15;i++){
   let Y=y-(i+1)*2.45/15,X=16.89-i*.357
   block(wall,X,Y-.136,-28.18,.36,6,2.78)
   block(stone,X,Y,-28.18,.36,.154,2.78)
   box(0xe2dbc6,X-.15,Y-.03,-28.18,.06,.06,2.79)
  }
  block(paving,11.7,41.458,-25.19,3.44,6,3.23)
  block(paving,11.87,41.458,-28.05,.97,6,2.98)
  block(paving,16.72,41.458,-25.38,7.35,6,2.64)
  block(paving,20.44,41.458,-27.29,3.08,6,5.37)
  rail([17.08,y,-29.47],[11.65,41.458,-29.47])
  rail([17.08,y,-26.9],[12.57,41.865,-26.9])
  rail([-5.91,y,-26.65],[11.13,y,-26.65])
  for(let i=0;i<7;i++){
   const x=-5.44+i*2.67
   rock(x,y+1.08,-36.18,2.12,2.73+rng()*1.38,1.87)
  }
  rock(9.9,y+3.05,-36.02,4,3.41,2.54,0x786859)
  rock(9.2,y+.67,-33.23,1.98,1.72,1.26)
  rock(14.78,41.88,-25.92,1.08,1.53,.71,0x79634f)
  for(let j=0;j<3;j++)sign('竞生园'[j],0xffdf92,14.74,42.75-.44*j,-25.17,.485,.457)
  for(let x of [-2.5,.23,2.96,5.69])for(let z of [-31.9,-34.16]){
   cyl(tile,x,y+1.45,z,.137,2.9)
   cyl(0x504e4c,x,y+.164,z,.19,.33)
  }
  for(let z of [-31.9,-34.16])box(tile,1.6,y+2.86,z,9.23,.26,.21)
  for(let i=0;i<17;i++)box(tile,-2.86+i*.56,y+3.082,-33,.18,.26,3.83)
  for(let x of [-3.2,1.33,6.23,10.38]){
   for(let d of [-.72,.72])box(stone,x+d,y+.23,-27.59,.32,.46,.55)
   box(stone,x,y+.48,-27.59,2.12,.14,.58)
  }
  for(let x of [-4.92,4.17,10.81])glow(x,y,-27.04,true)
  hedge([-5.46,40.95,-26.14],[9.8,40.95,-26.14],.77,1.79)
  hedge([12.84,41.51,-26.51],[14.57,41.51,-26.51],.323,.38,true)
  for(let x of [-4.45,2.7,8.88,14.21])veg.push([x,42.84,-37.71,9.7+rng()*3,3.41+rng()])
  veg.push([-4.27,43.72,-29.04,10.4,4.26],[7.57,43.77,-28.56,9.22,3.86])
 }

 function courtside(){
  group('14 校训坡 · 红字与石垒')
  const y=ref.areas.find(a=>a.id===12).ground+.18
  characters('严谨朴实勤奋进取').forEach((g,i)=>{
   const z=-17.08+5*floor(i/2)+1.76*(i%2)
   solid(0xbc231b,g,[88.99,y+5.97,z],.354,.36,.45,[0,0,1],[0,1,0],[-1,0,0])
   for(const s of [-1,1])box(dark,89.1,y+5.48,z+s*.29,.062,.77,.052)
  })
  const masonry=(x,z,Z,Y,n)=>{
   for(let i=0;i<n;i++){
    for(let a=z;a<Z-.07;){
     const b=min(Z,a+.58+.68*rng())
     box(mat(18,pick([0x747267,0x696963,0x86847a,0x625f59,0x8f8d83])),x-rng()*.035,Y-.36*(i+.5),(a+b)/2,.14,.345,b-a-.02)
     a=b
    }
   }
  }
  masonry(88.52,-19.5,1.52,y+4.08,12)
  masonry(89.25,-19.5,1.94,y+5.19,3)
  hedge([88.89,y+4.19,-19.28],[88.89,y+4.19,1.3],.35,.38)
  for(let i=0;i<62;i++){
   const z=-19+20*rng(),h=.42+1.54*rng()
   ball(mat(5,pick([0x44632c,0x3e5829,0x577434])),88.37,y+4.25-h/2,z,.17,h*.54,.15+rng()*.26,7)
  }
  group('21 球场侧路 · 蓝栏与麻石墙')
  masonry(64.78,46.5,74.95,41.06,14)
  block(stone,64.88,41.19,60.72,.47,.14,28.54)
  const grade=z=>{
   const t=max(0,min(1,(71-z)/26))
   return 36+5.18*(t<.1?t*t/.18:t>.9?1-(1-t)**2/.18:(t-.05)/.9)
  }
  for(let i=0;i<142;i++){
   const z=39+i*.25,Z=z+.25
   const p=(x,v,d=0)=>[x,grade(v)+.034+d,v]
   quad(mat(7,0x777571),p(59,z),p(59,Z),p(64.68,Z),p(64.68,z))
   if(i%12<6)quad(0xe8bf62,p(61.91,z,.014),p(61.91,Z,.014),p(62.02,Z,.014),p(62.02,z,.014))
   if(i%4===0&&z>=46&&z<72&&(z<63||z>=66))rail(p(59,z),p(59,z+1),1,3)
  }
  group('21 饶园侧门 · 折返步道')
  const top=grade(64.5)+.046,low=33.895,mid=(top+low)/2
  const deck=(x,X,z,Z,h,H)=>{
   const pt=(s,v)=>[s,h+(H-h)*(v-z)/(Z-z),v]
   quad(wall,pt(x,z),pt(x,Z),pt(X,Z),pt(X,z))
   for(let i=0;i<Math.ceil((Z-z)*6);i++){
    const a=z+i/6,b=min(Z,a+.164)
    const face=(u,v)=>{let p=pt(u,v);p[1]+=.012;return p}
    quad(mat(11,pick([0xa06c51,0x92614b,0x986249,0xaa7356])),face(x,a),face(x,b),face(X,b),face(X,a))
   }
   for(const u of [x,X]){
    beam(stone,pt(u,z),pt(u,Z),.12,.12)
    quad(wall,pt(u,z),pt(u,Z),[u,33.6,Z],[u,33.6,z],true)
   }
  }
  deck(52,57.44,53,55,mid,mid)
  for(const [x,X,H] of [[52,54.65,low],[54.79,57.44,top]]){
   deck(x,X,55,63,mid,H)
   for(const u of [x,X])rail([u,mid,55],[u,H,63])
  }
  deck(54.79,59.04,63,66,top,top)
  deck(49.3,54.65,63,66,low,low)
  for(const [a,b] of [[[52,mid,55],[52,mid,53]],[[52,mid,53],[57.44,mid,53]],[[57.44,mid,53],[57.44,mid,55]],[[57.44,top,63],[59,top,63]],[[54.79,top,63],[54.79,top,66]]])rail(a,b)
  block(wall,56.92,top-.04,67.07,4.26,4,2.14)
  deck(54.79,59.05,66,68.14,top,top)
  rail([54.79,top,68.14],[59,top,68.14])
  rail([58.9,top,66],[58.9,top,68.14])
  for(let i=0;i<19;i++)block(stone,54.635-.31*i,top-(top-low)*i/19,67.07,.312,top-low+.1,2.14)
  for(const z of [66,68.14])rail([54.79,top,z],[48.9,low,z])
  block(paving,48.1,low,65.57,1.67,.32,5.24)
  block(paving,51.19,low,57.41,1.62,.33,13.52)
  for(const [x,z,h,r] of [[49.4,59,9,2.6],[46.9,66.9,7.5,2.45],[57.2,51,8,2.6],[60,-24,9,3.5],[81,-26.3,8.7,3.5],[84,2.7,8,2.45],[64,36.8,9,2.5]]){
   const Y=x<58?33.84:z<0?39:39.47
   cyl(stone,x,Y+.06,z,.93,.18,24)
   cyl(grass,x,Y+.16,z,.83,.04,24)
   veg.push([x,Y,z,h,r])
  }
  group('21 高二楼前 · 花径与路灯')
  group('10 球场周边 · 乔木外枝')
  for(const [x,y,z,h,r] of veg){
   if(x<45||x>98||z< -44||z>69||r<2||h<5)continue
   cyl(0xd5d3c0,x,y+.52,z,h*.038,1.09,9)
   for(let j=0;j<22;j++){
    const a=2.4*j+x,d=r*(.73+.44*rng()),k=r*(.19+.31*rng())
    const p=[x+d*cos(a),y+h*(.57+.32*rng()),z+d*sin(a)]
    rod(0x584336,[x+.38*d*cos(a),y+h*.54,z+.38*d*sin(a)],p,.044,6)
    ball(mat(5,pick([0x477436,0x507e39,0x658848,0x396934])),...p,k,k*.74,k*.93,8)
   }
  }
  group('21 高二楼前 · 球灯')
  for(const [x,z] of [[60,-22],[80.6,-24.4],[50.6,62.5]])glow(x,x<55?33.86:39,z,true)
  group('teach2/3')
  characters('立德树人办人民满意的教育').forEach((g,i)=>{
   const z=-46.5+i*1.09+(i>=4?.38:0)+65.5
   solid(0xa92521,g,[-5.24,4.73,z],.26,.28,.35,[0,0,1],[0,1,0],[-1,0,0])
   for(const s of [-1,1])box(dark,-5.13,4.34,z+s*.19,.034,.84,.034)
  })
  for(let j=0;j<4;j++){
   group('teach2/'+j)
   for(let i=0;i<6;i++){
    const x=-5+.21*abs(i-2.5),z=19.9+i*3.12
    if(j)for(const h of [.89,1.06])box(metal,x,h,z,.063,.044,3.13)
    box(tile,x+.1,j<2?1.94:1.59,z-1.56,.44,j<2?3.88:3.18,.36)
   }
  }
 }
 function terrace(){
  group('21 排球场上廊 · 石砌花墙')
  // 外廊贴近排球场看台，北端在旋梯口折入，南端斜接篮球场。
  // 旧路面上加一层顺坡深灰面层，横向入口不断开。
  const surface=[[103,-20,48.13],[103,-9,47.25],[94.98,-9,47.25],[94.98,14,45.41],[94.98,29,44.52],[103,36,44.1],[103,49,43.98]]
  for(let i=1;i<surface.length;i++){
   const [x,z,h]=surface[i-1],[X,Z,H]=surface[i],a=atan2(Z-z,X-x)
   const at=(t,s)=>[x+(X-x)*t-s*1.51*sin(a),h+(H-h)*t+.049,z+(Z-z)*t+s*1.51*cos(a)]
   quad(mat(17,0x817d75),at(0,-1),at(0,1),at(1,1),at(1,-1))
   if(i!==3&&i!==surface.length-1)cyl(mat(17,0x817d75),X,H+.013,Z,1.505,.09,24)
  }
  for(const [X,a,b,y,Y] of [[94.98,-9,14,47.25,45.41],[94.98,14,21.95,45.41,44.94],[94.98,26.1,29,44.69,44.52],[103,38,49,44.08,43.98]]){
   const top=z=>y+(Y-y)*(z-a)/(b-a)
   const n=ceil((b-a)/1.36)
   for(let j=0;j<n;j++){
    let z=a+(b-a)*(j+.5)/n,h=top(z),w=(b-a)/n
    const t=min(49.52,h+2.48)
    if(z> -7.43){
     block(wall,X+2.41,t,z,1.58,8,w+.01)
     for(let k=0;k<6;k++){
      const v=h+.205+k*.398
      if(v<t-.15)box(mat(18,pick([0xa3998c,0x958777,0x887e73,0xb0a38f])),X+1.595,v,z,.089,.372,w-.024)
     }
     block(stone,X+2.33,t+.11,z,1.78,.21,w+.008)
     // 按七一广场全景，花墙上方为连续草坡，坡顶接柏油路。
     const verge=Z=>Z<20?108.54:108.54+.62*(Z-20)
     const bank=(Z,k)=>[k?verge(Z):X+3.11,k?min(49.55,49.55-.1*max(0,Z-30)):min(49.49,top(Z)+2.46),Z]
     const l=z-w/2,r=z+w/2
     if(X<100){
      quad(grass,bank(l,0),bank(r,0),bank(r,1),bank(l,1),true)
      for(const v of [l,r])if(v===l&&j===0||v===r&&j===n-1)quad(wall,bank(v,0),bank(v,1),[verge(v),38,v],[X+3.11,38,v],true)
     }else block(grass,107.18,t-.02,z,2.05,8,w+.01)
    }
    block(stone,X-1.71,h+.34,z,.47,6,w+.008)
    if(j%5===2)glow(X-1.73,h+.37,z,true)
   }
   const p=(z,x,H)=>[X+x,top(z)+H,z]
   hedge(p(max(a,-7.1),1.81,2.55),p(b,1.81,2.55),.46,.55,true)
   hedge(p(max(a,-7.1),1.62,2.37),p(b,1.62,2.37),.28,.33,true)
   hedge(p(a,-1.74,.34),p(b,-1.74,.34),.37,.92)
   rail(p(a,-1.74,.31),p(b,-1.74,.31))
  }
  // 球场边墙与围网之间留出低位通道，花墙顺着梯口断开。
  block(paving,87.12,38.883,-8.91,2.94,6.51,21.35)
  for(const [a,b] of [[2.08,6.66],[10.37,13.96],[19.82,20.45],[25.84,29.06]]){
   const top=z=>z<14?46.53-.08*z:45.41-.0595*(z-14)
   const n=ceil((b-a)/1.1)
   for(let k=0;k<n;k++){
    const z=a+(k+.5)*(b-a)/n,w=(b-a)/n,y=top(z)
    block(wall,92.33,y-.06,z,1.8,9,w+.005)
    block(grass,92.33,y,z,1.8,.13,w+.005)
    for(let i=0;i<10;i++)box(mat(18,pick([0x867d6e,0x958a7b,0x716f62])),91.4,y-.27-i*.48,z,.1,.457,w-.02)
   }
   hedge([91.68,top(a),a],[91.68,top(b),b],.36,.51)
  }
  rail([93.26,47.56,-9],[93.26,47.56,-10.52])
  rail([95.68,47.56,-10.52],[101.34,47.56,-10.52])
  // 校训左侧，低位通道沿梯背留出旋梯入口。
  const foot=38.871,landing=42.61,upper=47.295
  function flight(x,z,X,Z,h,H,n,w){
   const dx=(X-x)/n,dz=(Z-z)/n
   for(let k=0;k<n;k++){
    const v=h+(H-h)*(k+1)/n,u=x+dx*(k+.5),r=z+dz*(k+.5)
    block(stone,u,v,r,dx?dx+.005:w,dz&&k<6?.46:v-foot+.23,dz?dz+.005:w)
    block(tile,u-dx*.44,v+.006,r-dz*.44,dx?.036:w,.024,dz?.036:w)
   }
   for(const s of [-1,1]){
    const a=dz?s*w*.49:0,b=dx?s*w*.49:0
    rail([x+a,h+.09,z+b],[X+a,H+.09,Z+b])
   }
  }
  flight(85.7,-21.53,93.39,-21.53,foot,landing,22,1.78)
  block(wall,94.51,landing,-21.53,2.24,4.1,1.78)
  rail([93.39,landing,-22.41],[95.63,landing,-22.41])
  rail([95.63,landing,-22.41],[95.63,landing,-20.64])
  flight(94.51,-20.64,94.51,-10.52,landing,upper,28,2.24)
  rail([93.26,44.81,29],[100,44.39,34.68])
  rail([96.54,44.59,28.53],[104.51,44.14,35.36])
  for(const [x,z,y] of [[106.5,-5,49.2],[103,7,47.87],[106.5,17.7,47.6],[106,31,46.1],[90.15,29.8,40.3],[90.22,2.86,41.3]])veg.push([x,y-1,z,9.55+rng()*3,x<93?2.12:3.62])
 }
 function residence(){
  const b=ref.buildings.find(b=>b.id==='sept3')
  // 以旧建筑长边确定旋转，楼层独立使用局部坐标。两层木廊和重檐随楼层拆解。
  const [[x0,z0],[x1,z1],[x2,z2]]=b.outline
  const theta=atan2(z2-z1,x2-x1),C=cos(theta),S=sin(theta)
  const sx=hypot(x2-x1,z2-z1)/16.73,sz=hypot(x1-x0,z1-z0)/12.44
  const at=(u,h,v)=>[u*sx*C-v*sz*S,h,u*sx*S+v*sz*C]
  group('基脚 · sept3')
  const x=0,z=0
  slab(wall,b.x,b.z,16.82*sx,12.51*sz,b.ground-.02,7.64,theta)
  residenceBody((c,u,h,v,w,H,d)=>box(c,...at(u,h,v),w*sx,H,d*sz,theta),
   (c,u,h,v,w,H,d)=>block(c,...at(u,h,v),w*sx,H,d*sz,theta),
   (c,a,b,d,e,rev)=>quad(c,at(...a),at(...b),at(...d),at(...e),rev),
   (c,a,b,r,n)=>rod(c,at(...a),at(...b),r,n))
  function residenceBody(box,block,quad,rod){
  const y=-3.74
  for(let i=0;i<2;i++){
   group('sept3/'+i)
   const h=0
   block(tile,x,h+.16,z,16.73,.31,12.44)
   box(0xe5d9bd,x,h+1.86,z,12.42,3.72,8.34)
   for(const s of [-1,1]){
    for(let j=-2;j<=2;j++){
     const X=x+2.36*j
     box(0x663727,X,h+1.52,z+s*4.21,1.76,2.73,.14)
     for(const u of [-.381,.381])box(glass,X+u,h+1.91,z+s*4.31,.652,1.49,.08)
     for(let k=-2;k<=2;k++)box(0x8d4b2e,X+.271*k,h+1.91,z+s*4.37,.042,1.5,.05)
    }
    for(let j=-3;j<=3;j++)box(tile,x+2.57*j,h+1.89,z+s*5.76,.48,3.79,.48)
    for(let j=-1;j<=1;j++)box(tile,x+s*7.71,h+1.89,z+j*2.88,.48,3.79,.48)
    if(i){
     const bar=0x783c25
     for(const H of [.34,1.12]){
      box(bar,x,h+H,z+s*5.76,15.46,.1,.1)
      box(bar,x+s*7.71,h+H,z,.1,.1,11.51)
     }
     for(let j=-40;j<=40;j++)box(bar,x+j*.19,h+.74,z+s*5.76,.061,.76,.061)
     for(let j=-29;j<=29;j++)box(bar,x+s*7.71,h+.74,z+j*.19,.061,.76,.061)
    }
   }
  }
  for(const [w,d,h,r,shrink] of [[9.1,6.97,7.41,1.19,1.58],[8.16,6.03,8.59,2.19,5.69]]){
   const roof=mat(15,0x536267)
   block(0x435456,x,y+h,z,w*2,.23,d*2)
   for(let j=0;j<4;j++){
    const at=(k,t)=>[x+(k%4<2?1:-1)*(w-t*shrink),y+h+t*r,z+([1,2].includes(k%4)?1:-1)*(d-t*shrink)]
    quad(roof,at(j,0),at(j,1),at(j+1,1),at(j+1,0),true)
    const m=ceil(hypot(...at(j,0).map((v,i)=>v-at(j+1,0)[i]))/.23)
    for(let k=0;k<m;k++)rod(k?0x6c7b7d:0x94a09f,mix(at(j,0),at(j+1,0),k/m),mix(at(j,1),at(j+1,1),k/m),k?.041:.126,6)
   }
  }
  block(0x728383,x,y+10.97,z,5.1,.29,.76)
  }
 }
 // 球场临主阶的一侧，黄、红、绿三旗。五星位置采用 30 × 20 格。
 function flags(){
  group('07 升旗台 · 国旗与校旗')
  // 高三楼全景中的球场端部行道树和广场两侧弧形树池。
  for(let x of [68.18,81.79,95.27]){
   cyl(stone,x,41.29,40.88,.85,.22,20)
   cyl(grass,x,41.41,40.88,.76,.13,20)
   veg.push([x,40.89,40.88,10.32,4.27])
  }
  for(const s of [-1,1]){
   const z=80+s*12.05
   block(stone,111.25,44.155,z,10.85,.19,2.64)
   block(grass,111.25,44.19,z,10.66,.08,2.41)
   hedge([106.1,44.18,z-s*1.05],[116.4,44.18,z-s*1.05],.33,.416)
   hedge([116.47,44.18,z],[118.65,44.18,z-3*s],.52,.53)
   veg.push([115.28,44,z,7.76,2.56])
  }
  const silver=mat(4,0xe1e2e1),gold=0xffe037
  block(stone,76.5,41.32,73.74,6.55,.17,1.19)
  for(let i=-1;i<=1;i++){
   const x=76.5+2.43*i,z=73.74,y=41.32,H=i?9.41:10.64,w=i?2.04:2.34,h=w/1.5
   cyl(silver,x,y+H/2,z,.064,H,12)
   cyl(dark,x,y+.23,z,.115,.46,12)
   ball(0xe1c175,x,y+H,z,.109)
   const at=(u,v,off=0)=>{
    const t=max(0,u-(i?.76:.49))
    return [x+off+t*.49*sin(15*u+.7*v),y+H-.146-v*h-t*.27,z+.07+u*w]
   }
   for(let k=0;k<30;k++){
    const col=[0xffd31e,0xdf101e,0x13834a][i+1]
    quad(col,at(k/30,1),at((k+1)/30,1),at((k+1)/30,0),at(k/30,0),true)
   }
   if(i){
    for(const s of [-1,1])sign('汕头市金山中学',i<0?0xb22024:0xffefad,...at(.41,.47,s*.014),1.4,.228,-s*PI/2,'楷体')
   }else for(const [u,v,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
    const a=r===3?-PI/2:atan2(5-v,5-u)
    for(const s of [-.009,.009]){
     const p=k=>at((u+r*(k%2?.38197:1)*cos(a+PI*k/5))/30,(v+r*(k%2?.38197:1)*sin(a+PI*k/5))/20,s)
     for(let j=0;j<10;j+=2)quad(gold,p(j+1),p(j),p(j-1),at(u/30,v/20,s),true)
    }
   }
  }
 }
 // 饒園正面：沿草坡放置题石，展板沿后场转角展开，把中间留给坐像和无阶通道。
 function rao(){
  group('24 饶园 · 题石与读书台')
  const y=33.89,wood=0x81452d,edge=0x5d392d
  block(mat(11,0x9e6a59),38.54,y-.024,60.64,18.05,.19,10.36)
  const brick=[0xac7161,0x9f665a,0x9b675d,0xb27a67,0xa57465]
  // 交替砖向，浅石带分格
  for(let k=0;k<25;k++)for(let j=0;j<43;j++){
   for(let i=0;i<2;i++){
    const a=(j+k)%2===0
    block(mat(11,pick(brick)),29.73+.42*j+(a?0:i*.21-.105),y,55.61+.418*k+(a?i*.209-.104:0),a?.41:.202,.05,a?.2:.408)
   }
  }
  for(let k=0;k<5;k++)block(tile,30+k*4.19,y+.009,60.64,.158,.054,10.38)
  for(let k=0;k<4;k++)block(tile,38.52,y+.012,55.55+k*3.38,18.05,.055,.155)
  for(const [x,z,w,d] of [[34.26,62.71,7.06,2.14],[46.32,64.57,2.35,1.95]]){
   block(stone,x,y+.18,z,w,.23,d)
   block(grass,x,y+.19,z,w-.21,.09,d-.21)
   for(let k=-1;k<=1;k++)hedge([x-w/2+.32,y+.23,z+k*.56],[x+w/2-.32,y+.23,z+k*.56],.451,.71,k===1)
  }
  function board(x,z,ang){
   const B=(c,u,v,t,w,h,d)=>box(c,x+u*cos(ang)-t*sin(ang),y+v,z+u*sin(ang)+t*cos(ang),w,h,d,ang)
   B(wood,0,1.21,0,3.67,1.96,.19)
   B(edge,0,2.22,0,3.86,.117,.48)
   for(let s of [-1,1])B(wood,1.79*s,1.115,0,.155,2.23,.25)
   for(let i=-1;i<=1;i++){
    const u=i*1.12
    B(0xb6cfda,u,1.379,.104,1.052,1.19,.035)
    B(0x417c9c,u,1.834,.129,.993,.174,.027)
    B(0xe6dfc9,u,1.235,.129,.96,.76,.027)
    B(i?0x795d51:0x5d8789,u-.214,1.366,.15,.43,.354,.018)
    for(let k=0;k<6;k++)B(0x767564,u+(k<4?.241:0),1.534-.105*k,.16,k<4?.327:.825,.025,.015)
   }
  }
  board(32.63,57.46,-.16)
  for(const x of [40.96,44.65])board(x,56.63,0)
  for(const z of [58.75,62.47])board(46.71,z,PI/2)
  const plinth=0x555558
  const base=[[-2.09,-1.37],[2.09,-1.37],[2.09,1.37],[-2.09,1.37]]
  solid(plinth,'loft([(0,'+pts(base)+'),(.32,'+pts(base.map(([x,z])=>[x*.93,z*.93]))+')],segs=4)',[42,33.9,62.1])
  block(0x8d8a85,42,34.24,62.1,3.9,.051,2.53)
  rock(41.27,34.65,62.06,.51,.48,.64,0xd6d2c8)
  rock(42.64,34.57,62.08,.58,.53,.76,0xd7d1c4)
  sign('饒宗頤先生',0xf3cf86,42,34.068,63.47,1.26,.188,0,'楷体')
  // 多边形石板正面略倾斜，石基嵌入路肩。
  const X=35.05,Z=67.65,A=.148
  const face=[[-2.03,-.58],[-2.14,.33],[-1.66,.47],[.18,.53],[1.64,.66],[2,.51],[2.14,-.18],[1.68,-.47],[-.51,-.61]]
  const at=(u,v,t)=>[X+u*cos(A)-t*sin(A),33.89+v,Z+u*sin(A)+t*cos(A)]
  const tint=mat(18,0x807566)
  solid(tint,'extrude2d('+pts(face)+',0,1)',at(0,0,-.52),1,1,1,[cos(A),0,sin(A)],[-sin(A),0,cos(A)],[0,-1,0])
  for(let j=0;j<3;j++){
   let v=.19-.254*j
   for(let k=0;k<10;k++){
    const next=v+.042*(rng()-.55)
    beam(0x60574e,at(-1.95+.386*k,v,.484),at(-1.95+.386*(k+1),next,.484),.012+.008*rng())
    v=next
   }
  }
  for(let i=0;i<12;i++){
   const u=rng()*2.7-1.89,v=rng()*.69-.34
   beam(0x655e52,at(u,v,.485),at(u+.3+rng()*.61,v+.04,.485),.017)
  }
  for(let s of [-1,1]){
   const c=s<0?'饒':'園'
   sign(c,0x423129,...at(s*.602-.026,.006,.494),.668,.668,A)
   sign(c,0xffd682,...at(s*.602,.033,.509),.658,.658,A)
  }
  veg.push([38.84,33.07,67.6,10.47,3.98],[30.28,33.26,64.74,8.85,3.57])
 }
 // 仲和堂。西面入口和东侧后巷共用花岗石分格，屋脊和山墙线脚随原屋坡。
 function hall(){
  group('hall/0')
  const ash=0xc9b8b0,cream=0xe4d9cd,gray=0x998d85
  // 侧廊菱形透空花窗，外挑腰线和深灰色瓦檐
  for(let i=0;i<10;i++){
   const x=-18+4*i
   for(let k=0;k<5;k++)for(const s of [-1,1]){
    const u=x-1.62+k*.81
    for(const t of [-1,1])beam(cream,[u,8.42+.56*t,-10.58],[u+.393*s,8.42,-10.58],.082,.126)
   }
  }
  for(const s of [-1,1]){
   box(cream,0,8.99,10.55*s,40.8,.18,.32)
   box(0x434649,0,9.32,11.3*s,41.37,.26,.43)
  }
  const B=(c,x,y,z,w,h,d)=>box(c,x-72.5,y,z-102.5,w,h,d)
  for(const s of [-1,1]){
   const x=72.5+s*20.08
   // 脊下封板，山墙两端叠檐
   for(let i=0;i<42;i++){
    const z=92+(i+.5)*.5,h=2.45-.218*abs(z-102.5)
    B(ash,x-s*.18,9.26+h/2,z,.44,h+.14,.502)
   }
   for(let t of [-1,1])for(const [v,w] of [[11.38,.22],[11.78,.36],[12.04,.58]]){
    beam(v===11.78?cream:ash,[s*20.22,v,0],[s*20.22,v-2.51,t*11.48],.167,w)
   }
   const q=x+(s>0?.52:0)
   if(s>0)B(ash,92.81,4.42,102.5,.65,8.86,20.83)
   for(let j=0;j<14;j++){
    const y=.323+j*.645
    for(let k=0;k<8;k++){
     const z=93.4+k*2.6
     if(s<0&&y<3.32&&k>1&&k<6)continue
     B(mat(18,pick([0xc7b7b0,0xc2b2ac,0xcbbdb7,0xcab9b1])),q+s*.081,y,z,.154,.629,2.593)
    }
   }
   for(let k=0;k<=8;k++){
    const z=92.1+k*2.6
    B(cream,q+s*.25,k>=2&&k<=6&&s<0?6.27:4.54,z,.343,k>=2&&k<=6&&s<0?5.42:9.05,.333)
   }
   for(const [v,w,h] of [[6.94,.62,.13],[8.94,.81,.38],[9.21,1.28,.155],[9.39,1.39,.21]]){
    B(v===9.21?gray:cream,q+s*.16,v,102.5,w,h,21.58)
   }
   if(s>0)B(0x635f5a,92.78,9.39,102.5,1.52,.08,20.87)
   for(let k=0;k<8;k++){
    const z=93.4+k*2.6
    if(s===1&&![1,2,5,6].includes(k))continue
    const top=s===1?8.79:6.83,bot=s===1?7.46:k===1||k===6?.67:3.68
    if(s<0&&(k===0||k===7))continue
    const w=s===1?1.39:1.33,h=top-bot
    B(dark,q+s*.18,bot+h/2,z,.085,h+.14,w+.21)
    B(glass,q+s*.23,bot+h/2,z,.04,h,w)
    for(let j=-2;j<=2;j++)B(s>0?dark:tile,q+s*.28,bot+h/2,z+j*w/4,.096,h,.061)
    const n=ceil(h/.45)
    for(let j=0;j<=n;j++)B(s>0?dark:tile,q+s*.29,bot+j*h/n,z,.097,.057,w+.062)
    B(cream,q+s*.3,bot-.081,z,.26,.14,w+.26)
    if(s>0)B(dark,q+s*.213,3.78,z,.129,1.14,w+.06)
   }
  }
  // 雨棚、三阶入口、两侧石砌花台
  B(ash,50.95,3.45,102.5,3.4,.43,11.13)
  B(cream,50.94,3.71,102.5,3.56,.116,11.31)
  B(gray,49.21,3.31,102.5,.082,.135,11.16)
  for(const z of [97.3,107.7])B(cream,50.36,1.738,z,.37,3.22,.41)
  B(stone,51.07,.186,102.5,2.91,.39,10.64)
  B(stone,52.82,.105,102.5,.622,.21,10.21)
  for(let i=0;i<3;i++)B(cream,49.41-.44*i,.059*(3-i),102.5,.445,.118*(3-i),10.98)
  for(let s of [-1,1]){
   const z=102.5+s*8.12
   B(ash,50.8,.288,z,2.73,.58,4.82)
   B(gray,50.8,.593,z,2.84,.096,4.94)
   B(grass,50.8,.664,z,2.56,.074,4.63)
   for(let j=0;j<2;j++){
    const h=2.44+.71*j,X=-21.74+.18*j,Z=z-102.5+2*j-1
    rod(0x66503d,[X,.59,Z],[X+.09,h+.68,Z],.088)
    for(let k=0;k<7;k++){
     const a=k*2.25,r=k===6?0:.41+.21*rng(),H=h+.65-(6-k)*.286
     const u=X+r*cos(a),v=Z+r*sin(a)
     rod(0x66503d,[X,H-.38,Z],[u,H,v],.044)
     ball(mat(5,pick([0x516833,0x405f35,0x658037])),u,H,v,.55,.244,.541,9)
    }
   }
  }
  // 墙角蓝框公告牌
  B(metal,51.55,1.82,92.14,.19,1.8,1.61)
  B(0x247da0,51.44,1.82,92.14,.042,1.62,1.43)
  B(tile,51.41,1.86,92.14,.032,1.35,1.22)
  for(let i=0;i<13;i++)B(i?metal:red,51.38,2.39-i*.084,92.14,.03,.029,i%4?.99:.75)
  for(let s of [-1,1])B(metal,51.55,1.33,92.14+s*.77,.1,2.7,.11)
 }
 // 行政楼旁校道沿着高三楼东侧绕到食堂。转弯处采用相邻路段的角平分线收口。
 function asphalt(){
  group('27 行政楼至第三教学楼 · 柏油路')
  const path=[[113,-24,48.64],[111,-18,48.64],[111,-8,49.6],[111,20,49.6],[113.6,22,49.6],[113.6,24,49.6],[115,27,49.6],[119,29,49.6],[119,37,49.6],[126,42,49.12],[138,45,49.39],[146.95,50,49.32],[146.95,66,47.91],[143.2,72,47.38],[143.2,76,47.38],[143.2,82.7,47.38],[144.2,85.4,47.24],[147.1,89.55,47.03],[152,90.15,46.5],[156.6,90.85,46.02],[158.9,92.2,46.02],[159.7,95,46.02],[159.7,101,45.3],[158.3,104.4,44.93],[155.3,106.8,44.66],[150.5,107.5,44.36],[143,107.5,43.96],[135,107.5,43.96]]
  for(const [x,z] of [[107.27,-4],[107.27,8],[107.27,18],[125,39],[134,41.7],[141,48.93]]){
   const y=z<25?49.56:z<41?49.14:49.32
   cyl(stone,x,y+.025,z,1.26,.29,20)
   cyl(grass,x,y+.049,z,1.143,.24,20)
   veg.push([x,y-.25,z,8.39,2.84])
   for(let j=0;j<10;j++)ball(jade,x+.97*sin(tau*j/10),y+.28,z+.97*cos(tau*j/10),.38,.28,.38,7)
  }
  hedge([108,49.55,-6.5],[108,49.55,19.8],.4,.49,true)
  // 在教学楼背后与弯道之间按道路标高铺设缓坡，端头接两侧挡墙。
  const lip=[[120.9,37.3,49.55],[126.7,40.31,49.13],[137.9,42.8,49.29],[143.6,46.21,49.29]]
  for(let i=1;i<lip.length;i++){
   const a=lip[i-1],b=lip[i]
   const ramp=([x,z,y],v)=>[x,y-(y-43.91)*v,z+(53.36-z)*v]
   for(let j=0;j<6;j++)quad(grass,ramp(a,j/6),ramp(a,(j+1)/6),ramp(b,(j+1)/6),ramp(b,j/6),true)
   hedge(ramp(a,.29),ramp(b,.29),.49,.62,true)
   veg.push([...ramp(a,.58),7.2,2.39])
  }
  const tar=mat(7,0x434549),rim=mat(1,0xacaaa1),n=path.length
  const a=path.slice(1).map(([x,z],i)=>atan2(z-path[i][1],x-path[i][0]))
  const line=path.map(([x,z,y],i)=>{
   const A=a[max(0,i-1)],B=a[min(n-2,i)],d=atan2(sin(B-A),cos(B-A)),ang=A+d/2
   const w=(i<7?2.44:i===11||i===12?1.24:i<13?2.12:1.89)/cos(d/2)
   return (s,h)=>[x-w*s*sin(ang),y+h,z+w*s*cos(ang)]
  })
  for(let i=1;i<n;i++){
   const L=line[i-1],R=line[i],H=.098
   quad(tar,L(-1,H),L(1,H),R(1,H),R(-1,H))
   for(const s of [-1,1]){
    quad(wall,L(s,H),R(s,H),R(s,-.47),L(s,-.47),true)
    quad(rim,L(s*.951,H+.008),L(s,H+.008),R(s,H+.008),R(s*.951,H+.008),true)
    if(i%3===2&&s===1){
     const p=(t,m)=>mix(L(m,H+.018),R(m,H+.018),t)
     const span=.24/hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
     for(let j=-4;j<=4;j++){
      const t=.48+j*span*.23
      quad(dark,p(t,.79),p(t,.95),p(t+.14*span,.95),p(t+.14*span,.79),true)
     }
    }
   }
  }
 }
 function landscape(){
  group('28 观海平台 · 池岸岩石与绿篱')
  for(const x of [33.4,44.6,49.3])veg.push([x,40.96,-40.6,10.55+rng()*3,3.08])
  // 绿带顺应坡面，沿路分簇，避开游览与建筑开口。
  for(const [x,z,n,dx,dz] of [[115,-246,16,5.2,.5],[195,-228,9,1.13,6.6],[132,-222,5,1.13,7.29],[131,-184,6,4.12,.17],[106,-182,4,2.17,1.37],[-10,-38,9,2.77,-.68],[-15,-22,6,3.7,.33],[9,-16,9,4.08,.84],[49,-45,4,.18,3.81],[46,-32,3,3.75,-1.22],[35,-31,3,2,.11],[8,97,7,4.32,.36],[21,112,7,4.11,-.09],[38,101,3,.75,4],[105,-151,4,1.04,-1.72],[123,-140,4,2.64,.51],[195,-259,4,-4.6,6.49],[82,-248,8,4.21,1.73],[97,-272,7,5,-.68],[71,-236,4,1.1,-4.6]]){
   for(let j=0;j<n;j++){
    const X=x+dx*j+rng()*1.7,Z=z+dz*j+rng()*1.7
    if(X>110&&X<130&&Z> -165&&Z< -149)continue
    const y=terrainY(ref.terrain,X,Z),h=6.46+5.3*rng()
    veg.push([X,min(y,Z< -140&&X<120?34:Z> -45&&Z<0?39:y)-2.35,Z,h+2.35,h*.371])
   }
  }
  // 池岸立面延伸到水线以下，封住背坡一侧。
  for(let j=0;j<24;j++){
   const x=108+j*.93
   const h=min(41.88,37.2+j*.31)
   rock(x,36.99,-161.65,.75+rng()*.91,(h-36.5)*1.06,1.2+rng()*.77)
   ball(jade,x,h-.14,-161.37,.92,.68,.82,8)
   ball(mat(5,0x70933d),x-.38,h-.44,-160.89,.88,.45,.81,7)
  }
  for(let j=0;j<15;j++){
   const z=-163+j*.91
   rock(129.72,37.9,z,1.65,2.82+rng(),1.39)
   ball(jade,129.45,40.61,z,1.04,1.06,.86,8)
  }
  for(let i=0;i<34;i++){
   const t=tau*i/34,u=118+11.58*cos(t),v=-157+7.34*sin(t)
   const r=.7+rng(),h=.7+rng(),d=.74+rng()*.43
   rock(u,36.81,v,r,h,d)
   cyl(wall,u,33.41,v,r*.94,6.85,8,d*.96)
   if(i%3===0)ball(jade,u,37.27,v,.91,.46,.81,8)
  }
 }
 for(let i=veg.length-1;i>=0;i--){
  const [x,,z]=veg[i]
  if(x>89&&x<109&&z> -16&&z<40||x>42&&x<53&&z>89&&z<115||x>93&&x<101&&z> -181&&z< -129||x>97&&x<103&&z>85&&z<116||x>31&&x<47&&z>56&&z<72)veg.splice(i,1)
 }
 const ctx={ref,sc,pts,solid,mat,box,slab,beam,rod,ring,cyl,ball,quad,poly,sign,veg,palms,roadY,roadZ,group,block,rail,glow,hedge,rock,rng,pick,stone,tile,wall,paving,metal,dark,glass,lit,grass,jade,red}
 gym();teachingWalk();familyGarden();garden();terrace();residence();landscape();asphalt();dining(ctx);hall();rao();flags();lookout(ctx);media(ctx)
 courtside()
}
const views=[
 {name:'天象厅',eye:[104.66,47.47,-125.2],target:[86.4,41.62,-138.7],portraitEye:[108,51,-117],portraitFov:58},
 {name:'百步梯',eye:[97.12,44.36,-142.9],target:[97.09,37.47,-163.42],portraitFov:60},
 {name:'观海平台',eye:[135.3,51.6,-137.1],target:[145,41,-163],portraitFov:64},
 {name:'体艺馆',eye:[123,61,-159],target:[163,30,-202.5],portraitEye:[103,74,-140],portraitFov:62},
 {name:'亲子园',eye:[12,34.52,83.4],target:[32,33.76,86.9]},
 {name:'竞生园',eye:[24.1,48.6,-18.5],target:[8,44.29,-29.52]},
 {name:'球场上廊',eye:[94.97,47.56,19.5],target:[94.84,47.72,-7]},
 {name:'饶园',eye:[38.5,35.39,81.1],target:[39,35.82,61.15],portraitEye:[37.9,35.6,85.2],portraitFov:69,portraitTarget:[38.47,35.76,62]},
 {name:'仲和堂',eye:[43.8,38.37,84.4],target:[53.07,40.54,99],portraitEye:[44.54,38.18,85.6],portraitTarget:[52.1,40.04,99.37],portraitFov:66},
 {name:'食堂前坪',eye:[97,58,111],target:[106.5,37.7,126],portraitFov:70},
 {name:'第一食堂',eye:[109.55,46.5,123.34],target:[103.83,38.2,130.12],portraitEye:[113,52,119],portraitFov:70},
 {name:'食堂侧梯',eye:[78,82,123],target:[108,42.5,105],portraitEye:[85,106,132],portraitFov:64},
 {name:'高三楼前球场',eye:[64,49.25,90],target:[82,48.15,67],portraitEye:[56,54.4,97],portraitFov:58},
 {name:'九三楼（校长楼）',eye:[24,62,-37],target:[-9.5,53.56,-54.7],portraitEye:[36,73,-25],portraitFov:59}
]
export function photoPage(source,payload,ref){
 function edit(before,after){
  const start=source.indexOf(before)
  if(start<0)throw Error('沙盘模板已变动 '+before)
  source=source.slice(0,start)+after+source.slice(start+before.length)
 }
 function cut(start,end,insert=''){
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length)
  if(a<0||b<0)throw Error('缺少场景段 '+start+' / '+end)
  source=source.slice(0,a)+insert+source.slice(b)
 }
 edit('if(i===16){m.emissive','if(i===20){m.transparent=true;m.opacity=.25;m.depthWrite=false;m.roughness=.24}if(i===16){m.emissive')
 edit('spiral={x:98,z:-15,r:2.6','spiral={x:98.62,z:-15,r:1.95')
 edit('Math.abs(x-100.6)<.01','Math.abs(x-spiral.x-spiral.r)<.01')
 edit('radius+2.34*p.getX(k)','radius+1.72*p.getX(k)')
 edit('radius-1.08,radius+1.08','radius-.81,radius+.81')
 edit('1.49,1.49,spiral.top','1.115,1.115,spiral.top')
 edit('[87,-21,C],[98,-21,C],[98,-19,C]','[87,-20.12,C],[98.62,-20.12,C],[98.62,-19,C]')
 cut("if(b.id==='teach2'&&i===3)lettering","\n")
 cut("for(const [i,pair] of ['严谨'","const netX=85.46")
 edit('ease((x-47.5)/11.5)','ease((x-47.5)/11.5)*(1-ease((z-43)/6)*ease((72-z)/3)*(1-ease(x-58)))')
 cut('for(let j=0;j<11;j++)for(let k=0;k<28;k++)\n          box(dark,64.95','// 西校区平台')
 cut('rock(0xb3a28b,35.5',"labelAnchors.push({name:'饶园'")
 cut("if(b.id==='hall')lettering(mesh,", "\n")
 cut('box(steps,120,upper-4,106.8','for(let j=0;j<6;j++){\n          const y=lerp(lower,floor')
 cut('for(const x of [105.98,121.98])',"addBatch('roads',masonry")
 cut('wallRun([97.12,113.41','wallRun([113.42,129.91')
 cut('box(steps,105,41.97,100.3','// 48 级主阶')
 edit('box(hedge,111.2+j*.38,y+.27,128,.38,.53,.78);','')
 edit('box(steps,118.2,floor-3,126.62,9.82,6,6.54)','box(steps,118.2,floor-3,126.62,9.85,6,6.54)')
 edit('wallRun([113.42,129.91,floor],[117.56,129.91,floor],1.62,true);',
      'wallRun([113.42,129.91,floor],[115.42,129.91,floor],1.62,false);wallRun([115.42,129.91,floor],[117.56,129.91,floor],1.62,true);')
 edit('上平台向西衔接原双梯','上平台接红砖院与侧梯')
 const map=source.match(/<script type="importmap">[^<]*<\/script>/)?.[0]
 if(!map||!map.includes('three@0.180.0'))throw Error('请核对沙盘依赖版本')
 edit(map,offlineImports(source))
 edit('请检查 CDN 网络连接，以及浏览器是否支持 WebGL 2。','请用支持 WebGL 2 的浏览器打开完整沙盘文件。')
 const original=source.match(/\{"id":"sept3"[^\n]*?\}/)?.[0]
 if(!original)throw Error('未找到九三楼')
 edit(original,JSON.stringify(ref.buildings.find(b=>b.id==='sept3')))
 edit(' · 校园沙盘</title>',' · 实景重建沙盘</title>')
 edit('![157.23,183.42,140.8]','![115.77,157.23,183.42,140.8,111.47,99.91,123.01]')
 edit('activeView!==7',"views[activeView]?.name!=='礐石大桥'")
 edit('{"name":"高三楼","eye"',views.map(v=>JSON.stringify(v)).join(',\n    ')+',\n    {"name":"高三楼","eye"')
 edit('if(garden.name==="饶园")','if(["饶园","竞生园"].includes(garden.name))')
 edit('route(3,[90,-127,36],[95,-132,36],[96,-168,34.05],[96,-180.35,34.05]);',
      'route(3,[90,-127,36],[90,-128,35.95]);')
 edit('route(2.8,[95.27,-142,36-1.95*10/36],[101,-142,35.7]', 'route(2.8,[99.94,-142,40.18],[101,-142,40.13]')
 edit('route(3,[116,-125,39.7]', 'route(2.8,[99.95,-130.5,40.18],[116,-130.5,39.7]);\n      route(3,[116,-125,39.7]')
 edit('[103,-20,48.13],[103,14,45.41],[103,36,44.1]', '[103,-20,48.13],[103,-9,47.25],[94.98,-9,47.25],[94.98,14,45.41],[94.98,29,44.52],[103,36,44.1]')
 edit('route(3.1,[103,24,44.815],[111.6,24,49.6]', 'route(3.1,[94.98,24,44.815],[96.83,24,44.815],[111.6,24,49.6]')
 edit('route(2.8,[103,24,44.815],[100,24,44.815]', 'route(2.8,[94.98,24,44.815],[91.18,24,44.815]')
 edit('[91.18,24,44.815],[92,17,41.95]', '[91.18,24,44.815],[89.44,17,41.95]')
 edit('[146.7,50,49.32],[146.7,66,47.91]','[146.95,50,49.32],[146.95,66,47.91]')
 edit('![115.77,157.23,183.42,140.8,111.47,99.91,123.01]', '![115.77,157.23,183.42,140.8,111.47,99.91,123.01,100.49,100.55,106.72,143.2,96.34]')
 edit('const resolution = lowPower ? 112 : terrain.resolution;', 'const resolution = lowPower ? 160 : 252;')
 edit('const canPlant = (x, z) =>','const canPlant = (x, z) => !(x>84&&x<116&&z> -21&&z<40) &&')
 const clear='!(x>77&&x<136&&z> -179&&z< -128)&&!(x> -9&&x<52&&z> -60&&z< -22)&&!(x>6&&x<47&&z>72&&z<100)&&!(x>90&&x<110&&z> -16&&z<49)&&!(x>42&&x<54&&z>87&&z<116)&&!(x>94&&x<136&&z>84&&z<125)&&!(x>31&&x<48&&z>56&&z<72)'
 edit('const canPlant = (x, z) =>','const canPlant = (x, z) => '+clear+' &&')
 edit('const y = landscapeHeight(x, z) + 0.25;','const y = 36.83;')
 edit('const lowered=Math.min(height,',`if(x>85&&x<98&&z>7&&z<31)height=Math.min(height,38.5);
        if(x>89&&x<108&&z>88&&z<128)height=Math.min(height,35.34);
        if(x>104&&x<143&&z>102&&z<129)height=Math.min(height,37.67);
        if(x>40&&x<70&&z>85&&z<122)height=Math.min(height,35.1);
        if(x> -9&&x<19&&z> -40&&z< -22)height=Math.min(height,40.9);
        if(x>85&&x<134&&z> -173&&z< -163)height=Math.min(height,33.41);
        if(x>76&&x<96&&z> -158&&z< -129)height=Math.min(height,35.41);
        if(x>7&&x<47&&z>roadZ(x)+8&&z<roadZ(x)+20)height=Math.min(height,roadY(x)-.52);
        if(((x-118)/12.8)**2+((z+157)/8.55)**2<1.3)height=Math.min(height,36.32);
        const lowered=Math.min(height,`)
 edit('else if(![\'teach3\',\'library\'].includes(b.id))',`else if(b.id==='gym')foundations.push(prism(outline,ground-9,9,true));
          else if(!['teach3','library'].includes(b.id))`)
 source=mediaPage(lookoutPage(diningPage(source)))
 const marker=/<script id="sculta-zone" type="application\/octet-stream">[^<]*<\/script>/
 if(!marker.test(source))throw Error('缺少 Sculta 嵌入点')
 return source.replace(marker,()=>'<script id="sculta-zone" type="application/octet-stream">'+payload+'</script>')
}

