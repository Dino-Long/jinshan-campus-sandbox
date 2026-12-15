// 汕头市金山中学 · 校门至第三教学楼  |  node jinshan.mjs
// 单位 m。水平 X,Z 和高程 Y 沿用项目沙盘。构件通过 Sculta 严格模式导出并按建筑、材质合批。
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {loadSculta} from 'sculta-3d'
import {school as campusBuildings} from './campus.mjs'
import {hillTrees} from './hillside.mjs'
import {fieldwork,photoPage,positionFloors,alignCampus} from './fieldwork.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// --campus 只打包全校沙盘需要替换的精细构件，排除独立沙盘的切片底座、地形和相邻楼宇。
const photos=process.argv.includes('--photos')
const campusMode=photos||process.argv.includes('--campus')
const ref=JSON.parse(readFileSync('../金山中学校园沙盘.html','utf8').split('<script id="campus-data" type="application/json">')[1].split('</script>')[0])
if(photos)alignCampus(ref)
const lib=ref.buildings.find(b=>b.id==='library'), t3=ref.buildings.find(b=>b.id==='teach3'), land=ref.landmarks
const engine=await loadSculta(), cache=new Map()
const {PI,sin,cos,hypot,max,min,abs,sqrt,atan2}=Math,T=PI*2, lerp=(a,b,t)=>a+(b-a)*t, clamp=(t,a=0,b=1)=>max(a,min(t,b)), ar=(n,f)=>Array.from({length:n},(_,i)=>f(i)), mix=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],unit=a=>mul(a,1/(hypot(...a)||1))
let seed=20261214
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const F=n=>(+n.toFixed(6)).toString(), pts=a=>'['+a.map(p=>'('+p.map(F).join(',')+')').join(',')+']'
function sc(code){
 if(cache.has(code))return cache.get(code)
 const s=engine.createSession()
 try{
  s.eval('units("m")\npart = '+code,{strict:true})
  const q=s.invariants('part')
  if(!q.watertight||q.non_manifold_edges||q.boundary_edges||q.nan_verts||!q.consistent_winding||q.degenerate_faces||!(q.volume>0))throw Error(JSON.stringify(q))
  const b=Buffer.from(s.exportSceneBytes('glb')),k=20+b.readUInt32LE(12), j=JSON.parse(b.subarray(20,k))
  function read(i){let a=j.accessors[i],v=j.bufferViews[a.bufferView],C=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];return new C(b.buffer,b.byteOffset+k+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))}
  let p=j.meshes[0].primitives[0],g={p:read(p.attributes.POSITION),n:read(p.attributes.NORMAL),i:read(p.indices)}
  cache.set(code,g);return g
 }catch(e){throw Error(code.slice(0,220)+'\n'+e)}finally{s.free()}
}
let group='',batches=new Map(),instances=0
const materialNames=['哑光','花岗岩','浅色面砖','玻璃','金属','绿植','铺地','沥青','水面','题字','树皮','红砖','球场','深色玻璃','挡墙','瓦面','桥灯','广场石板','风化花岗岩','球场面层']
const RGB=c=>[(c>>16&255),(c>>8&255),c&255], tint=(c,f)=>RGB(c).reduce((a,v)=>(a<<8)+clamp(Math.round(v*f),0,255),0)
if(photos)materialNames.push('篮板玻璃')
const mat=(id,c)=>id*16777216+(c&0xffffff)
function batch(c){
 let m=c>>>24,key=group+'_'+m
 if(!batches.has(key))batches.set(key,{name:group,m,p:[],n:[],i:[],c:[],uv:[]})
 return batches.get(key)
}
function vertex(b,p,n,col,uv){
 b.p.push(...p);b.n.push(...n);b.c.push(...col)
 if(uv)b.uv.push(...uv)
}
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
function solid(c,g,pos=[0,0,0],sx=1,sy=1,sz=1,a=X,d=Y,e=Z){
 if(typeof g==='string')g=sc(g)
 const b=batch(c),base=b.p.length/3,C=RGB(c)
 if(!(sx>0&&sy>0&&sz>0))throw Error('尺寸 '+[sx,sy,sz])
 for(let k=0;k<g.p.length;k+=3){
  let x=g.p[k]*sx,y=g.p[k+1]*sy,z=g.p[k+2]*sz,u=g.n[k]/sx,v=g.n[k+1]/sy,w=g.n[k+2]/sz,L=hypot(u,v,w)
  for(let l=0;l<3;l++){
   b.p.push(pos[l]+a[l]*x+d[l]*y+e[l]*z)
   b.n.push((a[l]*u+d[l]*v+e[l]*w)/L)
  }
  b.c.push(...C)
 }
 for(const i of g.i)b.i.push(i+base)
 instances++
}
const cube=sc('box(1,1,1)'), softBox=sc('box(1,1,1) | bevel(vertical,0.06,segs=3)')
function box(c,x,y,z,w,h,d,r=0,g=cube){solid(c,g,[x,y,z],w,h,d,[cos(r),0,sin(r)],Y,[-sin(r),0,cos(r)])}
function slab(c,x,z,w,d,y,h=.16,r=0){box(c,x,y-h/2,z,w,h,d,r)}
function cyl(c,x,y,z,r,h,n=16,rz=r){solid(c,'cyl(1,1,segs='+n+')',[x,y,z],r,h,rz)}
function ball(c,x,y,z,r,h=r,d=r,n=10){solid(c,'sphere(1,segs='+n+')',[x,y,z],r,h,d)}
function beam(c,a,b,w,h=w,round=0){
 const v=sub(b,a),len=hypot(...v),u=unit(v),side=unit(cross(u,abs(u[1])>.9999?Z:Y)),up=cross(side,u)
 if(round)solid(c,'cyl(1,1,segs='+round+')',mix(a,b,.5),w,len,h,up,u,mul(side,-1))
 else solid(c,cube,mix(a,b,.5),len,h,w,u,up,side)
}
function rod(c,a,b,r,n=8){beam(c,a,b,r,r,n)}
function path(c,p,w,h=w,round=0){for(let i=1;i<p.length;i++)beam(c,p[i-1],p[i],w,h,round)}
function arc(x,z,r,d,start,end,n,h){return ar(n+1,i=>{const a=lerp(start,end,i/n);return [x+r*sin(a),h,z+d*cos(a)]})}
function poly(c,P,y,h){solid(c,'extrude2d('+pts(P.map(([x,z])=>[x,-z]))+',0,1)',[0,y-h,0],1,h,1)}
function panel(c,P,z,d){solid(c,'extrude2d('+pts(P)+',0,1)',[0,0,z-d/2],1,d,1,X,Z,mul(Y,-1))}
function front(c,P,x,w){solid(c,'extrude2d('+pts(P)+',0,1)',[x+w/2,0,0],1,w,1,Z,mul(X,-1),mul(Y,-1))}
function band(c,x,z,r,d,th,a,A,y,h,n=32){
 let v=(r,d,lo,hi)=>arc(x,z,r,d,lo,hi,n,0).map(([x,_,z])=>[x,z])
 poly(c,[...v(r,d,a,A),...v(r-th,d-th,A,a)],y,h)
}
function ring(c,x,z,r,d,th,y,h,n=48){
 solid(c,'pipe(1,'+F(1-th/r)+',1,segs='+n+')',[x,y-h/2,z],r,h,d)
}
function quad(c,a,b,d,e,reverse=false,uv=null){
 const g=batch(c),i=g.p.length/3,n=unit(cross(sub(b,a),sub(d,a))),C=RGB(c)
 for(const [k,p] of [a,b,d,e].entries())vertex(g,p,n,C,uv?.[k])
 g.i.push(i,i+1,i+2,i,i+2,i+3)
 if(reverse)g.i.push(i+2,i+1,i,i+3,i+2,i)
}
// 字形图集使用本机字体生成，打包进 GLB，异机查看无需安装字体。
const labels=[]
function sign(words,c,x,y,z,w,h,ang=0,font='华文楷体'){
 const r=[cos(ang),0,sin(ang)],p=[x,y,z],at=(u,v)=>add(add(p,mul(r,u*w)),[0,h*v,0])
 labels.push({words,font,w,h,c,points:[at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5)],group})
}
function atlas(){
 let W=2048,H=2048,left=6,top=6,row=0
 for(const s of labels){
  let w=Math.min(2016,Math.round(s.words.length*100)),h=108
  if(left+w>W-6){left=6;top+=row+8;row=0}
  s.x=left;s.y=top;s.tw=w;s.th=h;row=max(row,h);left+=w+8
  if(top+h>=H)throw Error('atlas overflow')
  group=s.group;let l=s.x/W,r=(s.x+w)/W,t=top/H,b=(top+h)/H
  quad(mat(9,s.c),...s.points,false,[[l,b],[r,b],[r,t],[l,t]])
 }
 const ps=String.raw`$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Add-Type -AssemblyName System.Drawing
$b=New-Object System.Drawing.Bitmap 2048,2048
$g=[System.Drawing.Graphics]::FromImage($b)
$g.TextRenderingHint='AntiAliasGridFit'
$fmt=New-Object System.Drawing.StringFormat
$fmt.Alignment='Center'
$fmt.LineAlignment='Center'
$list=ConvertFrom-Json ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd())))
foreach($s in $list){
 $font=New-Object System.Drawing.Font ($s.font,86,[System.Drawing.FontStyle]::Regular,[System.Drawing.GraphicsUnit]::Pixel)
 $len=$s.words.Length
 for($i=0;$i -lt $len;$i++){
 $x=$s.x+($i+0.5)*$s.tw/$len
 $g.DrawString([string]$s.words[$i],$font,[System.Drawing.Brushes]::White,[float]$x,[float]($s.y+54),$fmt)
 }
 $font.Dispose()
}
$ms=New-Object System.IO.MemoryStream
$b.Save($ms,[System.Drawing.Imaging.ImageFormat]::Png)
[Console]::Write([Convert]::ToBase64String($ms.ToArray()))
$g.Dispose()
$b.Dispose()`
 return Buffer.from(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{input:Buffer.from(JSON.stringify(labels)).toString('base64'),windowsHide:true,maxBuffer:4e6}).toString(),'base64')
}
const stone=mat(1,0xd4c7b6),white=mat(1,0xf1e9db),shale=mat(1,0x9b9489),tile=mat(2,0xf5eee2),rim=mat(0,0xfff7e6),silver=mat(4,0x9ca9ab),steel=mat(4,0x48545b),glass=mat(13,0x354856),dark=0x293335,gold=mat(4,0xeeb757),green=mat(5,0x477439),grass=mat(5,0x739447),pave=mat(6,0xc7bbab),rock=mat(14,0xa59b8a),earth=mat(1,0xb7afa0),red=0xc52c28
function fence(p,h=.98,step=1.65,c=silver,bars=3){
 for(let k=1;k<p.length;k++){
  let a=p[k-1],b=p[k],n=Math.ceil(hypot(...sub(a,b))/step)
  for(let i=k===1?0:1;i<=n;i++){let q=mix(a,b,i/n);beam(c,q,add(q,[0,h,0]),.055)}
  for(let j=0;j<bars;j++)beam(c,add(a,[0,h-j*.24,0]),add(b,[0,h-j*.24,0]),.055)
 }
}
function lamp(x,y,z){
 cyl(steel,x,y+1.62,z,.061,3.24,10);cyl(steel,x,y+.38,z,.12,.76,10)
 for(let j=0;j<5;j++){let a=T*j/4,R=j===4?0:.57,p=[x+R*cos(a),y+(j===4?3.74:3.24),z+R*sin(a)]
 rod(steel,[x,y+2.64,z],p,.036);ball(0xffedba,...p,.175)}
}

