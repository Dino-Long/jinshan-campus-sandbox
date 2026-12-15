// 电教楼、五一球场。翼楼与电教楼相接，招牌朝向两块球场。
// 平面参考校园平面图、卫星图。立面参考视频 13–17 秒，场边参考五一球场羊蹄甲及实验楼往校道方向视频。
import {execFileSync} from 'node:child_process'
import {ShapePath,ExtrudeGeometry} from 'three'
const {PI,cos,sin,hypot,atan2,ceil}=Math
export function characters(words='汕头金中'){
 // 取已安装字体的矢量外轮廓，三维挤出后不再依赖本地字体。
 const ps=`$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Add-Type -AssemblyName System.Drawing
$ff=New-Object Drawing.FontFamily('Microsoft YaHei')
foreach($char in '${words}'.ToCharArray()){
 $p=New-Object System.Drawing.Drawing2D.GraphicsPath
 $p.AddString([string]$char,$ff,1,[single]400,[Drawing.PointF]::Empty,[Drawing.StringFormat]::GenericTypographic)
 $p.Flatten($null,[single]0.85)
 $q=$p.PathPoints
 $types=$p.PathTypes
 $arr=for($j=0;$j -lt $q.Length;$j++){
  ,@($q[$j].X,$q[$j].Y,$types[$j])
 }
 [Console]::WriteLine((ConvertTo-Json -InputObject $arr -Depth 4 -Compress))
 $p.Dispose()
}
$ff.Dispose()`
 const data=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true}).toString().trim()
 return data.split(/\r?\n/).map(line=>{
  const p=new ShapePath()
  for(const [x,y,t] of JSON.parse(line)){
   if(!(t&7))p.moveTo(x/100,-y/100)
   else p.lineTo(x/100,-y/100)
   if(t&128)p.currentPath.closePath()
  }
  const g=new ExtrudeGeometry(p.toShapes(false),{depth:.235,bevelThickness:.012,bevelSize:.012,bevelSegments:1})
  g.center()
  const v=g.attributes.position
  return {p:v.array,n:g.attributes.normal.array,i:Array.from({length:v.count},(_,i)=>i)}
 })
}

function roof({group,ref,mat,box,beam,rod,solid}){
 const b=ref.buildings.find(b=>b.id==='media')
 const [[x,z],[X,Z]]=b.outline.slice(2),length=hypot(X-x,Z-z)
 const a=atan2(Z-z,X-x),u=[cos(a),0,sin(a)],out=[-sin(a),0,cos(a)]
 // 所有屋顶构件随最上层拆解，屋檐沿斜向轮廓定位。
 const at=(s,h,d)=>[(x+X)/2-b.x+u[0]*s+out[0]*d,h,(z+Z)/2-b.z+u[2]*s+out[2]*d]
 const B=(color,s,h,d,w,H,D)=>box(color,...at(s,h,d),w,H,D,a)
 const steel=mat(4,0x303536),white=0xeee7dc,rose=0xc89784
 const bay=length/8
 for(let i=0;i<b.floors;i++){
  group('media/'+i)
  for(let k=0;k<8;k++){
   const s=(k-3.5)*bay
   const cream=k===0||k===7?white:rose
   B(cream,s,.45,.073,bay-.18,.85,.125)
   B(cream,s,2.82,.076,bay-.18,.429,.137)
   B(white,s,.893,.136,2.91,.095,.285)
   B(white,s-bay*.5,1.59,.136,.177,3.18,.321)
   if(i&&k%2===1){
    B(0xc0c2be,s+.54,.52,.323,.88,.57,.48)
    B(0x728284,s+.45,.52,.568,.526,.413,.039)
    for(let j=-2;j<=2;j++)B(white,s+.45,.52+.071*j,.597,.514,.019,.024)
   }
  }
  B(white,0,3.14,.188,length+.07,.15,.42)
 }
 const h=b.floorHeight
 B(white,0,h+.44,.12,24.9,.44,.494)
 B(0xa9522b,0,h+.662,.31,25.1,.124,.84)
 for(let i=-66;i<=66;i++)rod(0xce7742,at(i*.19,h+.787,-.091),at(i*.19,h+.685,.746),.063,7)
 const line=(p,q,w=.071)=>beam(steel,at(...p),at(...q),w)
 const y=h+1.47
 for(const t of [-9,-4.5,0,4.5,9]){
  for(const d of [-.72,-3.32])B(0xada79d,t,h+.21,d,.56,.44,.64)
  line([t,h+.33,-.72],[t,y+3.95,-.72],.126)
  line([t,h+.33,-3.32],[t,y+3.81,-.72],.097)
  line([t,h+.33,-3.32],[t,y+1.97,-.72],.091)
  line([t,h+.37,-3.32],[t,h+.37,-.72],.098)
 }
 for(let i=0;i<=4;i++)line([-9,y+.98*i,-.61],[9,y+.98*i,-.61],.072)
 for(let i=0;i<16;i++){
  const t=-9+1.125*i
  line([t,y,-.61],[t,y+3.92,-.61],.047)
  if(i%4===0)line([t,y,-.71],[t+4.5,y+3.92,-.71],.056)
 }
 characters().forEach((g,j)=>{
  // 前后字面均有实体厚度。背面贴靠钢架的横梁。
  solid(0xce101b,g,at((j-1.5)*4.5,y+1.96,-.421),1.128,1.128,1,u,[0,1,0],out)
 })
}