const [gx,gz]=land.gate.location, gy=land.gate.ground,ly=lib.ground,sy=t3.ground,py=land.stairs.base
const roadZ=x=>gz+11*clamp((x-gx)/(57-gx)),roadY=x=>lerp(gy,py,clamp((x-8)/49))
const veg=[],palms=[],hedges=[]
function gate(){
 group='01 校门 · 石阶与门楼'
 slab(mat(7,0x626568),-10.5,65,12.2,70,24.9,4)
 slab(pave,5,69,6,22,gy,7.2)
 for(let j=0;j<16;j++){
  let x=-4.4+.4*(j+.5),y=24.9+.2*(j+1)
  slab(stone,x,69,.401,10.8,y,y-21);slab(white,x-.17,69,.07,10.8,y+.009,.045)
 }
 for(const s of [-1,1]){
  let a=gz+s*5.52
  beam(stone,[-4.45,25.2,a],[2,28.4,a],.37,.4)
  for(const [x,y] of [[-4.38,24.9],[2,28.1]]){
   box(stone,x,y+.31,a,.58,.62,.58);ball(white,x,y+.8,a,.27)
  }
  for(let j=0;j<10;j++)slab(0xe9ded2,-15.8+j*1.15,69+s*8,.53,3.6,24.92,.02)
  for(let j=0;j<3;j++)ball(stone,2.2,gy+.34,gz+s*(2.9+j*1.15),.36,.36,.36,14)
  const z=gz+s*5.7,x=gx,c=mat(1,0xd9b8a5),orange=mat(15,0xd88632),ochre=mat(15,0xf5ab4e)
  box(c,x,gy+1.83,z,2.12,3.66,2.12,0,softBox);box(c,x,gy+3.5,z,2.56,.31,2.56,0,softBox)
  for(let h of [1.52,2.27])box(mat(4,0x524238),x-1.075,gy+h,z,.05,.65,1.18)
  for(let [h,words] of [[2.34,s===1?'广东省':'汕头市金山中学'],[2.1,s===1?'汕头金山中学':''],[1.54,s===1?'全国文明校园':'广东省一级学校']])if(words)sign(words,0xffdb86,x-1.11,gy+h,z,words.length*.165,.23,PI/2)
  for(let k of [-.34,.34]){
   ball(0xf6edce,x-1.21,gy+2.99,z+k,.18,.21,.18);box(steel,x-1.16,gy+2.78,z+k,.25,.08,.27)
  }
  const profile=[[0,2.15],[.13,2.17],[.22,1.57],[.45,.91],[.86,.23],[.93,.14]]
  let roof='loft(['+profile.map(([y,r])=>'('+y+','+pts([[-r,-r],[r,-r],[r,r],[-r,r]])+')').join(',')+'],segs=16)'
  solid(orange,roof,[x,gy+3.59,z])
  box(rim,x,gy+3.59,z,4.27,.16,4.27)
  for(let k=0;k<4;k++){
   const a=k*PI/2
   let at=(u,y,v)=>[x+u*cos(a)-v*sin(a),gy+3.59+y,z+u*sin(a)+v*cos(a)]
   for(let j=-12;j<=12;j++){
    let f=j/12
    const p=profile.slice(1).map(([y,r])=>at(f*r,y+.025,r))
    path(j%3===0?orange:ochre,p,.049,.049,6);ball(ochre,...p[0],.063,.067,.063,6)
   }
   let corner=[at(.1,.94,.1),at(.99,.51,.99),at(1.8,.27,1.8),at(2.12,.28,2.12),at(2.23,.5,2.23)]
   path(ochre,corner,.095,.095,8)
   for(let j=-9;j<=9;j++)beam(orange,at(j*.21,.105,2.13),at(j*.21,.117+.24*(j/9)**4,2.13),.15,.1)
  }
  cyl(orange,x,gy+4.59,z,.19,.23);ball(ochre,x,gy+4.87,z,.236)
  box(c,x-1.58,gy+.32,z+s*.3,1.12,.54,2.35,0,softBox)
  for(let k=0;k<8;k++)hedges.push([x-1.55,gy+.76,z+s*.3-1+k*.28,.32,.31])
  for(let j=0;j<7;j++){
   let v=z-s*(1.15+.215*j)
   for(let t of [-1,1])rod(silver,[x,gy+.13,v],[x,gy+1.34,v+t*.22],.034,6)
   cyl(silver,x,gy+.72,v,.046,1.44,6)
  }
  box(steel,x,gy+.68,z-s*2.62,.45,1.36,.31)
  for(let i=0;i<7;i++){
   let u=z+s*(2.6+3*i)
   box(c,x,gy+.4,u,.4,.84,3.01)
   box(tile,x,gy+1.43,u+s*1.36,.46,1.36,.27)
   for(let j=-4;j<4;j++)cyl(0x8e4e25,x,gy+1.36,u+j*.315,.065,1.19,8)
   for(let t of [-1,1])beam(orange,[x+t*.52,gy+1.88,u],[x,gy+2.19,u],3.01,.11)
   rod(ochre,[x,gy+2.21,u-1.5],[x,gy+2.21,u+1.5],.075)
  }
 }
 group='02 林荫坡道'
 for(const [u,v] of [[8,57]]){
  function ribbon(l,r,off,c){
   const a=(x,t)=>[x,roadY(x)+off,roadZ(x)+t]
   quad(c,a(u,l),a(u,r),a(v,r),a(v,l))
  }
  ribbon(-4.3,4.3,0,mat(7,0x4c5054))
  for(let s of [-1,1]){
   ribbon(s*4.46-.16,s*4.46+.16,.075,white)
   ribbon(s*7.21-2.59,s*7.21+2.59,.052,grass)
   let a=[u,roadY(u),roadZ(u)+4.34*s],b=[v,roadY(v),roadZ(v)+4.34*s]
   beam(stone,a,b,.16,.15)
  }
  for(let s of [-1,1])quad(earth,[u,21,roadZ(u)+9.8*s],[u,roadY(u)+.05,roadZ(u)+9.8*s],[v,roadY(v)+.05,roadZ(v)+9.8*s],[v,21,roadZ(v)+9.8*s],true)
  for(let x=u+.7;x<v-1.7;x+=4.2){
   let p=(x,a)=>[x,roadY(x)+.024,roadZ(x)+a]
   quad(0xf1c55b,p(x,-.085),p(x,.085),p(x+1.96,.085),p(x+1.96,-.085))
  }
 }
 for(let i=0;i<10;i++){
  let x=10+i*4.86;palms.push([x,roadY(x),roadZ(x)+6.55,10+rnd()*3.5])
  if(i%2===0&&i!==2&&i!==4)veg.push([x+1,roadY(x+1),roadZ(x+1)-5.86,7.41+rnd()*1.67,2.77])
 }
 for(let s of [-1,1]){
  const z=69+s*14.5
  panel(grass,[[-4.46,21],[3.72,21],[3.72,28.04],[1.72,28.04],[-4.46,25.17]],z,17.85)
  slab(grass,5,z,2.8,17.85,28.02,7.1)
  veg.push([.52,27.23,69+8*s,14.92,6.33],[3,27.8,69+17*s,11.8,5])
  for(let i=0;i<18;i++)hedges.push([-4.46,25.14,69+s*(6+i*.88),.61,.53])
 }
 ball(mat(1,0x8f8373),-4.52,25.76,54.8,1.8,1.76,3.35)
 sign('中金东广',0xf6d085,-6.36,26.33,54.8,3.19,.69,PI/2,'华文行楷')
}
function windows(a,b,y,h,num,frames=3,col=glass){
 const v=unit(sub(b,a)),ang=atan2(v[2],v[0]),L=hypot(...sub(b,a))/num
 for(let j=0;j<num;j++){
  let p=mix(a,b,(j+.5)/num),len=L*.82,x=p[0],z=p[2]
  function put(c,u,k,w,r,t){box(c,x+u*v[0],y+k,z+u*v[2],w,r,t,ang)}
  put(col,0,0,len,h,.085)
  for(let l=0;l<=frames;l++)put(silver,len*(l/frames-.5),0,.047,h,.119)
  for(let l of [-.5,.23,.5])put(l===.23?silver:rim,0,h*l,len+.08,.063,l===.23?.115:.18)
 }
}
function library(){
 group='03 图书馆 · 弧拱与阅览楼'
 const [x,z,R]=lib.tower,y=ly
 const body=[[6,30.9],[12,39],[13.8,42],[36,42],[42,47],[47,46],[50.3,37],[51.8,28.6],[50.3,18.6],[54,15.7],[47.6,2.35],[41.86,-2.19],[38.3,-3.67],[19.2,17.38],[16.24,15.83],[10.98,22.03],[13.5,24.11]]
 let H=lib.floorHeight.reduce((a,b)=>a+b)
 poly(rock,body,y,8)
 for(let i=0,h=0;i<3;h+=lib.floorHeight[i++]){
  let f=lib.floorHeight[i]
  poly(tile,body,y+h+f,f);poly(white,body,y+h+f+.02,.23)
  for(let j=0;j<body.length;j++){
   let [a,b]=body[j],[u,v]=body[(j+1)%body.length],n=Math.floor(hypot(u-a,v-b)/3)
   if(photos&&j>=4&&j<=6){
    const pt=(t,H,r)=>[lerp(a,u,t)+(b-v)*r/hypot(u-a,v-b),H,lerp(b,v,t)+(u-a)*r/hypot(u-a,v-b)]
    const strip=(c,H,r,w,d)=>beam(c,pt(0,H,r),pt(1,H,r),w,d)
    strip(glass,y+h+f*.52,.055,.09,f*.61)
    for(let k=0;k<=n*4;k++)beam(white,pt(k/(n*4),y+h+.13,.126),pt(k/(n*4),y+h+f,.126),k%4?.048:.21)
    for(const t of [.21,.69,.83])strip(white,y+h+t*f,.128,.072,.062)
    strip(tile,y+h+f,.1,.48,.24)
   }else if(n>0)windows([a,0,b],[u,0,v],y+h+f*.52,f*.51,n,3)
  }
  slab(white,23,44,25,4,y+h+.08,.27)
  for(let a=10.5;a<35;a+=4.1)box(tile,a,y+h+f/2,45.3,.29,f,.32)
  if(i!==0){box(tile,22.9,y+h+.46,45.77,25,.86,.2);fence([[10.4,y+h+.08,45.78],[35.3,y+h+.08,45.78]],1.08,2,steel,1)}
 }
 poly(mat(1,0xc5bfb4),body,y+H+.15,.15)
 for(let j=0;j<9;j++){
  let x=20.26+j*3.14
  slab(shale,x,28.5,.064,17.57,y+H+.191,.063)
 }
 for(let j=0;j<6;j++)slab(stone,32.84,19.8+j*3.46,25.16,.083,y+H+.21,.083)
 for(let j=0;j<body.length;j++){
  const a=body[j],b=body[(j+1)%body.length]
  beam(tile,[a[0],y+H+.45,a[1]],[b[0],y+H+.45,b[1]],.23,.7)
 }
 // 贯穿西侧的两道弧肋、挑空连廊与屋顶天窗
 for(let z of [37.7,45.8]){
  const line=(r,rev)=>ar(25,i=>{let a=(rev?24-i:i)/24*PI/2;return [19-r*cos(a),y+r*sin(a)]})
  panel(tile,[...line(15,false),...line(14.08,true)],z,.84)
  path(white,line(15.03,false).map(([x,h])=>[x,h,z]),.93,.092)
 }
 for(let j=0;j<=17;j++){
  let a=j/17*PI/2
  beam(silver,[19-14.63*cos(a),y+14.63*sin(a),37.7],[19-14.63*cos(a),y+14.63*sin(a),45.8],.075,.13)
  if(j<17){
   let p=(k,z)=>[19-14.57*cos(k/17*PI/2),y+14.57*sin(k/17*PI/2),z]
   quad(mat(13,0x628189),p(j,37.7),p(j,45.8),p(j+1,45.8),p(j+1,37.7),true)
  }
 }
 box(tile,32,y+H/2,46,26,H,10)
 for(let j=0;j<11;j++){
  const v=19+j*2.57
  box(tile,v,y+12.96,50.8,.24,3.3,.26);box(white,v,y+14.41,45,.2,.25,11.8)
 }
 slab(tile,31.85,50.96,26.15,.72,y+15,.67)
 slab(tile,19,48.26,.62,5.41,y+15,.67)
 slab(tile,19,45.83,.57,.55,y+14.66,3.13)
 slab(mat(13,0x809f9e),31.8,45.4,25.4,10.6,y+14.42,.13)
 for(let j=0;j<2;j++)windows([19,0,51],[40.4,0,51],y+2.12+4.1*j,1.67,5)
 windows([18,0,51],[42,0,51],y+8.28,1.98,1,21)
 for(let k=0;k<4;k++)box(white,30,y+7.6+k*.51,51.17,20.9,.077,.28)
 sign('培养德智体美劳全面发展的社会主义建设者和接班人',0xb52728,29.31,y+10.4,51.07,19.96,.995,0,'黑体')
 group='03 图书馆 · 圆塔'
 cyl(tile,x,y+7.26,z,R,14.52,80)
 for(let k=0;k<3;k++){
  let h=y+2.8+4.28*k
  cyl(glass,x,h,z,R+.031,.72,80)
  for(let j=0;j<36;j++){let a=j*T/36;box(rim,x+R*sin(a),h,z+R*cos(a),.061,.76,.135,-a)}
  for(let t of [-1,1])cyl(white,x,h+.38*t,z,R+.065,.064,80)
 }
 cyl(tile,x,y+14.69,z,R+.27,.65,80);cyl(white,x,y+15.03,z,R+.32,.075,80)
 if(photos){
  fence(arc(x,z,R+.07,R+.07,0,T,48,y+15.04),.37,1.5,steel,2)
  box(glass,50.21,y+1.19,51,.13,2.38,2.12)
  for(const v of [-1,0,1])box(rim,50.31,y+1.18,51+v,.073,2.37,.06)
  box(mat(13,0x629aaa),51.08,y+2.63,51,2.22,.08,3.14)
  for(const v of [-1.52,0,1.52]){
   beam(steel,[50,y+2.58,51+v],[52.2,y+2.58,51+v],.082)
   rod(steel,[50,y+3.42,51+v],[52,y+2.66,51+v],.024)
  }
 }
 box(tile,40.94,y+6.46,52.34,2.8,12.92,6.6,0,softBox)
 for(let j=0;j<3;j++)sign('圖書館'[j],0x25272a,40.89,y+9.97-j*2.55,55.695,2.45,2.57,0,'华文楷体')
 group='03 图书馆 · 翡翠玻璃门厅'
 const [ax,,rad]=lib.entrance,az=49.45,A=1.33
 let point=(a,r,h)=>[ax+r*sin(a),y+h,az+r*cos(a)]
 for(let j=0;j<22;j++){
  let a=lerp(-A,A,j/22),b=lerp(-A,A,(j+1)/22)
  beam(mat(13,0x477072),point(a,7,.0+1.85),point(b,7,1.85),.096,3.7)
  cyl(silver,...point(a,7.06,1.87),.051,3.74,8)
  if(j%4===1)cyl(tile,...point(a,8.02,1.87),.24,3.74,18)
 }
 band(tile,ax,az,9,9,6.81,-A,A,y+4.43,.98)
 for(let h of [4.5,4.9,5.32])path(silver,arc(ax,az,8.93,8.93,-A,A,30,y+h),.081,.072)
 for(let j=0;j<=15;j++)cyl(white,...point(lerp(-A,A,j/15),8.93,4.88),.072,.91,8)
 for(let j=0;j<16;j++){
  let a=lerp(-A,A,j/16),b=lerp(-A,A,(j+1)/16)
  const p=(a,k)=>point(a,8.38-1.95*k,4.42+4.07*k)
  for(let k=0;k<4;k++){
   let u=k/4,v=u+.25
   quad(mat(3,tint(0x087f6e,.91+.15*rnd())),p(a,u),p(b,u),p(b,v),p(a,v),true)
  }
  beam(steel,p(a,0),p(a,1),.059,.082)
 }
 for(let j=0;j<=4;j++){
  let k=j/4,r=8.38-1.95*k
  path(j===4?white:steel,arc(ax,az,r,r,-A,A,16,y+4.42+4.07*k),j===4?.22:.068,j===4?.14:.053)
 }
 band(mat(3,0x418677),ax,az,6.45,6.45,5.51,-A,A,y+8.49,.11)
 for(let a of [-.18,0,.18])cyl(rim,...point(a,7.12,1.71),.055,3.42,8)
 for(let s of [-1,1]){
  let a=s*.09
  beam(rim,point(0,7.14,2.66),point(a*2,7.14,2.66),.11,.115)
  beam(rim,point(0,7.14,.32),point(a*2,7.14,.32),.11,.105)
  rod(silver,point(a*.42,7.2,1.13),point(a*.42,7.2,1.81),.035)
 }
 for(let i=0;i<20;i++){
  let a=lerp(-1.3,1.3,i/20),b=a+.13
  beam(silver,point(a,7.09,3.04),point(b,7.09,3.04),.078,.09)
 }
 for(let k=0;k<3;k++)slab(white,ax,56.61+.33*k,4.29,.35,y+.24-.08*k,.24-.08*k)
}
gate();library()

// 第三教学楼。首层架空，内侧走廊有独立的栏板、进深、门窗与雨篷。
function school(){
 const y=sy,lev=[0]
 for(const f of t3.floorHeight)lev.push(lev.at(-1)+f)
 for(let [i,wing] of t3.details.wings.entries()){
  const [x,z,w,d]=wing.body,s=i===0?1:-1,n=i===0?4:5,frontX=x-w/2,inner=z+s*d/2,outer=z-s*d/2,top=y+lev[n]
  group='04 第三教学楼 · '+(i===0?'四层翼楼':'五层翼楼')
  slab(rock,x,z,w,d,y,y-33)
  for(let k=0;k<n;k++){
   let h=y+lev[k],f=lev[k+1]-lev[k]
   const open=k===0?13.4:0
   box(stone,x+open/2,h+f/2,z-.92*s,w-open,f,d-1.87)
   slab(white,x,z,w+.12,d+.17,h+f,.29)
   windows([frontX+open,0,outer],[frontX+w,0,outer],h+f*.51,f*.54,Math.round((w-open)/3.6))
   windows([frontX+open,0,inner-1.855*s],[frontX+w,0,inner-1.855*s],h+f*.52,f*.58,Math.round((w-open)/3.35),4)
   windows([frontX+w,0,outer],[frontX+w,0,inner],h+f*.53,f*.56,3)
   for(let j=0;j<5;j++){
    let v=frontX+.32+3.37*j
    box(white,v,h+f/2,inner-s*.08,.44,f,.52)
    if(!k)for(let l of [0,.5])box(stone,v,h+f/2,outer+s*(.5+l*d),.63,f,.63)
   }
   if(!k)continue
   box(white,frontX+7,h+.43,inner,14.1,.87,.24)
   box(shale,frontX+7,h+.88,inner,14.13,.07,.34)
   fence([[frontX,y+lev[k]+.9,inner],[frontX+14,y+lev[k]+.9,inner]],.22,1.69,steel,1)
   for(let j=0;j<2;j++){
    const v=z+(j?1:-1)*(d/2-1.05)
    for(let l=0;l<7;l++)box(mat(1,tint(0xdfd5c5,.93+rnd()*.1)),frontX-.19,h+f*(l+.5)/7,v,.49,f/7-.024,1.84)
   }
   box(white,frontX-.041,h+f*.5,z,.19,f,d-2.93)
   for(let j=0;j<6;j++)box(stone,frontX-.15,h+(j+.5)*f/6,z,.031,.015,d-3.64)
   box(stone,frontX-.12,h, z,.39,.15,d+.07)
  }
  const [cx,cz,rw,rd]=wing.roof
  slab(white,cx,cz,rw,rd,top+.26,.37);slab(shale,cx,cz,rw-.38,rd-.37,top+.34,.087)
  for(let side of [-1,1]){
   box(stone,x,top+.65,z+side*d/2,w,.72,.24)
   box(white,x,top+1.04,z+side*d/2,w+.25,.12,.51)
   box(tile,x+side*w/2,top+.63,z,.26,.73,d)
  }
  for(let j=0;j<=14;j++)box(white,frontX-.24,top+.65,z-d*.5+j*d/14,.34,.75,.22)
  box(white,frontX-.16,top+1.06,z,.73,.18,d+.72)
  box(shale,x+5,top+.39,z,17,.13,4.6)
  for(let j=0;j<8;j++){
   box(stone,x+1+j*1.85,top+.76,z-1,1.55,.69,1.1)
   cyl(steel,x+1+j*1.85,top+1.12,z-1,.39,.062,12)
  }
  if(!i)sign('第三教学楼',0x282722,frontX-.19,y+3.97,z+2.04,3.56,.56,PI/2,'黑体')
 }
 group='04 第三教学楼 · 弧形连廊'
 const A=t3.details.arcade,at=(u,off,h)=>[A.baseX+sin(u*PI)*A.bow+off,y+h,A.startZ+A.depth*u],back=A.backX
 const edge=(r=0)=>ar(33,j=>at(j/32,r,0)).map(([x,_,z])=>[x,z])
 const bridge=r=>[...edge(r),[back,95],[back,65]]
 const ribbon=(r,R,y0,h,c)=>poly(c,[...edge(r),...edge(R).reverse()],y+y0,h)
 poly(rock,bridge(0),y,10)
 box(stone,back-4,y+lev[4]/2,80,8,lev[4],30)
 for(let k=0;k<4;k++){
  let h=lev[k],f=lev[k+1]-h
  windows([back,0,65],[back,0,95],y+h+.54*f,.5*f,9,4)
  if(!k)continue
  poly(stone,bridge(2.5),y+h+f-.16,f-.16)
  poly(white,bridge(-.12),y+h+f,.26)
  ribbon(-.08,.31,h+.97,.97,white)
  ribbon(-.17,.38,h+1.01,.082,shale)
  for(let j=0;j<7;j++){
   let l=.092+j*.816/7,r=l+.816/7
   let place=(c,a,w,d,v)=>beam(c,at(l,a,h+v),at(r,a,h+v),w,d)
   place(glass,2.4,.42,1.97,1.61)
   for(let m=0;m<=4;m++)box(silver,...at(lerp(l,r,m/4),2.14,h+1.63),.24,1.94,.062)
   place(silver,2.12,.23,.054,2.11)
   place(stone,.19,.48,.16,f-.55)
   place(steel,.025,.095,.074,1.21)
   place(mat(0,0x9eaaa4),-.28,.84,.107,f-.79)
   place(white,-.68,.088,.15,f-.85)
   box(white,...at(l,.22,h+f/2+.51),.53,f-1.02,.34)
  }
  for(let j of [0,.95])box(white,...at(j+.025,.85,h+f/2),3.25,f,2.99)
 }
 poly(white,bridge(-.34),y+lev[4]+.16,.38)
 poly(shale,bridge(.05),y+lev[4]+.24,.08)
 ribbon(-.13,.25,lev[4]+.85,.69,white)
 ribbon(-.26,.38,lev[4]+.91,.11,stone)
 for(let j=0;j<12;j++)fence([at(j/12,.22,lev[4]+.87),at((j+1)/12,.22,lev[4]+.87)],.53,2.1,silver,2)
 for(let h of [lev[3],lev[2]])ribbon(-.137,.06,h+.941,.798,white)
 const motto='严谨朴实勤奋进取'
 for(let j=0;j<8;j++){
  let u=.5+(j-3.5)*.039+(Math.floor(j/2)-1.5)*.034
  sign(motto[j],0x2c343c,...at(u,-.192,lev[3]+.49),.88,.89,PI/2-atan2(PI*A.bow*cos(PI*u),30),'黑体')
 }
 for(let j=0;j<18;j++)beam(red,at(.3+j/45,-.175,lev[2]+.49),at(.3+(j+1)/45,-.175,lev[2]+.49),.086,.94)
 const banner='为可能，尽可能，最可能'
 for(let j=0;j<banner.length;j++){
  let u=.5+(j-5)*.03455
  sign(banner[j],0xffdf77,...at(u,-.257,lev[2]+.5),.96,.918,PI/2-atan2(PI*A.bow*cos(PI*u),30),'华文行楷')
 }
 group='04 第三教学楼 · 门廊'
 // 外挑平台与六根凿面门柱
 slab(white,125.32,80,13.13,27.83,y+lev[1],.56)
 for(let j=0;j<6;j++){
  const z=69.7+j*4.12
  box(stone,120,y+2.02,z,1.03,4.04,.91)
  for(let k=-1;k<=1;k++)box(white,119.47,y+2.02,z+.29*k,.13,4.04,.218)
  for(let k=1;k<=5;k++)box(shale,119.4,y+.68*k,z,.017,.018,.81)
 }
 box(stone,129.86,y+2.18,80,4.9,4.36,29.95)
 sign('传承文明　开拓共进',0x872d28,127.39,y+2.3,80,11.7,.87,PI/2,'华文行楷')
 for(let j=0;j<5;j++)slab(stone,119.07+j*.42,80,.425,22.78,y+.119*(j+1),.119*(j+1))
 slab(white,124.19,80,6.89,22.78,y+.59,.59)
 for(let s of [-1,1]){
  for(let k=0;k<22;k++)slab(stone,123.94,80+s*(6.61+.322*k),4.45,.327,y+.59+(k+1)*(lev[1]-.59)/22,.59+(k+1)*(lev[1]-.59)/22)
  fence([[121.79,y+.74,80+6.48*s],[121.79,y+4.45,80+13.43*s]],.94,.55,steel,2)
 }
 for(let z of [69.58,90.42])lamp(112.33,y,z)
}
function sail(){
 group='05 扬帆 · 雕塑与水池'
 let [x,z]=land.sail.location,y=sy
 cyl(mat(8,0x367e7a),x,y+.12,z,4.29,.21,80,6.31)
 ring(white,x,z,4.47,6.56,.27,y+.41,.42,80)
 ring(shale,x,z,4.5,6.6,.15,y+.23,.11,80)
 box(mat(1,0x673e36),x,y+.52,z,2.35,.84,4.19)
 box(mat(1,0x8c5145),x,y+1.04,z,1.99,.77,3.66)
 sign('扬帆',0xffdc81,x-1.002,y+1.05,z,1.67,.61,PI/2,'华文行楷')
 function blade(points,depth){
  let loops=points.map(([u,v,k,r])=>'('+k+','+pts(ar(12,i=>[u+depth*r*cos(i*T/12),-v+r*sin(i*T/12)]))+')')
  solid(mat(4,0xece7da),'loft(['+loops.join(',')+'],segs=12)',[x,y+1.38,z])
 }
 blade([[0,-.88,0,.35],[0,-.2,1.8,.21],[0,.07,3.21,.15],[0,.09,5.32,.032]],.82)
 blade([[.1,.02,0,.35],[.1,.57,2,.26],[.1,.69,4.2,.172],[.1,.61,5.08,.14],[.1,.46,5.86,.11],[.1,.08,6.81,.019]],.82)
 blade([[-.36,.43,0,.66],[-.63,.75,.43,.48],[-.66,1.35,.94,.28],[-.4,1.68,1.39,.19],[-.18,1.73,1.68,.18],[0,1.63,1.91,.16],[.19,1.46,2.13,.169],[.29,1.18,2.32,.159],[.4,.36,2.63,.19],[.25,-1.53,2.97,.049]],1.24)
 blade([[.24,-.41,.025,1.29],[.13,-.81,.29,.88],[0,-1.57,.68,.065]],.34)
 rod(gold,[x+.1,y+7.62,z+.38],[x+.1,y+7.62,z+.81],.04);ball(gold,x+.1,y+7.61,z+.79,.29,.29,.29,20);ball(gold,x+.25,y+4.47,z-1.49,.155)
 if(!photos)for(let i=0;i<108;i++){
  let a=T*i/108,u=x+4.75*cos(a),v=z+6.82*sin(a)
  cyl(0x994a39,u,y+.11,v,.124,.22,6)
  ball(mat(5,0x396428),u,y+.24,v,.177,.123,.177,6)
  ball(tint(0xe5222b,.83+.32*rnd()),u,y+.34,v,.169,.127,.153,6)
 }
}
school();sail()