// 场地标高沿用 fieldY(0) 的轮廓中位数计算，校道与面层共边。
function fieldHeight(ref){
 const {grid,minX,maxZ,step}=ref.terrain
 const values=ref.areas.find(a=>a.id===0).outline.map(([x,z])=>{
  const u=(x-minX)/step,v=(maxZ-z)/step,i=Math.floor(u),j=Math.floor(v)
  const row=k=>grid[k][i]+(u-i)*(grid[k][i+1]-grid[k][i])
  return row(j)+(v-j)*(row(j+1)-row(j))
 }).sort((a,b)=>a-b)
 return values[Math.floor((values.length-1)/2)]+.18
}
function courts(ctx,Y){
 const {mat,group,block,box,ring,cyl,rod,beam,wall,poly,paving,stone,grass}=ctx
 const stripe=0xeeeada,white=0xeae8df,red=mat(19,0xb64d44),rim=0xbc3e19
 group('07 五一球场 · 双篮球场和四组篮架')
 block(wall,114,Y-.068,-100.45,38.04,12.5,33.14)
 block(red,114,Y,-100.45,38.04,.084,33.14)
 const z=-100.45
 const mark=(x,Z,w,d)=>block(stripe,x,Y+.049,Z,w,.014,d)
 const band=(x,Z,r,start,end)=>{
  const count=ceil((end-start)*r/.42),p=i=>[x+r*cos(start+(end-start)*i/count),Y+.042,Z+r*sin(start+(end-start)*i/count)]
  for(let i=0;i<count;i++)beam(stripe,p(i),p(i+1),.059,.016)
 }
 for(const x of [106.28,123.31]){
  block(mat(19,0x318266),x,Y+.016,z,16.42,.065,30.32)
  cyl(red,x,Y+.023,z,1.81,.019,48)
  ring(stripe,x,z,1.84,1.84,.061,Y+.049,.016,48)
  mark(x,z,15.12,.068)
  for(const s of [-1,1]){
   mark(x+7.5*s,z,.063,28.07)
   mark(x,z+14*s,15.1,.063)
   block(red,x,Y+.033,z+11.1*s,4.9,.025,5.8)
   mark(x,z+8.2*s,4.94,.061)
   ring(stripe,x,z+8.2*s,1.81,1.81,.063,Y+.049,.014,40)
   for(const t of [-1,1]){
    mark(x+t*2.45,z+11.1*s,.061,5.8)
    mark(x+t*6.6,z+12.5*s,.062,3.07)
    for(let j=0;j<4;j++)mark(x+t*2.56,z+s*(9+j*1.05),.22,.065)
   }
   const a=Math.acos(6.6/6.75)
   band(x,z+12.94*s,6.75,s>0?PI+a:a,s>0?2*PI-a:PI-a)
   const p=(u,h,v)=>[x+u,Y+h,z+s*v]
   box(white,...p(0,1.26,15.86),.235,2.52,.216)
   box(0xd6dad1,...p(0,.09,15.86),.61,.18,.63)
   beam(white,p(0,2.43,15.86),p(0,3.56,12.86),.238,.216)
   for(const t of [-1,1])rod(white,p(0,3.12,13.94),p(.72*t,3.19,12.86),.047)
   box(mat(13,0x677f88),...p(0,3.49,12.81),1.81,1.081,.055)
   for(const t of [-1,1]){
    box(white,...p(.89*t,3.49,12.78),.044,1.1,.079)
    box(white,...p(0,3.49+.53*t,12.78),1.81,.044,.079)
    box(white,...p(.303*t,3.283,12.758),.039,.47,.04)
    box(white,...p(0,3.283+.22*t,12.758),.64,.04,.04)
   }
   box(rim,...p(0,3.05,12.66),.14,.063,.246)
   ring(rim,x,z+s*12.344,.244,.244,.026,Y+3.065,.044,28)
   for(let k=0;k<12;k++)for(const t of [-1,1]){
    const net=(j,r,y)=>p(r*cos(j*PI/6),y,12.344+r*sin(j*PI/6))
    rod(0xf1efe7,net(k,.222,3.034),net(k+t*1.5,.136,2.651),.006,5)
   }
  }
 }
 // 西侧的小型体能训练区、白色矮墙和墨绿围网。
 const mesh=mat(4,0x284a3c),blue=mat(4,0x269db6)
 block(mat(19,0x498980),96.48,Y+.016,z,2.96,.06,32.88)
 // 北门外的廊前铺地顺电教楼的斜立面收口。侧门与训练区之间留出通道。
 group('29 五一楼旁 · 廊前铺地和树池')
 poly(paving,[[99,-75.68],[129.13,-80.81],[129.07,-81.78],[99,-81.78]],46.855,7.1)
 block(paving,101.29,Y-.014,-83.61,4.44,7.2,1.06)
 for(const [a,b] of [[94.91,99.31],[103.33,133.02]]){
  block(stone,(a+b)/2,Y+.167,-82.78,b-a,7.25,2.31)
  block(grass,(a+b)/2,Y+.206,-82.78,b-a-.22,.095,2.03)
 }
 for(const x of [94.4,133.46])for(const [a,b] of (x<100?[[-116.96,-104.51],[-101.47,-93.1]]:[[-116.96,-111.61],[-108.37,-84.02]])){
  block(stone,x,Y-.07,(a+b)/2,1.77,8.7,b-a)
  block(grass,x,Y-.017,(a+b)/2,1.6,.11,b-a-.18)
 }
 group('07 五一球场 · 双篮球场和四组篮架')
 function fence(x,z,X,Z){
  const span=hypot(X-x,Z-z),n=ceil(span/3.14)
  const p=(t,h)=>[x+(X-x)*t,Y+h,z+(Z-z)*t]
  beam(white,p(0,.229),p(1,.229),.183,.484)
  beam(mesh,p(0,.477),p(1,.477),.202,.066)
  for(let k=0;k<=n;k++)rod(mesh,p(k/n,.41),p(k/n,4.14),.043)
  for(let k=0;k<=14;k++)beam(mesh,p(0,.55+k*.253),p(1,.55+k*.253),.013,k%7?.017:.052)
  const m=ceil(span/.249)
  for(let k=1;k<m;k++)beam(mesh,p(k/m,.48),p(k/m,4.09),.014,.014)
 }
 for(const a of [[95.18,-116.89,95.18,-104.51],[95.18,-101.47,95.18,-84.01],[95.18,-116.89,102.13,-116.89],[105.58,-116.89,132.87,-116.89],[132.87,-116.89,132.87,-111.68],[132.87,-108.35,132.87,-84.01],[95.18,-84.01,99.26,-84.01],[103.41,-84.01,132.87,-84.01]])fence(...a)
 for(const [Z,h,d] of [[-94.24,2.05,2.51],[-98.46,1.68,2.14],[-106.22,2.34,1.47],[-110.31,1.08,2.11]]){
  for(const t of [-1,1]){
   cyl(blue,96.45,Y+h/2,Z+t*d*.5,.048,h,8)
   cyl(0x62787c,96.45,Y+.07,Z+t*d*.5,.094,.153,8)
  }
  const n=h===2.34?7:1
  for(let i=1;i<=n;i++)rod(blue,[96.45,Y+h*i/n,Z-d/2],[96.45,Y+h*i/n,Z+d/2],.036)
 }
}