function site(){
 if(!campusMode){
 group='06 场地 · 山地基座'
 const road=mat(7,0x5b605f)
 slab(mat(1,0x625e55),77,54,187,132,21,1.3)
 slab(grass,77.1,54.1,186.8,131.8,24.72,3.72)
 slab(mat(11,0xb68168),23.24,26.9,37.1,71,28.04,5.1)
 slab(grass,0,13.33,9.74,47.13,27.77,5)
 slab(grass,107.9,14.5,125,49,35,12)
 slab(grass,27.8,111.54,64,16.54,32,9)
 slab(grass,30.1,98.21,57.5,11.19,28,5.9)
 slab(grass,134.93,78.88,71.8,82.18,41.5,18)
 slab(grass,84,103.68,48.1,32,35.95,12)
 slab(grass,158.36,81.4,21.79,73.34,43.86,8.25)
 slab(grass,132,111.3,55.8,14.2,43.7,7.7)
 slab(grass,127.43,44.7,51.44,13.42,43.23,10)
 slab(grass,133,23.3,72,36.1,43.32,10)
 // 与主路同坡，外沿向林地收坡，裙边独立连续。
 for(const [a,b] of [[6.3,8],[8,57]]){
  let v=(x,k)=>[x,roadY(x)+.047+.28*k,roadZ(x)+9.79+12.3*k]
  let u=x=>[x,32,105.7]
  quad(grass,v(a,0),v(a,1),v(b,1),v(b,0))
  quad(grass,v(a,1),u(a),u(b),v(b,1))
  for(let x of [a,b])quad(grass,v(x,1),[x,24.7,roadZ(x)+22.09],[x,24.7,roadZ(x)+9.79],v(x,0),true)
 }
 for(let i=0;i<8;i++)veg.push([6+i*5.8,31.95,108+3.7*sin(i*3.76),6.84+rnd()*3,3.4+rnd()*1.6])
 for(let i=0;i<5;i++)veg.push([58+i*9.2,35.86,115.5+1.9*cos(i*2.11),7.66+rnd()*4.2,3.6+rnd()*2.21])
 for(let i=0;i<17;i++)veg.push([114+i*3.08,43.31,15+rnd()*25,8+rnd()*8,5+rnd()*3])
 for(let i=0;i<13;i++)veg.push([161+rnd()*6,43.78,47+i*5.24,7+rnd()*6,3.2+rnd()*2.8])
 if(!photos)for(let i=0;i<9;i++)veg.push([104+6.86*i,43.65,112+rnd()*4.4,8+rnd()*6,4+rnd()*2.8])
 for(let i=0;i<12;i++)veg.push([10+i*4,roadY(10+i*4),roadZ(10+i*4)+14+rnd()*5,9+rnd()*3,3.4+rnd()*2.6])
 for(let i=0;i<10;i++)veg.push([14+i*4.43,28,-4.8+rnd()*4.2,9+rnd()*4,4+rnd()*2])
 for(let i=0;i<10;i++)palms.push([2,27.63,4+i*4.6,10+rnd()*3])
 }
 group='06 场地 · 饶园与图书馆前庭'
 if(!campusMode){
 // 入口平台架空，侧边曲线绕至支路。
 poly(rock,[[4,30],[19,15],[39,-4],[55,6],[55,67.1],[36,65.3],[12,59],[4,48]],ly,7.8)
 cyl(stone,22,ly-.32,51,15.7,.64,60,10.52)
 for(let x=9;x<=30;x+=4.6)cyl(stone,x,30.96,54.4,.42,5.5,12)
 let pathA=arc(22,51,15.62,10.42,-1.95,.395,28,ly)
 fence(pathA,1.14,1.8,white,3)
 }
 if(!photos){
 slab(mat(11,0x97654f),41.9,60.25,24.5,9.97,ly+.021,.103)
 for(let j=0;j<7;j++)slab(white,29.99+j*3.97,60.25,.19,10.01,ly+.036,.056)
 for(let j=0;j<4;j++)slab(white,42,55.35+3.26*j,24.41,.19,ly+.039,.054)
 for(let x of [33.9,50.8]){
  slab(stone,x,63.6,6.52,2.9,ly+.4,.45)
  slab(green,x,63.6,6.37,2.77,ly+.69,.35)
  for(let i=0;i<9;i++)hedges.push([x-2.73+i*.69,ly+.8,63.7,.59,.43])
 }
 }
 const [sx,sz]=land.gardens[0].location
 slab(shale,sx,sz,3.9,2.58,ly+.27,.27)
 slab(photos?shale:white,sx,sz,3.54,2.26,ly+.4,.21)
 // 饶园坐像为概括体量
 let c=mat(1,0xd5d1c7)
 const baseStone=ar(10,i=>[1.15*cos(i*T/10)*(1+.136*cos(i*4)),.65*sin(i*T/10)])
 solid(c,'loft([(0,'+pts(baseStone)+'),(.58,'+pts(baseStone.map(([x,z])=>[x*.94,z*1.07]))+'),(.92,'+pts(baseStone.map(([x,z])=>[x*.75+.14,z*.64]))+')],segs=10)',[sx,ly+.38,sz-.18])
 let cp=(x,y,z)=>[sx+x,ly+y,sz+z]
 solid(c,'cone(.37,.283,.69,segs=10)',cp(.08,1.602,-.13),1,1,.77)
 ball(c,...cp(.08,1.892,-.138),.336,.136,.213)
 cyl(c,...cp(.08,2.008,-.11),.104,.17,10)
 ball(c,...cp(.067,2.187,-.059),.173,.218,.176,14)
 ball(c,...cp(.064,2.307,-.103),.181,.129,.169,14)
 ball(c,...cp(.034,2.165,.108),.033,.041,.049)
 for(let s of [-1,1]){
  const k=cp(.081+s*.33,1.614,.073),w=cp(.05+s*.192,1.669,.335)
  rod(c,cp(.08+s*.217,1.92,-.109),k,.104,10)
  rod(c,k,w,.091,10);ball(c,...w,.078,.064,.098)
  const knee=cp(-.038+s*.097,1.313+s*.125,.487),foot=cp(-.28+s*.159,.814+s*.124,.806)
  rod(c,cp(.11+s*.141,1.264,-.124),knee,.147,10);ball(c,...knee,.143)
  rod(c,knee,foot,.118,10);ball(c,...foot,.108,.089,.198)
  beam(white,cp(.024,1.647,.378),cp(.038+s*.237,1.732,.397),.154,.047)
 }
 for(let j=0;j<5;j++)box(white,...cp(-.659+.014*j,1.243+j*.068,-.13),.42,.061,.44,.037*j)
 if(!photos){
 for(let i=0;i<3;i++){
  const v=39.7+i*4.7
  box(0x764737,v,ly+1.31,65.43,4.61,1.88,.198)
  box(0xac8662,v,ly+2.27,65.43,4.85,.1,.45)
  for(let k of [-1,1])box(0x80442a,v+2.19*k,ly+1.16,65.43,.22,2.32,.27)
  for(let k=0;k<3;k++)box(0xdbc6a2,v+1.3*(k-1),ly+1.42,65.32,1.21,1.19,.045)
 }
 }
 if(!campusMode){
 for(let i=0;i<4;i++){
  let x=11.9+i*5.72,z=roadZ(x)-5.97;hedges.push([x,roadY(x)+.26,z,1.39,.52])
 }
 for(let i=0;i<4;i++)veg.push([53,ly,11+i*12.74,8.99+rnd()*3,3.8])
 for(let i=0;i<20;i++)hedges.push([52.65,ly+.48,15+i*2.2,1.14,.88])
 slab(rock,56.4,35,3.24,65,35.98,10)
 slab(pave,61.4,36,7.24,73,36,12)
 slab(rock,61.5,20.93,7.02,41.92,40.98,8)
 front(rock,[[41.9,34],[71.9,34],[71.9,35.97],[41.9,40.99]],61.5,6.98)
 slab(pave,64.5,81.11,15,19.92,36,13)
 slab(pave,84.38,88.41,24.92,7.4,36,12)
 for(let i=0;i<13;i++)slab(white,56+i*.32,63,.33,5,ly+.167*(i+1),4)
 let route=[[58,36,71.9],[58,41.02,41.9],[58,41.02,0]]
 for(let k=1;k<route.length;k++){
  let a=route[k-1],b=route[k]
  quad(pave,a,add(a,[7,0,0]),add(b,[7,0,0]),b)
  quad(rock,a,b,add(b,[0,-7.3,0]),add(a,[0,-7.3,0]),true)
 }
 fence(route,1.14,1.8,silver)
 for(let i=0;i<5;i++)veg.push([67+i*7.42,41,36.44,10.7+rnd()*2,4.51])
 for(let i=0;i<6;i++)veg.push([88+rnd()*7,35,6+i*4.4,12+rnd()*5,4+rnd()*2])
 }
 group='07 篮球场 · 挡墙与双球场'
 const y=campusMode?41.15:41
 if(!campusMode){
 slab(rock,82.03,56.56,34.6,37.08,y,12)
 slab(rock,80,18.67,30,36,y,9)
 }
 slab(mat(12,0xb84b3b),82,57.47,34.2,35,y+.03,.06)
 if(!campusMode){
 slab(mat(12,0xac4c42),78,19,24,32,y+.045,.07)
 slab(mat(12,0x288167),78,19,20.6,30.8,y+.054,.022)
 for(let s of [-1,1]){
  slab(0xf0e8d7,78+s*7.5,19,.08,28,y+.07,.02)
  slab(0xf0e8d7,78,19+s*14,15.1,.08,y+.07,.02)
  slab(mat(12,0xb84d42),78,19+s*11.14,4.92,5.68,y+.077,.023)
  band(0xf0e8d7,78,19+12.41*s,6.75,6.75,.082,s>0?PI*.5:-PI*.5,s>0?PI*1.5:PI*.5,y+.089,.024,32)
  let z=19+s*15.2
  beam(white,[78,y,z],[78,y+3.5,z],.19)
  beam(white,[78,y+3.5,z],[78,y+3.5,z-2.4*s],.22)
  box(rim,78,y+3.5,z-2.4*s,1.84,1.09,.09)
  ring(red,78,z-2.7*s,.25,.25,.032,y+3.04,.049,18)
 }
 ring(0xf0e8d7,78,19,1.82,1.82,.08,y+.086,.021,36)
 slab(0xf0e8d7,78,19,15.12,.08,y+.085,.021)
 fence([[65,41,36],[65,41,.82],[94.7,41,.82]],1.2,1.8)
 }
 // 只旋转场内两套构件，保留平台、四周围网和出入口。
 if(photos)group='07 高三楼 · 双篮球场'
 const paint=0xf7eee0,key=mat(12,0xbc523e)
 for(let v of [48.86,66.01]){
  let yy=y+.068
  slab(mat(photos?19:12,0x26956e),82,v,29.38,16.54,yy,.049)
  for(let s of [-1,1]){
   slab(paint,82+s*14,v,.082,15.06,yy+.024,.02)
   slab(paint,82,v+s*7.5,28,.084,yy+.024,.02)
   slab(key,82+s*11.1,v,5.77,4.9,yy+.01,.011)
   slab(paint,82+s*8.2,v,.084,4.89,yy+.027,.023)
   for(let side of [-1,1])slab(paint,82+s*11.1,v+side*2.45,5.84,.082,yy+.023,.022)
   ring(paint,82+s*8.2,v,1.8,1.8,.072,yy+.027,.021,40)
   band(paint,82+s*12.41,v,6.75,6.75,.084,s===1?-PI:0,s===1?0:PI,yy+.022,.026,40)
   const X=82+s*15.74
   if(photos){
    const pt=t=>[X-s*1.27*(1-cos(t)),yy+2.24+1.27*sin(t),v]
    rod(white,[X,yy,v],pt(0),.135,14)
    for(let i=0;i<12;i++)rod(white,pt(i*PI/24),pt((i+1)*PI/24),.135,14)
    rod(white,pt(PI/2),[X-s*2.96,yy+3.51,v],.128,14)
    box(mat(20,0xb7dee4),X-s*2.96,yy+3.54,v,.021,1.08,1.8)
    for(const [d,w,h] of [[0,1.8,1.08],[.15,.59,.45]])for(const side of [-1,1]){
     box(d?white:steel,X-s*(2.96+d*.18),yy+3.54-h*.5*side-d,v,.052,.047,w)
     box(d?white:steel,X-s*(2.96+d*.18),yy+3.54-d,v+w*.5*side,.052,h,.047)
    }
   }else{
   box(white,X,yy+1.09,v,.3,2.21,.41)
   beam(white,[X,yy+2.1,v],[X-s*1.32,yy+3.51,v],.31,.24)
   beam(white,[X-s*1.32,yy+3.51,v],[X-s*2.97,yy+3.51,v],.28,.22)
   box(rim,X-s*2.96,yy+3.46,v,.087,1.09,1.86)
   }
   const u=X-s*3.27
   ring(red,u,v,.254,.254,.034,yy+3.04,.054,18)
   for(let j=0;j<8;j++)rod(rim,[u+.236*sin(j*PI/4),yy+3,v+.236*cos(j*PI/4)],[u+.146*sin(j*PI/4+.36),yy+2.68,v+.146*cos(j*PI/4+.36)],.009,5)
  }
  cyl(key,82,yy+.006,v,1.83,.011,48)
  ring(paint,82,v,1.84,1.84,.075,yy+.023,.014,48)
  slab(paint,82,v,.082,15,yy+.027,.018)
 }
 if(photos){
  for(const g of batches.values())if(g.name===group){
   for(let i=0;i<g.p.length;i+=3){
    const x=g.p[i]-82,z=g.p[i+2]-57.435,nx=g.n[i]
    g.p[i]=82-z;g.p[i+2]=57.47+x;g.n[i]=-g.n[i+2];g.n[i+2]=nx
   }
  }
  group='07 高三楼 · 篮球场围栏'
 }
 const p=[[64.95,y+.08,campusMode?46.5:38],[64.95,y+.08,74.94],[99,y+.08,74.94],[99,y+.08,campusMode?44:40]]
 fence(p,1.06,1.98,photos?0x91b5ca:silver,4)
 fence(p,3.79,3.11,0x2d5143,1)
 if(photos){
  for(let j=1;j<p.length;j++){
   const a=p[j-1],b=p[j],L=hypot(...sub(b,a))
   for(let s of [-1,1])for(let t=-3.615;t<L-.001;t+=.165){
    const pt=u=>add(mix(a,b,u/L),[0,s>0?u-t:3.78-u+t,0])
    beam(0x36594b,pt(max(0,t)),pt(min(t+3.78,L)),.009)
   }
  }
  box(0x288ab6,98.88,42.23,60,.07,1.65,23)
  sign('一起向未来',0xffdf82,98.823,42.24,60,8,1.31,PI/2,'黑体')
  box(0xb83230,98.88,43.69,60,.07,1.13,21)
  sign('富强 民主 文明 和谐　自由 平等 公正 法治　爱国 敬业 诚信 友善',0xfff4dc,98.82,43.69,60,19,.76,PI/2,'黑体')
  for(const side of [-1,1])for(let j=0;j<5;j++){
   const z=60+side*(5.6+j*1.15)
   for(const d of [-1,1])beam([0x9cd5da,0x83c6cb,0xc2dbe0,0x9ad1bd,0x84c4db][j],[98.81,42.23,z],[98.81,42.23+d*.64,z-side*.56],.073,.26)
  }
 }else for(let j=1;j<3;j++){
  let a=p[j-1],b=p[j],n=Math.ceil(hypot(...sub(a,b))/.32)
  for(let i=0;i<n;i++){
   let v=mix(a,b,i/n);beam(0x446151,v,add(v,[0,3.73,0]),.012)
  }
  for(let k=1;k<12;k++)beam(0x446151,add(a,[0,k*.308,0]),add(b,[0,k*.308,0]),.012)
 }
 if(!photos)for(let i=-1;i<=1;i++){
  let x=68.6+i*1.01,h=i?8.65:9.43
  cyl(silver,x,y+h/2,73.7,.063,h,10)
  ball(gold,x,y+h,73.7,.09)
  box([0xf7d866,red,0xf4f0e5][i+1],x-.81,y-.62+h,73.76,1.62,.97,.04,.073)
 }
 if(!campusMode){
 // 石挡墙上的浮雕以铜色线脚和建筑剪影示意
 for(let j=0;j<5;j++){
  let z=60.8+j*3.02,x=64.65
  box(mat(4,0x946438),x,38.42,z,.23,1.26,2.97)
  for(let k=0;k<7;k++)box(mat(4,0xad8051),x-.13,38.45,z-1.19+.4*k,.12,1.36+rnd()*.77,.14)
 }
 }
 group='08 主台阶 · 楼前平台'
 if(!campusMode){
 slab(rock,126,80,49,54,sy,10)
 slab(pave,121.54,80,39.98,33,sy,.11)
 slab(rock,100.41,57.41,2.39,37.36,43.92,9)
 }
 const {from:[a,z],to:[b],width,steps}=land.stairs
 for(let j=0;j<steps;j++){
  const x=lerp(a,b,(j+.5)/steps),h=lerp(py,sy,(j+1)/steps)
  slab(stone,x,z,(b-a)/steps+.002,width,h,h-33.8)
  slab(white,x-(b-a)/steps/2+.045,z,.085,width,h+.009,.059)
 }
 // 从坡脚向上看。根据现场照与仰拍图补全遮挡处，文字可在此校订。
 const stairSigns=[['国家富强','民族振兴','人民幸福','政治文明'],['经济发展','文化繁荣','社会和谐','生态文明']]
 for(const s of [-1,1]){
  let Z=z+s*(photos?3.94:4.16)
  beam(grass,[a,py-.17,Z],[b,sy-.17,Z],1.93,.76)
  panel(rock,[[a,33],[b,33],[b,sy],[a,py]],Z,1.87)
  if(photos)for(let k=0;k<39;k++){const t=(k+.5)/39;hedges.push([lerp(a,b,t),lerp(py,sy,t)+.32,Z,.63,.47])}
  for(let j=0;j<5;j++){
   const t=.065+j*.219,x=lerp(a,b,t),h=lerp(py,sy,t)
   hedges.push([x,h+.55,Z,.829,.737])
  }
  for(let j=0;j<4;j++){
   const t=.1745+j*.219,x=lerp(a,b,t),h=lerp(py,sy,t)+1.41,wood=photos?0xc4262b:0x642b27
   const words=stairSigns[s===1?1:0][j],q=.808
   rod(wood,[x,h-1.31,Z],[x,h-.33,Z],.061)
   const diamond=(r,d,c,X)=>front(c,[[Z-r,h],[Z,h-r],[Z+r,h],[Z,h+r]],X,d)
   diamond(q,.115,wood,x);diamond(.669,.033,photos?0xd82729:0xa6683e,x-.065)
   const corners=[[0,1],[1,0],[0,-1],[-1,0],[0,1]]
   for(let i=0;i<4;i++){
    const A=corners[i],B=corners[i+1]
    const at=t=>[x-.085,h+q*lerp(A[1],B[1],t),Z+q*lerp(A[0],B[0],t)]
    beam(wood,at(-.107),at(1.107),.075,.084)
    ball(gold,...[x-.134,h+q*A[1]*.92,Z+q*A[0]*.92],.023,.027,.027,6)
   }
   for(let k=0;k<2;k++)sign(words.slice(k*2,k*2+2),0xffe787,x-.108,h+.177-k*.354,Z,.69,.407,PI/2,'楷体')
  }
  fence([[a,py+.13,Z+s*.93],[b,sy+.13,Z+s*.93]],.91,2,silver,3)
  for(let j=0;j<7;j++)hedges.push([105+j*1.79,sy+.34,z+s*12.34,1.13,.59])
  veg.push([107,sy,z+s*11.96,6.15,2.31])
 }
 if(photos)return // 副梯和二食堂石台在 fieldwork 中使用同一套接缝。
 if(campusMode){
  // 全校模型沿用原仲和堂的占地。副梯收进檐外的空地，接到同一块前坪。
  slab(rock,98.55,86.84,6.9,3.36,sy-.014,10)
  slab(grass,98.56,86.84,6.6,3.07,sy+.042,.084)
  slab(pave,83.55,86.82,23.1,3.43,py,3)
  const count=43,run=(b-84)/count
  for(let j=0;j<count;j++)slab(stone,84+(j+.5)*run,90.12,run,3.2,lerp(py,sy,(j+1)/count),10)
  for(let k of [88.62,91.62])fence([[84,py+.16,k],[b,sy+.04,k]],.94,1.6)
  fence([[b,sy,85.23],[95.14,sy,85.23],[95.14,sy,88.4],[b,sy,88.4]],1.05,1.5)
  for(let j=0;j<4;j++)hedges.push([96.3+j*1.37,sy+.43,86.82,.83,.64])
  veg.push([98,sy,87.06,5.8,2.28])
  return
 }
 slab(rock,98.5,89,6.26,7.8,43.97,9)
 for(let j=0;j<41;j++)slab(stone,84+j*.41,94,.413,4.03,36+8*(j+1)/41,10)
 fence([[84,36,92],[100.81,44,92]],1,1.7)
 slab(stone,101,94,1.55,4,44,10)
 veg.push([97.41,43.9,90.25,5.84,3.03])
 // 相邻的仲和堂只维持场地边界与背景尺度。
 group='09 环境 · 礼堂体量'
 slab(rock,69,102.5,33,21,36,7)
 box(tile,69,40.4,102.5,32.8,8.79,20.82)
 windows([52.56,0,112.92],[85,0,112.92],40,5.24,9,5)
 for(let k=0;k<10;k++)box(white,52.65+k*3.6,40.44,112.94,.29,8.87,.39)
 for(let h of [36.6,43.31,44.19])box(white,69,h,112.97,32.86,.27,.47)
 windows([52.56,0,92.07],[85,0,92.07],40,5.24,9,5)
 windows([52.6,0,94],[52.6,0,111],41.3,4.01,4,4)
 for(let j=0;j<4;j++)box(0x78503c,52.52,37.58,98.66+j*2.56,.19,3.18,2.3)
 slab(white,52.17,102.5,2.6,12,39.42,.22)
 sign('仲和堂',0x39281e,52.52,44.13,102.51,4.62,1.04,PI/2)
 for(let s of [-1,1]){
  beam(mat(15,0x545b60),[69,46.62,102.5],[69,44.72,102.5+s*11],34.6,.23)
  for(let j=0;j<89;j++)rod(0x646d71,[51.9+j*.387,46.73,102.5],[51.9+j*.387,44.83,102.5+s*10.98],.07,6)
 }
}
site()
// 树冠使用固定种子的分枝和变形球簇，复叶按每支叶轴独立铺排。
function nature(){
 group='10 林木 · 香樟与榕树'
 const bark=mat(10,0x725337);let b=batch(green)
 function crown(x,y,z,r,h,d,c,N=7){
  let base=b.p.length/3,M=N===7?4:6,phase=rnd()*T
  for(let i=0;i<=M;i++){
   let l=i/M*PI,v=cos(l),f=sin(l)
   for(let j=0;j<((i===0||i===M)?1:N);j++){
    let a=T*j/N+phase+i*.37,k=.83+rnd()*.34,u=f*cos(a),w=f*sin(a)
    const n=unit([u+(rnd()-.5)*1.07,v+.14+1.12*(rnd()-.5),w+(rnd()-.5)*1.07])
    vertex(b,[x+u*r*k,y+v*h*k,z+w*d*k],n,RGB(tint(c,.88+.23*v+rnd()*.22)))
   }
  }
  const ix=(a,j)=>a===0?base:a===M?base+1+(M-1)*N:base+1+(a-1)*N+(j%N)
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){
   if(i>0)b.i.push(ix(i,j),ix(i,j+1),ix(i+1,j))
   if(i<M-1)b.i.push(ix(i+1,j),ix(i,j+1),ix(i+1,j+1))
  }
 }
 for(let [x,y,z,r,h] of hedges){
  crown(x,y,z,r,h,r,0x507737,10)
  for(let i=0;i<10;i++)crown(x+.66*r*cos(i*2.4),y+h*(rnd()*.87-.19),z+.66*r*sin(i*2.4),r*.46,h*.56,r*.44,tint(0x668537,.81+.3*rnd()))
 }
 const treeGroup=group
 for(let [index,[x,y,z,h,r]] of veg.entries()){
  group=treeGroup
  const big=r>6.1,base=[x,y-.36,z],top=[x+(rnd()-.5)*.93,y+.57*h,z+(rnd()-.5)*.91]
  const hue=[0x45713b,0x476934,0x648837,0x376c47,0x66934a,0x40724c][Math.floor(rnd()*6)]
  solid(bark,'cone(1,0.56,1,segs=10)',[x,y+h*.28,z],h*(big?.052:.036),h*.64,h*(big?.052:.036))
  for(let j=0;j<9;j++){
   const a=j*2.4+x,p=add(top,[cos(a)*r*.61,h*(rnd()*.18+.027),sin(a)*r*.61])
   let q=mix(base,top,.6+rnd()*.37),k=add(mix(q,p,.55),[0,-.57,0])
   rod(bark,q,k,r*.046,7);rod(bark,k,p,r*.029,7)
   if(big){
    let t=[x+.61*cos(a),y,z+.61*sin(a)]
    rod(bark,add(t,[0,-.4,0]),mix(k,top,.61),.156,7)
    for(let l=0;l<4;l++){let start=add(k,[rnd()*.8,1,rnd()*.6]);rod(bark,start,add(start,[0,-rnd()*4,0]),.021,5)}
   }
  }
  // 相同规格的树冠在 glTF 中用多个带变换的节点引用同一实体。
  const key='树冠 '+(big?'榕'+index%2:'乔'+index%7)
  group=key
  b=batch(green)
  const repeat=!!b.copies
  if(!repeat)b.copies=[]
  b.copies.push({translation:[x,y,z],scale:[r,h,r]})
  group=treeGroup
  const trunk=[],foliage=[]
  for(let j=0;j<36;j++){
   let a=T*j*.382,d=sqrt((j+.5)/36)*.93,u=x+r*d*cos(a),v=z+r*d*sin(a)
   let e=y+h*(.91-.24*d*d+(rnd()-.5)*.17),R=r*(.255+.21*rnd())
   trunk.push([(u-x)/r,(e-y)/h,(v-z)/r,R/r,R*.9/h,R/r,tint(hue,.92+rnd()*.16)])
   for(let k=0;k<(big?13:6);k++){
    let t=rnd()*T,l=.65+rnd()*.38
    foliage.push([(u+R*l*sin(t)-x)/r,(e+R*(rnd()-.44)*1.21-y)/h,(v+R*l*cos(t)-z)/r,R*.49/r,R*.41/h,R*.5/r,tint(hue,.83+.41*rnd())])
   }
  }
  if(!repeat){
   for(let q of trunk)crown(...q)
   b.fast=b.i.length
   for(let q of foliage)crown(...q)
   for(let i=0;i<b.n.length;i+=3){
    const n=unit([b.n[i]*r,b.n[i+1]*h,b.n[i+2]*r])
    for(let k=0;k<3;k++)b.n[i+k]=n[k]
   }
  }
 }
 group='10 林木 · 棕榈'
 for(let [x,y,z,h] of palms){
  solid(mat(10,0x988774),'cone(1,0.64,1,segs=12)',[x,y+h*.48,z],.225,h,.225)
  cyl(mat(5,0x819150),x,y+h-.81,z,.17,1.7,10)
  for(let k=0;k<19;k++){
   let a=2.4*k+x,r=2.93+rnd()*.96,H=1.2+rnd()*.64,D=k*.218+.1,s=sin(a),c=cos(a)
   let point=(t,o=0,f=0)=>[x+r*t*c-s*o,y+h+H*sin(t*2.61)-D*t*t-f,z+r*t*s+c*o]
   path(mat(5,0x65723a),ar(7,i=>point(i/6)),.043,.044)
   for(let i=0;i<18;i++){
    let t=.095+i*.049,w=.55*sin(t*PI)**.55
    for(let sign of [-1,1]){
     let u=w*sign
     const C=mat(5,tint(0x46763d,.79+.47*rnd()))
     quad(C,point(t),point(t+.12,u,w*.71),point(t+.165,u,w*.82),point(t+.044),true)
    }
   }
  }
 }
}
if(campusMode)hillTrees(veg)
if(photos)fieldwork({ref,sc,pts,solid,mat,box,slab,beam,rod,ring,cyl,ball,quad,poly,sign,veg,palms,roadY,roadZ,group:name=>{group=name}})
nature()
// glTF 2.0。材质分组保留构件归属，线性顶点色，嵌入字形，单位为米。
function lookout(){
 group='12 观海平台'
 const {location:[ox,oz],ground:oy}=ref.landmarks.lookout
 const az=oz-4.35,red=mat(4,0xc31c2b),steel=mat(4,0xbac1c6)
 if(!photos){
 const rim=u=>oz-8.4+.033*u*u
 const lip=Array.from({length:33},(_,i)=>[ox-9+i*18/32,rim(-9+i*18/32)])
 const pad=[...lip,[ox+9,oz+7],[ox-9,oz+7]]
 poly(mat(14,0xb4a89b),pad,oy-.29,8.71)
 poly(mat(1,0xe4d9ca),pad,oy-.075,.215)
 poly(0x946452,pad,oy-.023,.052)
 // 错缝砖与浅色分格带，沿海侧按弧线裁边
 for(let j=0;j<62;j++){
  const z=oz+7-j*.25-.005
  for(let i=-1;i<36;i++){
   const x=i*.5-9+(j%2)*.25,a=Math.max(-9,x)+.005,b=Math.min(9,x+.5)-.005
   const t=u=>Math.max(z-.24,rim(u)+.015)
   if(a>=b||Math.max(t(a),t(b))>=z)continue
   const c=j%12===0?0xd8baa0:[0xc78470,0xcc8b75,0xbe7965,0xd29279][(i*7+j*13+i*j+64)%4]
   const cut=Math.round((a+b)/6)*3
   const edges=[a,...[cut-.085,cut+.085].filter(x=>x>a&&x<b),b]
   for(let k=1;k<edges.length;k++){
    const l=edges[k-1],r=edges[k]
    quad(Math.abs((l+r)/2-cut)<.085?0xd8baa0:c,[ox+l,oy,t(l)],[ox+l,oy,z],[ox+r,oy,z],[ox+r,oy,t(r)])
   }
  }
 }
 function rail(points,step){
  for(const h of [.28,.56,.84,1.13])path(steel,points.map(([x,z])=>[x,oy+h,z]),h>1?.052:.024,h>1?.052:.024,12)
  points.forEach(([x,z],i)=>{
   if(i%step)return
   rod(steel,[x,oy,z],[x,oy+1.13,z],.047,12)
   box(mat(4,0x646569),x,oy+.04,z,.17,.08,.17)
  })
 }
 rail(lip.map(([x,z])=>[x,z+.1]),4)
 function straight(x,z,X,Z){
  const n=Math.ceil(hypot(x-X,z-Z)/2.35)
  rail(Array.from({length:n+1},(_,i)=>[ox+lerp(x,X,i/n),oz+lerp(z,Z,i/n)]),1)
 }
 straight(-8.92,-5.65,-8.92,.9)
 straight(-8.92,4.1,-8.92,6.92)
 straight(8.92,-5.65,8.92,6.92)
 for(const k of [-1,1])straight(k*8.92,6.92,k*1.65,6.92)
 }
 box(0x735b51,ox,oy+.31,az,5.25,.62,1.17)
 for(let j=0;j<3;j++)for(let i=0;i<8;i++)
 box(mat(1,[0xb38d72,0xd1af90,0xc29b81,0xe1c3a4][(i*3+j*j+j*i)%4]),ox+(i-3.5)*.66,oy+.109+j*.2,az,.652,.192,1.21)
 box(mat(1,0xf1e4d2),ox,oy+.65,az,5.38,.08,1.29)
 box(mat(4,0x59443c),ox,oy+.33,az+.62,1.2,.38,.048)
        const characters=[[[[74,21],[83,27],[95,36],[105,45],[111,50],[116,53],[123,55],[137,61],[145,67],[148,69],[149,70],[150,74],[149,76],[146,77],[139,76],[129,75],[121,73],[115,71],[110,68],[104,63],[98,56],[90,48],[83,40],[78,36],[73,34],[67,33],[63,33],[58,41],[50,53],[51,54],[53,54],[60,50],[65,48],[74,46],[79,47],[83,49],[85,52],[86,54],[85,58],[81,60],[76,62],[78,68],[80,68],[85,68],[88,71],[90,73],[91,75],[89,78],[82,80],[79,81],[76,82],[76,84],[76,88],[76,95],[76,103],[81,96],[83,92],[82,89],[83,86],[86,86],[91,86],[94,88],[96,91],[97,94],[95,98],[91,101],[86,105],[80,110],[77,114],[82,114],[85,114],[89,113],[92,112],[98,113],[103,115],[107,118],[108,122],[106,126],[102,127],[95,126],[90,126],[84,126],[77,126],[61,129],[48,133],[46,134],[44,133],[41,131],[38,128],[37,126],[38,123],[42,121],[43,121],[47,120],[52,119],[64,112],[65,99],[58,108],[54,114],[52,115],[50,115],[47,112],[45,108],[45,102],[45,96],[47,94],[50,96],[54,97],[59,96],[65,91],[65,87],[58,91],[54,93],[47,91],[44,88],[43,84],[44,81],[47,78],[50,75],[52,72],[56,68],[57,67],[56,66],[53,65],[50,63],[47,59],[40,69],[34,77],[30,83],[27,87],[21,92],[16,95],[12,96],[10,96],[9,95],[10,92],[14,87],[21,79],[29,67],[38,51],[49,30],[55,21],[59,14],[60,11],[60,9],[59,7],[60,6],[63,5],[74,7],[76,10],[77,12],[76,16],[74,21]],[[66,73],[65,70],[64,69],[61,71],[55,75],[53,76],[52,77],[53,78],[54,77],[58,76],[66,73]]],[[[88,23],[96,20],[103,19],[112,21],[118,26],[122,33],[123,38],[122,42],[118,44],[116,46],[112,50],[104,60],[106,65],[105,68],[103,69],[101,69],[94,71],[85,75],[85,94],[85,109],[84,122],[82,132],[81,139],[80,142],[79,143],[77,142],[75,136],[74,130],[74,120],[72,104],[71,83],[65,86],[61,87],[51,84],[51,86],[50,90],[48,91],[44,89],[38,84],[32,76],[31,69],[32,62],[33,55],[32,51],[30,48],[28,46],[27,44],[28,43],[33,46],[41,52],[54,43],[71,31],[68,21],[67,11],[68,5],[69,1],[71,-3],[76,-5],[81,-3],[84,0],[87,4],[89,13],[88,23]],[[72,23],[73,14],[73,8],[72,6],[71,7],[71,14],[72,23]],[[86,50],[89,52],[90,53],[92,52],[95,48],[103,38],[106,34],[107,31],[106,29],[103,29],[94,31],[87,35],[87,42],[86,50]],[[70,50],[58,62],[51,71],[51,76],[52,76],[54,76],[58,74],[63,71],[70,65],[70,56],[70,50]]]];
        characters.forEach((paths,index)=>{
          const pts=paths.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
          const cx=(Math.max(...xs)+Math.min(...xs))/2,bottom=Math.max(...ys);
          const scale=2.95/(bottom-Math.min(...ys)),width=2.3/(Math.max(...xs)-Math.min(...xs));
          const xy=paths.map(r=>r.map(([x,y])=>[ox+(index-.5)*2.62+(x-cx)*width,oy+.69+(bottom-y)*scale]));
          for(const side of [-1,1]){
            const z=az+side*.075;
            for(const ring of xy)for(let j=0;j<ring.length;j++){
              const a=ring[j],b=ring[(j+1)%ring.length];
              if(Math.hypot(a[0]-b[0],a[1]-b[1])>.001)rod(red,[...a,z],[...b,z],.039);
              if(j%3===0)rod(red,[...a,az-.075],[...a,az+.075],.03);
            }
            for(let i=-16;i<65;i++){
              const line=([x,y])=>y-oy-side*.48*(x-ox)-i*.08,edges=[];
              for(const ring of xy)ring.forEach((a,j)=>{
                const b=ring[(j+1)%ring.length],u=line(a),v=line(b);
                if((u>0)!==(v>0))edges.push([lerp(a[0],b[0],u/(u-v)),lerp(a[1],b[1],u/(u-v)),z]);
              });
              edges.sort((a,b)=>a[0]-b[0]);
              for(let k=1;k<edges.length;k+=2)if(edges[k][0]-edges[k-1][0]>.005)rod(red,edges[k-1],edges[k],.022);
            }
          }
        });
}
function exportGLB(){
 let png=atlas(),chunks=[],size=0,triangles=0
 if(campusMode){
  splitCampusFloors()
  campusBuildings({ref,sc,solid,beam,box,mat,pts,F,group:name=>{group=name},quad,photos})
  // 礼堂保留门净高及球场，按高三楼全景压低檐部，屋面坡度随山墙一起调整。
  if(photos)for(const g of batches.values())if(g.name==='hall/0'){
   for(let k=1;k<g.p.length;k+=3)if(g.p[k]>3.78){
    g.p[k]=3.78+(g.p[k]-3.78)*.745
    const y=g.n[k]/.745,l=hypot(g.n[k-1],y,g.n[k+1])||1
    g.n[k-1]/=l;g.n[k]=y/l;g.n[k+1]/=l
   }
  }
  lookout()
  bridge()
  const keys=new Set([...batches.values()].map(b=>b.name))
  for(const b of ref.buildings)for(let i=0;i<b.floors;i++)if(!keys.has(b.id+'/'+i))throw Error('缺失 '+b.name+' 楼层 '+i)
 }
 const j={asset:{version:'2.0',generator:'Sculta 0.4.6 · Jinshan',copyright:ref.attribution,extras:{origin:ref.origin,units:'m',scultaParts:cache.size,instances}},buffers:[{}],bufferViews:[],accessors:[],meshes:[],nodes:[],scenes:[{name:campusMode?'汕头市金山中学 · 全校与礐石湾':'汕头市金山中学 · 校门片区',nodes:[]}],scene:0,
 materials:materialNames.map((name,i)=>({name,pbrMetallicRoughness:{metallicFactor:[3,4,8,13].includes(i)?.32:.018,roughnessFactor:[3,8,13].includes(i)?.17:i===4?.33:.84}}))}
 if(png.length<15000||png.readUint32BE(0)!==0x89504e47)throw Error('字形图集生成失败')
 function view(data,target){
  let b=Buffer.from(data.buffer,data.byteOffset,data.byteLength),pad=(-b.length)&3
  chunks.push(b,Buffer.alloc(pad));let i=j.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length,target})-1
  size+=b.length+pad;return i
 }
 function attr(data,type,n,componentType,isPos=false,normalized){
  const a={bufferView:view(data,n===1?34963:34962),componentType,count:data.length/n,type,normalized}
  if(isPos){
   a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity]
   for(let i=0;i<data.length;i++){a.min[i%3]=min(a.min[i%3],data[i]);a.max[i%3]=max(a.max[i%3],data[i])}
  }
  return j.accessors.push(a)-1
 }
 const groups=new Map(),linear=ar(256,i=>Math.round(65535*(i<11?i/3294.6:((i/255+.055)/1.055)**2.4)))
 for(let b of batches.values()){
  if(!b.p.length)continue
  if(b.p.length!==b.n.length||b.p.length!==b.c.length||b.i.some(i=>i>=b.p.length/3||i<0)||b.p.some(x=>!Number.isFinite(x))||b.n.some(x=>!Number.isFinite(x)))throw Error('Invalid '+b.name)
  if(!groups.has(b.name)){
   if(b.copies){
    const root=j.nodes.find(a=>a.name==='10 林木 · 香樟与榕树')
    root.children??=[]
    for(let [i,transform] of b.copies.entries()){
     root.children.push(j.nodes.length)
     j.nodes.push({name:b.name+'-'+(i+1),mesh:j.meshes.length,...transform})
    }
   }else{j.scenes[0].nodes.push(j.nodes.length);j.nodes.push({name:b.name,mesh:j.meshes.length})}
   let m={name:b.name,primitives:[]};j.meshes.push(m);groups.set(b.name,m)
  }
  let at={POSITION:attr(new Float32Array(b.p),'VEC3',3,5126,true),NORMAL:attr(new Float32Array(b.n),'VEC3',3,5126),COLOR_0:attr(Uint16Array.from({length:b.c.length/3*4},(_,i)=>i%4===3?65535:linear[b.c[Math.floor(i/4)*3+i%4]]),'VEC4',4,5123,false,true)}
  if(b.uv.length)at.TEXCOORD_0=attr(new Float32Array(b.uv),'VEC2',2,5126)
  groups.get(b.name).primitives.push({attributes:at,indices:attr(new Uint32Array(b.i),'SCALAR',1,5125),material:b.m,extras:b.fast?{fast:b.fast}:undefined});triangles+=b.i.length/3
 }
 j.images=[{mimeType:'image/png',bufferView:view(png)}];j.textures=[{source:0}]
 j.materials[9].pbrMetallicRoughness.baseColorTexture={index:0};j.materials[9].alphaMode='MASK';j.materials[9].alphaCutoff=.36
 if(photos)Object.assign(j.materials[20],{alphaMode:'BLEND',pbrMetallicRoughness:{baseColorFactor:[1,1,1,.25],roughnessFactor:.24,metallicFactor:.1}})
 j.buffers[0].byteLength=size
 if(photos)positionFloors(j,ref)
 const json=Buffer.from(JSON.stringify(j)),L=(json.length+3)&~3
 const u32=(...v)=>Buffer.from(new Uint32Array(v).buffer)
 console.log({strict:cache.size,instances,triangles,nodes:j.nodes.length,bytes:28+L+size})
 return Buffer.concat([u32(0x46546c67,2,28+L+size,L,0x4e4f534a),json,Buffer.alloc(L-json.length,32),u32(size,0x004e4942),...chunks])
}
const glb=exportGLB(),title='金山中学·校门图书馆高三楼'
if(!campusMode)writeFileSync(title+'.glb',glb)

// 离线 WebGL 2 渲染。静态日光阴影、立面材质、屏幕空间接触阴影及多采样。
async function viewer(){
 const $=s=>document.getElementById(s),canvas=$('scene'),g=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 if(!g)throw Error('需要启用 WebGL 2，请用开启硬件加速的 Chrome 或 Edge 打开。')
 const {sin,cos,hypot,min,max,PI}=Math,sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/hypot(...a)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],clamp=(t,a=0,b=1)=>max(a,min(b,t))
 const V=[0,1,0],sun=unit([-.82,1.09,.68]),U=unit(cross(V,sun)),W=cross(sun,U)
 function program(vs,fs){
  let p=g.createProgram()
  for(let [k,c] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   let s=g.createShader(k);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+c);g.compileShader(s)
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
   g.attachShader(p,s)
  }
  g.linkProgram(p)
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  return p
 }
 let active,loc=name=>g.getUniformLocation(active,name),vec=(n,v)=>g.uniform3fv(loc(n),v),f=(n,v)=>g.uniform1f(loc(n),v)
 const sunCalc=`uniform vec3 sun,U,W;
 vec3 sunCoord(vec3 q){vec3 r=q-vec3(77.,42.,57.);return vec3(dot(r,U)/116.,dot(r,W)/102.,-dot(r,sun)/154.);}`
 const shadow=program(sunCalc+`
 layout(location=0) in vec3 position;
 layout(location=4) in vec3 offset;layout(location=5) in vec3 scale;
 void main(){gl_Position=vec4(sunCoord(position*scale+offset),1.);}`,`void main(){}`)
 const common=`
 float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float grain(vec2 p){return noise(p)*.51+noise(p*2.12)*.25+noise(p*4.27)*.15+noise(p*8.79)*.09;}
 `
 const scene=program(`
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec4 color;
 layout(location=3) in vec2 tex;
 layout(location=4) in vec3 offset;layout(location=5) in vec3 scale;
 uniform vec3 eye,right,up,bck;
 uniform float foc,asp;
 out vec3 N,C,P;
 out vec2 uv;
 void main(){
  vec3 v=position*scale+offset-eye;float z=-dot(v,bck);
  gl_Position=vec4(dot(right,v)*foc/asp,dot(up,v)*foc,1.00045725*z-.32007316,z);
  N=normalize(normal/scale);C=color.rgb;P=position*scale+offset;uv=tex;
 }`,sunCalc+common+`
 uniform highp sampler2DShadow shadowMap;
 uniform sampler2D letters;
 uniform vec3 eye;
 uniform int mat;
 uniform float quality;
 in vec3 N,C,P;
 in vec2 uv;
 out vec4 frag;
 float shade(vec3 q,vec3 n){
  vec3 t=sunCoord(q+n*.048+sun*.028)*.5+.5;
  float sum=0.;
  float a=hash(gl_FragCoord.xy)*6.2832;
  vec2 dir=vec2(sin(a),cos(a));
  int samples=quality>.5?14:4;
  for(int i=0;i<14;i++){
   if(i==samples) break;
   float r=sqrt((float(i)+.5)/float(samples));
   sum+=texture(shadowMap,vec3(t.xy+dir*r*.00056,t.z-.00016-r*.00021));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return sum/float(samples);
 }
 float grid(vec2 p,vec2 dims,float gap){
  vec2 q=p/dims;
  vec2 fw=max(fwidth(q),vec2(.0001));
  vec2 d=abs(fract(q+.5)-.5);
  vec2 lines=(1.-smoothstep(vec2(0.),fw+gap/dims,d))*(1.-smoothstep(.13,.53,fw));
  return max(lines.x,lines.y);
 }
 void main(){
  vec3 n=normalize(N),v=normalize(eye-P),c=C;
  if(!gl_FrontFacing)n=-n;
  vec2 p=abs(n.y)>.65?P.xz:vec2(abs(n.x)>abs(n.z)?P.z:P.x,P.y);
  float micro=hash(floor(p*119.)),grainy=grain(p*1.27);
  float dist=length(eye-P);
  float edge=1.-smoothstep(8.,100.,dist);
  if(mat==9){
   if(texture(letters,uv,-.6).a<.24)discard;
  }else if(mat==1||mat==2||mat==6||mat==11||mat==14){
   vec2 size=mat==1?vec2(1.15,.59):mat==2?vec2(.148,.074):mat==6?vec2(1.18,1.18):mat==14?vec2(.93,.51):vec2(.42,.21);
   if(mat==14||mat==11)p.x+=mod(floor(p.y/size.y),2.)*size.x*.5;
   float cell=hash(floor(p/size));
   float joint=grid(p,size,mat==14?.019:.004);
   c*=1.+(cell-.5)*(mat==14?.32:mat==11?.24:.075)+(micro-.5)*edge*.12+(grainy-.5)*.116;
   c*=1.-joint*(mat==14?.45:mat==2?.127:.207);
  }else if(mat==5){
   c*=.64+.66*grain(p*4.)+.38*(micro-.5)*edge;
  }else if(mat==7||mat==12||mat==15){
   c*=.87+.26*grainy+(micro-.5)*.24*edge;
  }else if(mat==10){
   c*=.74+.52*grain(p*vec2(6.,1.3));
  }
  float nl=dot(sun,n),vis=shade(P,n);
  float sky=.5+.5*n.y;
  vec3 hemi=mix(vec3(.20,.173,.153),vec3(.406,.518,.68),sky);
  vec3 direct=vec3(1.42,1.23,.949)*max(nl,0.)*vis;
  if(mat==5){
   direct=vec3(.96,.963,.66)*(.15+1.05*max(nl,0.))*vis;
   hemi*=.81;
  }
  vec3 rgb=c*(hemi+direct);
  if(mat==3||mat==13||mat==4||mat==8){
   if(mat==8)n=normalize(n+vec3(noise(p*6.)-.5,0.,noise(p*4.)-.5)*.15);
   vec3 r=reflect(-v,n);
   float fres=pow(1.-max(dot(n,v),0.),3.);
   float glint=pow(max(0.,dot(sun,r)),mat==4?42.:132.);
   float clouds=grain(r.xz*6.+r.y*9.); if(mat==3){rgb*=.56+.82*clouds;rgb+=.063*smoothstep(.46,.71,clouds);}
   vec3 env=mix(vec3(.067,.11,.086)*(.65+clouds),vec3(.57,.78,.97),smoothstep(-.06,.25,r.y+.26*(clouds-.6)));
   if(mat!=4)rgb+=env*(.063+.36*fres+(mat==3?.112:0.))*(.38+.62*vis);
   rgb+=vec3(1.,.87,.68)*glint*vis*.91;
   if(mat==4)rgb+=env*.14;
  }
  if(mat==9)rgb=c*(.72+.39*vis);
  rgb*=.917;
  rgb=mix(rgb,vec3(.74,.865,.93),smoothstep(11.,310.,dist)*.091);
  rgb=rgb/(1.+.26*rgb);
  frag=vec4(pow(max(rgb,vec3(0)),vec3(.45455)),1.);
 }`)
 const post=program(`
 out vec2 uv;
 void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`,common+`
 in vec2 uv;
 out vec4 frag;
 uniform highp sampler2D depthTex;
 uniform sampler2D colorTex;
 uniform vec3 eye,right,up,bck,sun;
 uniform float asp,foc,quality;
 float depth(vec2 p){return .16003658/(1.000228625-texture(depthTex,p).r);}
 vec3 view(vec2 p){return vec3((p*2.-1.)*vec2(asp,1.)/foc,-1.)*depth(p);}
 vec3 cleanSky(vec3 ray){
  float h=ray.y;
  vec3 s=mix(vec3(.944,.952,.924),vec3(.37,.672,.889),smoothstep(-.07,.61,h));
  vec2 p=ray.xz/max(.1,h+.085);
  float c=grain(p*.96+vec2(1.21,7.78));
  s=mix(s,vec3(1.,.994,.972),smoothstep(.48,.83,c)*.64);
  float mountain=.006+.098*grain(ray.xz*4.5)+.022*noise(ray.xz*16.);
  s=mix(vec3(.68,.769,.741)+.03*noise(ray.xz*34.),s,smoothstep(mountain-.005,mountain,h));
  if(h<-.015){
   vec2 q=(eye+(19.6-eye.y)/h*ray).xz-vec2(77.,54.);
   vec2 d=max(abs(q)-vec2(93.,66.),0.);
   float shadow=exp(-length(d)*.104);
   vec3 floorCol=mix(vec3(.92,.939,.916),vec3(.66,.73,.72),shadow);
   s=mix(s,floorCol,smoothstep(.015,.176,-h));
  }
  return s;
 }
 void main(){
  vec3 v=view(uv);
  vec3 color=texture(colorTex,uv).rgb;
  if(-v.z>695.){
   vec3 ray=normalize(right*v.x+up*v.y+bck*v.z);
   color=cleanSky(ray);
  }else if(quality>.5){
   vec2 px=1./vec2(textureSize(depthTex,0));
   vec3 dx=view(uv+vec2(px.x,0.))-v,dx2=v-view(uv-vec2(px.x,0.));
   vec3 dy=view(uv+vec2(0.,px.y))-v,dy2=v-view(uv-vec2(0.,px.y));
   vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
   float rot=hash(floor(gl_FragCoord.xy))*6.283;
   vec2 dir=vec2(cos(rot),sin(rot));
   float occ=0.,rad=clamp(-v.z*.047,.67,3.9);
   for(int i=0;i<22;i++){
    float t=(float(i)+.55)/22.;
    vec2 p=uv+dir*vec2(1./asp,1.)*max(px.y*1.41,t*t*rad*foc/(-2.*v.z));
    vec3 delta=view(p)-v;
    float l=length(delta);
    occ+=max(0.,dot(n,delta)/max(.0001,l)-.102)*(1.-smoothstep(rad*.23,rad,l));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   color*=1.-clamp(occ*.098,0.,.425);
  }
  color=(color-.49)*1.06+.49;
  color+=vec3(.012,.006,-.005);
  color*=1.-.087*dot(uv-.5,uv-.5);
  frag=vec4(color+(hash(gl_FragCoord.xy)-.5)/260.,1.);
 }`)
 const encoded=$('model').textContent,base=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const data=await new Response(new Blob([base]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const length=new DataView(data).getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,length))),start=28+length
 function dataView(i){let b=json.bufferViews[i];return new Uint8Array(data,start+b.byteOffset,b.byteLength)}
 function buffer(i,t){let b=g.createBuffer();g.bindBuffer(t,b);g.bufferData(t,dataView(json.accessors[i].bufferView),g.STATIC_DRAW)}
 const draws=[]
 g.vertexAttrib3f(5,1,1,1)
 for(let [idx,m] of json.meshes.entries())for(let prim of m.primitives){
  let vao=g.createVertexArray()
  g.bindVertexArray(vao)
  for(let [j,key] of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0'].entries()){
   let i=prim.attributes[key];if(i==null)continue
   let a=json.accessors[i];buffer(i,g.ARRAY_BUFFER);g.enableVertexAttribArray(j)
   g.vertexAttribPointer(j,Number(a.type.at(-1)),a.componentType,!!a.normalized,0,0)
  }
  buffer(prim.indices,g.ELEMENT_ARRAY_BUFFER)
  let copies=json.nodes.filter(x=>x.mesh===idx&&x.scale)
  if(copies.length){
   const a=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,a)
   g.bufferData(g.ARRAY_BUFFER,new Float32Array(copies.flatMap(x=>x.translation.concat(x.scale))),g.STATIC_DRAW)
   for(let j of [4,5]){
    g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,24,(j-4)*12);g.vertexAttribDivisor(j,1)
   }
  }
  draws.push({vao,n:json.accessors[prim.indices].count,m:prim.material,copies:copies.length,fast:prim.extras?.fast})
 }
 function tex(layer,linear=true){
  let t=g.createTexture();g.activeTexture(g.TEXTURE0+layer);g.bindTexture(g.TEXTURE_2D,t)
  for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  for(let k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,linear?g.LINEAR:g.NEAREST)
  return t
 }
 tex(1)
 const img=await createImageBitmap(new Blob([dataView(json.images[0].bufferView)],{type:'image/png'}),{premultiplyAlpha:'none'})
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 function fb(){let t=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,t);return t}
 function check(){if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('渲染缓冲区不可用')}
 function attach(t,w,h,d){
  let a=d?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0
  g.texImage2D(g.TEXTURE_2D,0,d?g.DEPTH_COMPONENT24:g.RGBA8,w,h,0,d?g.DEPTH_COMPONENT:g.RGBA,d?g.UNSIGNED_INT:g.UNSIGNED_BYTE,null)
  g.framebufferTexture2D(g.FRAMEBUFFER,a,g.TEXTURE_2D,t,0)
 }
 const sm=fb(),res=min(g.getParameter(g.MAX_TEXTURE_SIZE),4096),map=tex(0)
 attach(map,res,res,true)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL)
 g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);check()
 function use(p){active=p;g.useProgram(p);vec('sun',sun);vec('U',U);vec('W',W)}
 function drawMeshes(depthOnly){
  for(const b of draws){
   if(depthOnly&&b.m===9)continue
   if(!depthOnly)g.uniform1i(loc('mat'),b.m)
   g.bindVertexArray(b.vao)
   if(b.copies)g.drawElementsInstanced(g.TRIANGLES,depthOnly||mode?b.n:b.fast,g.UNSIGNED_INT,0,b.copies)
   else g.drawElements(g.TRIANGLES,b.n,g.UNSIGNED_INT,0)
  }
  g.bindVertexArray(null)
 }
 use(shadow);g.enable(g.DEPTH_TEST);g.viewport(0,0,res,res);g.clear(g.DEPTH_BUFFER_BIT);drawMeshes(true)
 const off=fb(),color=tex(2),depthMap=tex(3,false)
 const ms=fb(),rb=g.createRenderbuffer(),db=g.createRenderbuffer(),samples=min(4,g.getParameter(g.MAX_SAMPLES))
 let width=0,height=0,mode=-1
 function resize(hi){
  let scale=hi?min(max(devicePixelRatio,1.2),1.85,2850/innerWidth):min(1,1110/innerWidth)
  let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  if(w===width&&h===height&&mode===hi)return
  canvas.width=width=w;canvas.height=height=h;mode=hi
  g.bindFramebuffer(g.FRAMEBUFFER,off)
  g.activeTexture(g.TEXTURE2);attach(color,w,h,false)
  g.activeTexture(g.TEXTURE3);attach(depthMap,w,h,true);check()
  if(hi&&samples>1){
   g.bindFramebuffer(g.FRAMEBUFFER,ms)
   for(let [r,t,f] of [[rb,g.COLOR_ATTACHMENT0,g.RGBA8],[db,g.DEPTH_ATTACHMENT,g.DEPTH_COMPONENT24]]){
    g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,f,w,h)
    g.framebufferRenderbuffer(g.FRAMEBUFFER,t,g.RENDERBUFFER,r)
   }check()
  }
 }

 const views=[
  ['片区鸟瞰',[-53,153,202],[63,13.8,68],47],
  ['校门',[-12.1,30.82,67.5],[10,30.53,69.29],40],
  ['图书馆',[20.35,40.03,70.56],[29.06,39.96,51.84],66],
  ['主台阶',[50.8,38.47,79.56],[109,46.46,80],38],
  ['高三楼',[92.34,49.42,79.06],[122.1,50.12,80.34],51],
  ['扬帆',[102.78,46.08,76.68],[114.91,48.04,80.35],51]
 ]
 let focus,dist,yaw,pitch,fov,current=0,job=0,timer
 function camera(p){
  vec('eye',p);vec('right',right());vec('bck',back());vec('up',cross(back(),right()))
  f('foc',1/Math.tan(fov*PI/360)*min(1,width/height/(current===0?1.48:1.52)))
  f('asp',width/height);f('quality',mode?1:0)
 }
 function back(){return [sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]}
 function right(){return [cos(yaw),0,-sin(yaw)]}
 function render(hi){
  resize(hi)
  let eye=add(focus,mul(back(),dist)),msaa=hi&&samples>1
  g.bindFramebuffer(g.FRAMEBUFFER,msaa?ms:off);g.viewport(0,0,width,height)
  g.enable(g.DEPTH_TEST);g.clearColor(.86,.89,.9,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  use(scene);camera(eye);g.uniform1i(loc('shadowMap'),0);g.uniform1i(loc('letters'),1)
  drawMeshes(false)
  if(msaa){
   g.bindFramebuffer(g.DRAW_FRAMEBUFFER,off)
   g.blitFramebuffer(0,0,width,height,0,0,width,height,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST)
  }
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST)
  use(post);camera(eye);g.uniform1i(loc('colorTex'),2);g.uniform1i(loc('depthTex'),3)
  g.drawArrays(g.TRIANGLES,0,3)
  let err=g.getError();if(err)throw Error('WebGL '+err)
  canvas.dataset.ready=hi?'high':'motion'
 }
 function refresh(){
  canvas.dataset.ready='pending'
  clearTimeout(timer)
  if(!job)job=requestAnimationFrame(()=>{job=0;render(false);timer=setTimeout(()=>render(true),160)})
 }
 function go(i){
  clearTimeout(timer);cancelAnimationFrame(job);job=0
  current=i
  let [name,e,t,f]=views[i],d=sub(e,t)
  focus=t.slice();dist=hypot(...d);yaw=Math.atan2(d[0],d[2]);pitch=Math.asin(d[1]/dist);fov=f
  for(let [k,b] of Array.from($('nav').children).entries())b.setAttribute('aria-pressed',k===i?'true':'false')
  render(true);canvas.dataset.view=name
 }
 for(let [i,[name]] of views.entries()){
  let b=document.createElement('button');b.textContent=name;b.onclick=()=>go(i);$('nav').append(b)
 }
 let pointers=new Map()
 const xy=e=>[e.clientX,e.clientY],pan=(x,y)=>{
  const k=2*dist*Math.tan(fov*PI/360)/min(innerHeight,innerWidth/(current===0?1.48:1.52))
  focus=add(focus,add(mul(right(),-k*x),mul(cross(back(),right()),y*k)))
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,xy(e))}
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  let p=xy(e),prev=pointers.get(e.pointerId),[x,y]=sub(p,prev)
  if(pointers.size===2){
   let q=Array.from(pointers.values()).find(u=>u!==prev)
   dist=clamp(dist*hypot(...sub(q,prev))/max(1,hypot(...sub(q,p))),1.9,344)
   pan(x*.5,y*.5)
  }else if(e.buttons!==1||e.shiftKey)pan(x,y)
  else{yaw-=x*.005;pitch=clamp(pitch+y*.0048,-.54,1.56)}
  pointers.set(e.pointerId,p);refresh()
 }
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();dist=clamp(dist*Math.exp(clamp(e.deltaY,-150,150)*.0013),1.9,344);refresh()}
 window.onresize=refresh
 $('reset').onclick=()=>go(current)
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.onkeydown=e=>{if(e.key>='1'&&e.key<='6'&&e.key.length===1)go(+e.key-1);if(e.key==='Home')go(0)}
 go(0);$('state').remove()
}
const page=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>汕头市金山中学 · 校门片区</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#d9e6e9;color:#193732;font:14px "Microsoft YaHei",sans-serif;overflow:hidden}#scene{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}#scene:active{cursor:grabbing}
header,nav,aside,#state{position:fixed;display:flex;align-items:center;background:#fffcf3f5;box-shadow:0 5px 26px #102d3421,0 1px 4px #0b292814;border:1px solid #ffffffba}
header{left:24px;top:23px;border-radius:6px;padding:13px 18px;gap:14px;pointer-events:none}
h1{font:700 21px SimSun,serif;letter-spacing:2px;margin:0 0 5px}small{color:#506762;letter-spacing:1.5px;font-size:11px}header svg{width:40px;height:43px}
nav{left:50%;bottom:36px;transform:translateX(-50%);padding:5px;border-radius:9px;gap:2px;white-space:nowrap}
button{font:inherit;font-weight:500;background:none;border:none;color:inherit;cursor:pointer;padding:11px 18px;border-radius:5px;transition:background .2s}button:hover{background:#e5ebe3}button[aria-pressed=true]{background:#164c40;color:#fffdf2}
aside{right:24px;top:23px;border-radius:8px;padding:4px}aside button{display:flex;padding:10px}aside svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
footer{position:fixed;bottom:9px;left:0;width:100%;text-align:center;color:#fff;font-size:11px;letter-spacing:.6px;text-shadow:0 1px 3px #061c20,0 0 4px #061c20;pointer-events:none}
#state{left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 21px;border-radius:8px}
@media(max-width:720px){header{top:12px;left:12px;padding:10px;gap:8px}h1{font-size:16px}small{font-size:9px}header svg{width:31px;height:34px}aside{right:12px;top:12px}nav{bottom:33px;max-width:97%;display:grid;grid-template-columns:repeat(3,1fr);width:340px}button{padding:9px 12px;font-size:13px}footer{font-size:9px}footer span{display:none}}
</style></head><body>
<canvas id="scene" aria-label="金山中学校门片区交互三维模型"></canvas>
<header><svg viewBox="0 0 44 46" fill="none"><rect x="1" y="1" width="42" height="44" rx="4" fill="#174d41"/><g stroke="#f1d59b" stroke-width="1.6"><path d="M7 30Q16 26 22 8Q29 27 37 30M11 30Q22 29 24 17M7 35Q14 31 21 35T37 35M18 26L22 23L28 28"/></g></svg><div><h1>汕头市金山中学</h1><small>礐石校本部　/　校门片区</small></div></header>
<aside><button title="复位视角" aria-label="复位视角" id="reset"><svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button><button id="full" title="全屏" aria-label="全屏"><svg viewBox="0 0 24 24"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button></aside>
<nav id="nav" aria-label="预设视角"></nav>
<footer><span>拖动旋转　滚轮缩放　右键平移　·　</span>Sculta　/　实景参考建模，尺寸估算　·　轮廓 © OpenStreetMap contributors</footer>
<div id="state">正在载入三维模型…</div>
<script id="model" type="application/octet-stream">${gzipSync(glb,{level:6}).toString('base64')}</script>
<script>(${viewer.toString()})().catch(e=>{console.error(e);document.getElementById('state').textContent=e.message})</script></body></html>`
if(!campusMode)writeFileSync(title+'.html',page)
else if(!process.argv.includes('--check'))writeCampus(glb)

// 用水平面切分跨层的圆筒、弧肋及立面。每层一个网格，拾取和拆解与全校一致。
function splitCampusFloors(){
 const old=batches;batches=new Map()
 function clip(vertices,threshold,direction){
  const out=[]
  for(let j=0;j<vertices.length;j++){
   const a=vertices[j],b=vertices[(j+1)%vertices.length],p=(a[1]-threshold)*direction,q=(b[1]-threshold)*direction
   if(p>=0)out.push(a)
   if(p*q<0)out.push(mix(a,b,p/(p-q)))
  }
  return out
 }
 for(const [key,g] of old){
  const b=g.name.startsWith('03 ')?lib:g.name.startsWith('04 ')?t3:null
  if(!b){batches.set(key,g);continue}
  if(g.m===14){
   g.name='基脚 · '+b.id
   batches.set(key,g);continue
  }
  const n=b===t3&&!g.name.includes('五层翼楼')?4:b.floors
  let yh=b.ground
  const levels=ar(n,i=>{let v=yh;yh+=b.floorHeight[i];return v})
  const matId=g.m===9?9:g.m===13?13:g.m===3?3:0
  const point=i=>[...g.p.slice(3*i,3*i+3),...g.n.slice(3*i,3*i+3),...g.c.slice(3*i,3*i+3),...g.uv.slice(2*i,2*i+2)]
  for(let k=0;k<g.i.length;k+=3){
   const a=[point(g.i[k]),point(g.i[k+1]),point(g.i[k+2])]
   const lo=min(...a.map(p=>p[1])),hi=max(...a.map(p=>p[1]))
   // 题字按整块字牌归属，避免跨层直切一个字。水平楼板顶面归入下层。
   let locked=matId===9?(lo+hi)*.5:hi-lo<.00001?lo+(a[0][4]>0?-.0001:.0001):null
   if(matId===9&&b===lib&&a[0][2]>55.6)locked=lo
   for(let l=0;l<n;l++){
    const lower=l?levels[l]:-Infinity,upper=levels[l+1]??Infinity
    if(locked!==null?locked<lower||locked>=upper:hi<=lower||lo>=upper)continue
    let verts=a
    if(locked===null&&lo<lower)verts=clip(verts,lower,1)
    if(locked===null&&hi>upper)verts=clip(verts,upper,-1)
    if(verts.length<3)continue
    group=b.id+'/'+l
    const dst=batch(mat(matId,0)),i0=dst.p.length/3
    for(const v of verts)vertex(dst,[v[0]-b.x,v[1]-levels[l],v[2]-b.z],unit(v.slice(3,6)),v.slice(6,9).map(x=>Math.round(x)),matId===9?v.slice(9,11):undefined)
    for(let j=1;j+1<verts.length;j++)dst.i.push(i0,i0+j,i0+j+1)
   }
  }
 }
}

// 礐石大桥。主跨与主塔分别取 518 m 和 148 m。桥轴、引桥弧度及岸线按全景估算。
// 参考广东省交通运输厅 https://td.gd.gov.cn/attachment/0/486/486249/3906496.pdf
// 南方网 https://gdxk.southcn.com/st/dsj/content/post_549195.html
function bridge(){
 group='11 礐石大桥'
 const concrete=0xeee7d6,shade=0xa59e98,deck=0x697179,wire=0xe8e2d7,amber=mat(16,0xffd37d)
 const loc=(u,v,h)=>[-1690+.19*u+.981785*v,h,-782-.981785*u+.19*v]
 const line=(c,u,v,y,U,V,Y,w,d=w)=>beam(c,loc(u,v,y),loc(U,V,Y),w,d)
 const level=u=>44-Math.max(0,Math.abs(u)-415)*.032
 for(let j=-24;j<24;j++){
  const a=j*50,b=a+50,h=level(a),k=level(b)
  line(shade,a,0,h-1.94,b,0,k-1.94,24,3.4)
  line(deck,a,0,h-.31,b,0,k-.31,30,.62)
  for(let s of [-1,1]){
   line(concrete,a,s*14.7,h-.47,b,s*14.7,k-.47,.85,2.95)
   line(amber,a,s*14.8,h+1.14,b,s*14.8,k+1.14,.96,.91)
   if(j%2===0){
    line(shade,a,s*13,h,a,s*13,h+6.8,.32)
    line(amber,a,s*13,h+6.8,a,s*10,h+7.3,.72)
   }
   if(Math.abs(a)>300||Math.abs(a)===300)line(concrete,a,s*8,-8,a,s*8,h-2,4.8,5.5)
  }
  if(Math.abs(a)>=300)line(concrete,a,-12,h-5,a,12,h-5,6.2,3)
 }
 for(let u of [-259,259]){
  line(shade,u,-14,3,u,14,3,28,6)
  line(concrete,u,-18,39,u,18,39,11,5.6)
  for(let s of [-1,1]){
   line(concrete,u,s*5,5,u,s*17,39,9,7.2)
   line(concrete,u,s*17,39,u,s*2,106,6.7,5.7)
   line(concrete,u,s*2,106,u,s*1.75,148,5.5,3.6)
   for(let j=0;j<17;j++)for(let side of [-1,1]){
    const run=(side*u>0?23+10.45*j:24+14.3*j)*side
    line(wire,u,s*3,106+j*2.4,u+run,s*14,44.4,.65,.62)
   }
  }
  line(amber,u,-3.5,148,u,3.5,148,5,1.51)
  for(const dir of [-1,1])line(amber,u,dir*4,105,u,dir*3.5,148,1.1,.76)
 }
}

function writeCampus(bytes){
 if(photos){
  const page=photoPage(readFileSync('../金山中学校园沙盘.html','utf8'),gzipSync(bytes,{level:8}).toString('base64'),ref)
  writeFileSync('汕头市金山中学·实景重建构件.glb',bytes)
  writeFileSync('../汕头市金山中学·实景重建沙盘.html',page)
  return
 }
 const targets=['../金山中学校园沙盘.html','../site/index.html']
 const marker=/<script id="sculta-zone" type="application\/octet-stream">[^<]*<\/script>/
 const txt=bytes.length?gzipSync(bytes,{level:9}).toString('base64'):''
 const results=targets.map(p=>{
  const s=readFileSync(p,'utf8')
  if(!marker.test(s)||!txt)throw Error('未找到全校沙盘的模型嵌入点 '+p)
  return s.replace(marker,'<script id="sculta-zone" type="application/octet-stream">'+txt+'</script>')
 })
 targets.forEach((p,i)=>writeFileSync(p,results[i]))
 console.log('全校模型嵌入大小',txt.length)
}