// 实拍中羊蹄甲在蓝色肋木后方，树冠略高于邻树，花落集中在围网边。
function bauhinia({mat,veg,group,rod,cyl,ball,quad,block},Y){
 group('10 五一球场 · 羊蹄甲')
 let state=210423
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const colors=[0xf9c8db,0xe992b8,0xeaa0be,0xf7d3dd,0xd878a4]
 const bark=mat(10,0x685042)
 const X=94.62,Z=-106.29
 const p=(x,y,z)=>[X+x,Y+y,Z+z]
 block(0xa69983,X,Y-.03,Z,1.01,7.82,3.46)
 cyl(mat(10,0x72604f),X,Y+1.34,Z,.226,2.86,10)
 cyl(0xece3cc,X,Y+.47,Z,.232,.94,10)
 function spray(center,scale,angle){
  const [x,y,z]=center,s=sin(angle),c=cos(angle)
  const q=(u,v,w)=>[x+(u*c+v*s)*scale,y+w*scale,z+(u*s-v*c)*scale]
  const col=mat(5,colors[Math.floor(rand()*colors.length)])
  quad(col,q(-1,0,0),q(0,0,-.65),q(1,0,0),q(0,0,.91),true)
  quad(col,q(0,-.83,.3),q(0,0,-.79),q(0,.88,.3),q(0,0,.91),true)
  quad(col,q(-.7,0,.153),q(0,-.9,.25),q(.71,0,.22),q(0,.9,.26),true)
 }
 for(let i=0;i<11;i++){
  const a=i*2.4,r=.8+2.37*(i/11),h=9.12-2.75*(i/11)+.62*rand()
  const at=(d,y,da=0)=>p(d*r*cos(a+da),y,d*r*sin(a+da))
  const base=at(0,1.76+rand()*.99),joint=at(.42,4.7+rand()*.87)
  rod(bark,base,joint,.091,7)
  for(let j=0;j<4;j++){
   const da=(j-1.5)*.328,tip=at(.85+.22*rand(),h+rand()-.52,da)
   rod(bark,joint,tip,.047,6)
   for(let k=0;k<7;k++){
    const t=rand()*6.28,d=.29+rand()*.61
    const q=[tip[0]+d*cos(t),tip[1]+rand()*1.45-.44,tip[2]+d*sin(t)]
    rod(bark,tip,q,.017,5)
    if(k%3===0)ball(mat(5,0x7e8b49),q[0],q[1]-.16,q[2],.27,.19,.25,6)
    for(let f=0;f<14;f++){
     const u=rand()*6.28,v=rand()-.5,b=(.16+.3*rand())*(1-v*v)
     spray([q[0]+cos(u)*b,q[1]+v*.78,q[2]+sin(u)*b],.07+rand()*.095,u)
    }
   }
  }
 }
 for(let i=0;i<176;i++){
  const x=95.36+rand()*rand()*3.38,z=Z+(rand()-.5)*7.36
  quad(mat(5,colors[i%5]),[x,Y+.029,z-.026],[x-.034,Y+.03,z],[x,Y+.032,z+.026],[x+.034,Y+.031,z],true)
 }
 for(const [x,z,h,r] of [[94.04,-112.81,8.72,3.54],[94.28,-99.65,8.84,3.67],[94.71,-93.88,9.84,3.18],[129.65,-82.65,7.56,2.62],[123.81,-82.32,7.49,2.83],[111,-82.34,7.96,3.18],[106.1,-82.23,7.44,2.51],[133.42,-96,8.86,3.17],[133.42,-103.28,9.55,3.27]]){
  block(0x79874b,x,Y-.048,z,1.28,7.26,1.29)
  veg.push([x,Y-.31,z,h,r])
 }
}
export function media(ctx){
 const Y=fieldHeight(ctx.ref)
 roof(ctx)
 courts(ctx,Y)
 bauhinia(ctx,Y)
}
export function mediaPage(source){
 function edit(a,b){
  if(!source.includes(a))throw Error('五一球场模板变动 '+a)
  source=source.replace(a,()=>b)
 }
 edit("if(area.id===10)continue;",`if(area.id===0){
            labelAnchors.push({name:'五一球场',position:[114,N+1.44,-100.45],layer:'sports'});
            continue;
          }
          if(area.id===10)continue;`)
 // 原校道从场地下穿过。以围网三处门和红砖路口接回道路网。
 edit('route(3,[141,-110,44.18],[131,-110,44],[121,-110,43.3],[116,-117,41.46],[116,-125,39.7]',`route(3,[141,-110,44.18],[133,-110,N],[132,-110,N]);
      route(3,[101.34,-85,N],[101.34,-83.36,N],[101.34,-81.76,46.87],[101.34,-77.1,46.87]);
      route(3,[103.86,-116.3,N],[103.86,-119.15,N],[105.42,-119.15,N],[118.59,-119.15,40.13],[120.18,-119.15,40.13],[120.18,-121.44,40.13],[116,-125,39.7]`)
 edit('const canPlant = (x, z) =>','const canPlant = (x, z) => !(x>92&&x<135&&z> -120&&z< -78) &&')
 edit('const lowered=Math.min(height,',`if(x>91&&x<138&&z> -122&&z< -76)height=Math.min(height,N-.89);
        if(x>99&&x<126&&z> -127&&z< -112)height=Math.min(height,39.35);
        const lowered=Math.min(height,`)
 const views=[
  {name:'电教楼',eye:[108,64.7,-108.71],target:[114,57.61,-77],portraitEye:[104,70,-125],portraitFov:62},
  {name:'五一球场',eye:[113.51,74.46,-132.4],target:[114.6,47.88,-99],portraitEye:[113,92,-142],portraitFov:74},
  {name:'羊蹄甲',eye:[109.85,48.1,-100.2],target:[94.64,51.54,-106.21],portraitEye:[107.45,48.12,-103.05],portraitFov:60}
 ]
 edit('{"name":"高三楼","eye"',views.map(v=>JSON.stringify(v)).join(',\n    ')+',\n    {"name":"高三楼","eye"')
 return source
}
