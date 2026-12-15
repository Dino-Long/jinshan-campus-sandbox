// 全校 Sculta 构件库。楼层使用局部坐标，平移及标高由沙盘按楼层恢复。
// 复用实拍校正过的开间、柱位和退台；墙体、筒体和窗框均在构建时由 Sculta 生成。
import {hillside} from './hillside.mjs'
export function school({ref,sc,solid,beam,box,mat,pts,F,group,quad,photos=false}){
 const {PI,cos,sin,hypot,atan2}=Math
 const westAngle=-PI*.4,aFront={x:170.57,z:61.4,angle:.1013,bay:34.8/9}
 const courtWing=[[61.61,-51.02],[84.24,-50.19],[86.7,-47.18],[86.43,-28.41],[98.49,-28.13],[98.22,-54.8],[62.03,-54.8]]
 const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
 const oval=(x,z,w,d,n)=>Array.from({length:n},(_,i)=>[x+w*cos(i*2*PI/n),z+d*sin(i*2*PI/n)])
 const shadow=0x465563,brass=0x8b503b,glass=mat(13,0x3b5460),ivory=0xf6efe2
 const cladding={school:0xebe9e1,office:0xf4eadc,stone:0xeee9df,granite:mat(14,0xb0a291),red:0xb36046,venue:0xedece5,dorm:0xe8d5b6,dining:0xe1e4dd,canteen:0xf5e4d1,west:0xf1eae0}
 function color(b,t){
  if(t===undefined)return cladding[b.style]??ivory
  if(t===.087)return b.style==='granite'?0xc4baaa:ivory
  if(b.id==='admin')return ({.266:0x59848b,.445:0x814636,.625:shadow,.805:0x537845})[t]??ivory
  if(b.id==='canteen2')return ({.266:0x51763b,.445:0xe35d7a,.625:glass,.805:0x87928b})[t]??ivory
  if(b.style==='west'||b.style==='granite')return ({.112:0xb2b2ac,.215:0x8c928c,.445:brass,.625:shadow,.725:glass,.805:0xbc392e,.822:0x8f9898,.94:0xd5d5cd})[t]??ivory
  if(b.id==='hall'&&t===.445)return 0x924732
  return ({.152:0xc38f5b,.266:glass,.445:0xa54d32,.625:shadow,.805:0xc43b36,.905:0xe3ae9e})[t]??ivory
 }
 // 以三条局部轴记录变换，避免把同一个 Sculta 原型重复求解。
 class Part{
  constructor(draw){this.draw=draw;this.p=[0,0,0];this.ax=[[1,0,0],[0,1,0],[0,0,1]]}
  translate(x,y,z){this.p=this.p.map((v,i)=>v+[x,y,z][i]);return this}
  map(f){this.p=f(this.p);this.ax=this.ax.map(f);return this}
  rotateX(a){return this.map(([x,y,z])=>[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)])}
  rotateY(a){return this.map(([x,y,z])=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)])}
  rotateZ(a){return this.map(([x,y,z])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z])}
  scale(X,Y,Z){return this.map(([x,y,z])=>[X*x,Y*y,Z*z])}
  toWorld(x,y,z){return this.p.map((v,i)=>v+x*this.ax[0][i]+y*this.ax[1][i]+z*this.ax[2][i])}
  emit(c,shape,w,h,d){
   let lens=this.ax.map(a=>hypot(...a))
   solid(c,shape,this.p,w*lens[0],h*lens[1],d*lens[2],...this.ax.map((v,i)=>v.map(n=>n/lens[i])))
  }
 }
 const cuboid=sc('box(1,1,1)')
 function blockPart(w,h,d){return new Part(function(c){this.emit(c,cuboid,w,h,d)})}
 function orbPart(r,n){return new Part(function(c){this.emit(c,'sphere(1,segs='+Math.max(8,n)+')',r,r,r)})}
 function drumPart(rTop,rBase,h,n,levels,open,start,angle){
  if(angle===PI){
   const profile=Array.from({length:n/2+1},(_,k)=>[sin(start+angle*k/(n/2)),cos(start+angle*k/(n/2))])
   return new Part(function(c){this.emit(c,extrusion(profile),rBase,h,rBase)})
  }
  const shape=rBase===rTop?'cyl(1,1,segs='+n+')':'cone(1,'+F(rTop/rBase)+',1,segs='+n+')'
  return new Part(function(c){this.emit(c,shape,rBase,h,rBase)})
 }
 function hoopPart(radius,tube,m,n,arc=2*PI){
  return new Part(function(c){
   const p=k=>this.toWorld(radius*cos(k*arc/n),radius*sin(k*arc/n),0)
   for(let k=0;k<n;k++)beam(c,p(k),p(k+1),tube,tube,6)
  })
 }
 // Part 的原点在体块中心。extrude2d 使用上下界，必须与盒体和圆柱一致。
 const profiles=new Map()
 function extrusion(ring){
  const key=pts(ring.map(([x,z])=>[x,-z]))
  if(!profiles.has(key)){
   const g=sc('extrude2d('+key+',-0.5,0.5)')
   const ys=g.p.filter((_,k)=>k%3===1)
   if(Math.min(...ys)!==-.5||Math.max(...ys)!==.5)throw Error('轮廓挤出标高异常')
   profiles.set(key,g)
  }
  return profiles.get(key)
 }
 const paint=(g,[tone])=>{g.tone=tone;return g}
 function prism(ring,y,h,blank=false,closed=[]){
  return new Part(function(c,b,i){
   this.emit(c,extrusion(ring),1,h,1)
   if(!blank)windows(this,b,i,ring,h,closed)
  }).translate(0,y+h/2,0)
 }
 function windows(part,b,i,ring,h,closed){
  const positive=Math.sign(ring.reduce((a,[x,z],k)=>{let [X,Z]=ring[(k+1)%ring.length];return a+x*Z-z*X},0))
  const dorm=['dorm','west'].includes(b.style),lab=b.id==='lab',hall=b.id==='gym',old=b.id==='dorm-a'
  const longest=ring.map(([x,z],k)=>{let [X,Z]=ring[(k+1)%ring.length];return hypot(X-x,Z-z)})
  const front=longest.indexOf(Math.max(...longest))
  for(let k=0;k<ring.length;k++){
   if(closed.includes(k))continue
   const [x,z]=ring[k],[X,Z]=ring[(k+1)%ring.length],len=longest[k]
   if(len<2.46||b.id==='canteen1'&&(k===2||!i&&k===3)||b.id==='media'&&k===0||lab&&k===2&&!i)continue
   if(b.id==='teach2'&&x>83&&x<91&&X<91&&z>=-47.2&&Z>=-47.2)continue
   if(old&&Z>6.9&&z>6.9)continue
   const dx=(X-x)/len,dz=(Z-z)/len,at=(u,v,y)=>part.toWorld(x+dx*u+dz*v*positive,y-h/2,z+dz*u-dx*v*positive)
   const A=at(0,0,0),B=at(len,0,0),rot=atan2(B[2]-A[2],B[0]-A[0])
   const draw=(u,v,y,w,H,t,c)=>box(c,...at(u,v,y),w,H,t,rot)
   const n=hall?1:lab&&k===2?6:old&&len>34?9:Math.max(1,Math.round(len/(old?4.3:3.8))),bay=len/n
   const trim=old?0x855340:b.id==='red'?0xe9be92:dorm?0xf9eed4:0xecebe6
   // 高一楼两端的楼梯间为窄窗，中部两列小方孔透光。
   if(b.id==='teach1'&&(k===3||k===7)){
    for(let s of [-1,1]){
     const u=len/2+s*3.02
     draw(u,.1,1.62,1.49,2.03,.21,trim)
     draw(u,.21,1.62,1.21,1.79,.055,glass)
     draw(u,.248,1.62,.067,1.79,.06,trim)
     draw(u,.248,2.08,1.27,.068,.06,trim)
     draw(u,.23,.615,1.66,.09,.49,0xaaa29a)
     draw(len/2+s*4.27,.14,h/2,.34,h,.39,ivory)
     if(i===6||i===5)for(let j=0;j<2;j++)draw(len/2+s*.68,.12,1.1+j*.95,.46,.48,.08,glass)
     if(i===6)draw(len/2+s*3.02,.2,h-.31,1.91,.25,.74,ivory)
    }
    if(!i){
     draw(len/2,.14,1.31,2.56,2.61,.24,glass)
     draw(len/2,.28,1.31,.11,2.61,.075,trim)
     draw(len/2,.88,2.76,4.28,.18,1.92,ivory)
    }
    continue
   }
   if(hall){
    draw(len/2,.045,4.24,len-.28,4.89,.105,glass)
    for(let y of [2.86,4.33,5.9])draw(len/2,.14,y,len-.21,.075,.094,0x9baaa6)
    for(let j of [1,2])draw(len*j/3,.146,4.25,.074,4.8,.08,trim)
    if(k>=16&&k<20)draw(len/2,1.12,3.29,len+.32,.26,2.55,0xe1dbc9)
    continue
   }
   for(let j=0;j<n;j++){
    if(old&&len>34&&j===5)continue
    const u=(j+.5)*bay,entry=!i&&front===k&&j===Math.floor((n-1)/2)
    if(entry&&!(photos&&b.id==='canteen1')&&!['teach1','teach2','admin','dorm-a','west-m','west-k','canteen2','planetarium'].includes(b.id))continue
    let w=Math.min(bay-.43,old||b.id==='admin'?1.43:dorm?1.82:b.id==='planetarium'?1.55:lab?3.04:2.65)
    const H=old||b.id==='admin'?1.86:Math.min(h*.52,2.14),mid=h*.303+H*.5
    const c=mat(13,j%3===0?0x435c67:0x374b59)
    if(b.id==='admin'){
     draw(u,.074,mid,w+.19,H+.14,.16,0xe8eceb)
     draw(u,.163,mid,w,H,.052,c)
     draw(u,.2,mid,.064,H,.05,0x39474e)
     draw(u,.21,mid+.43,w,.07,.056,0x39474e)
     draw(u,.216,mid-H*.5-.057,w+.31,.12,.38,0xccd3cf)
     continue
    }
    draw(u,.032,mid,w+.16,H+.16,.077,old?0x885440:0x899797)
    draw(u,.085,mid,w,H,.049,c)
    draw(u,.134,mid+H*.235,w+.04,.055,.052,trim)
    draw(u,.13,mid,.056,H,.051,trim)
    if(w>2.39)for(const side of [-1,1])draw(u+w*.328*side,.128,mid,.044,H,.045,trim)
    if(old||b.id==='red'||b.id==='teach2'||lab&&k===2)draw(u,.15,mid-H/2-.09,w+.35,.104,.32,trim)
    if(b.id==='red')draw(u,.145,mid+H/2+.12,w+.44,.16,.27,0xeaceac)
   }
  }
 }
 function facadeDetails(b, level, height, parts) {
   const cream = 0.087, glass = 0.266, clay = 0.445, slate = 0.625;
   const top = level === b.floors - 1;
   function add(geometry, x, y, z, tint = cream) {
     parts.push(paint(geometry.translate(x - b.x, y, z - b.z), [tint, 0.972]));
   }
   function block(x, y, z, width, rise, depth, tint = cream, angle = 0) {
     add(blockPart(width, rise, depth).rotateY(angle), x, y, z, tint);
   }
   function gallery(a, end, columns, depth) {
     const dx = end[0] - a[0], dz = end[1] - a[1];
     const length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx);
     function beam(t, offset, y, width, rise, thickness, tint) {
       block(a[0] + dx*t - dz*offset/length, y,
         a[1] + dz*t + dx*offset/length, width, rise, thickness, tint, angle);
     }
     if(b.id==='lab'&&a===b.outline[2]){
         // 面向广场的六开间柱廊，底层入口留空，上层栏板后退。
         const bay=length/6;
         beam(.5,depth/2,.085,length+.18,.17,depth+.32);
         beam(.5,depth/2,height-.16,length+.58,.32,depth+.55);
         beam(.5,depth+.26,height-.075,length+.62,.11,.21,slate);
         for(let k=0;k<=6;k++){
           const t=k/6;
           beam(t,depth,height/2,.55,height,.59);
           beam(t,depth,height-.38,.75,.14,.72);
           if(!level)beam(t,depth,.38,.74,.76,.78);
           if(k===6)continue;
           const mid=t+1/12;
           if(level){
             beam(mid,depth-.22,.56,bay-.5,.91,.19);
             beam(mid,depth-.22,1.04,bay-.48,.09,.26,slate);
             beam(mid,depth-.22,1.18,bay-.52,.055,.06);
             for(const f of [-1,0,1])beam(mid+f/20,depth-.22,1.12,.044,.15,.044);
           }else{
             beam(mid,.18,1.37,bay-.46,2.56,.19,glass);
             for(const f of [-1,0,1])beam(mid+f/21,.3,1.37,.075,2.55,.07,slate);
             beam(mid,.3,2.2,bay-.46,.08,.09,slate);
           }
         }
         if(top)beam(.5,depth/2,height+.05,length+.84,.14,depth+1.05);
         return;
       }
       beam(0.5, depth/2, 0.13, length+0.08, 0.26, depth+0.14);
     beam(0.5, depth, 0.57, length+0.08, 0.72, 0.15);
     beam(0.5, depth, 1.08, length, 0.07, 0.09, slate);
     beam(0.5, depth/2, height-0.12, length+0.1, 0.24, depth+0.2);
     for (let j=0; j<columns; j++) beam(j/columns, depth-0.12, height/2, 0.24, height, 0.26);
   }
   // 沿原有轮廓逐边布置窗台、板带和设备，统一随本层移动。
   const residence=b.style==='dorm';
   const ribbed=b.id==='lab'||b.id==='activity'||b.id==='canteen1';
   if(residence||ribbed||['clinic','media','teach1','red'].includes(b.id)){
     const ring=b.outline;
     const orientation=Math.sign(ring.reduce((sum,[x,z],i)=>{
       const [X,Z]=ring[(i+1)%ring.length];return sum+x*Z-X*z;
     },0));
     const lengths=ring.map(([x,z],j)=>Math.hypot(ring[(j+1)%ring.length][0]-x,ring[(j+1)%ring.length][1]-z));
     const front=lengths.indexOf(Math.max(...lengths));
     ring.forEach(([x,z],j)=>{
       const [X,Z]=ring[(j+1)%ring.length],len=lengths[j];
       if(len<1||b.id==='media'&&j===0)return;
       const dx=(X-x)/len,dz=(Z-z)/len,a=-Math.atan2(dz,dx);
       const trim=(u,v,y,w,d,r,t=cream)=>block(x+u*dx+orientation*dz*v,y,z+u*dz-orientation*dx*v,w,r,d,t,a);
       const count=Math.max(1,Math.round(len/3.8)),bay=len/count;
       trim(len/2,.05,height-.11,len+.04,.25,.22);
       if(top&&!b.roof&&b.id!=='teach1'&&b.id!=='red'){
         trim(len/2,-.03,height+.26,len+.13,.24,.54);
         trim(len/2,-.04,height+.56,len+.24,.37,.08,slate);
       }
       if(b.id==='teach1'&&[4,5,6].includes(j))return;
       if(b.id==='lab'&&j===2)return;
       // 临夹道一侧的白色框架、粉色窗下墙与顶层透空檐架。
         if(b.id==='canteen1'&&j===2){
           if(photos&&!level)return;
           for(let k=0;k<count;k++){
             const u=(k+.5)*bay;
             trim(u,.125,height*.56,bay-.31,.14,1.78,glass);
             for(let m=-1;m<=1;m++)trim(u+m*bay*.22,.23,height*.56,.055,.08,1.83);
             trim(u,.24,height*.68,bay-.29,.08,.057);
             trim(u,.16,.86,bay-.26,.15,.84,.905);
             trim(k*bay,.22,height/2,.29,.37,height);
             if(level>=2&&k%2===1){
               trim(u-.45,.46,1.03,.94,.49,.56);
               trim(u-.45,.727,1.03,.45,.047,.43,slate);
             }
             if(top)trim(k*bay,.2,height+.88,.28,.31,1.76);
           }
           if(top){
             trim(len,.2,height+.88,.28,.31,1.76);
             trim(len/2,.2,height+1.76,len+.32,.36,.25);
           }
           return;
         }
         if(!photos&&b.id==='canteen1'&&j===3&&!level){
           const u=len/2;
           trim(u,.125,1.73,4.12,.26,2.73,slate);
           for(const off of [-1.96,-.98,0,.98,1.96])trim(u+off,.28,1.72,.073,.077,2.69);
           trim(u,.28,2.61,4,.083,.089);
           trim(u,.23,.32,4.44,.53,.14);
           trim(u,.83,3.16,5.3,1.86,.18);
           for(const side of [-1,1])trim(u+side*2.42,.31,1.56,.32,.55,3.12);
           return;
         }
         if(ribbed&&len>8){
         for(let k=0;k<=count;k++)trim(k*bay,.19,height*.5,.29,.46,height);
         if(b.id==='canteen1'&&top)trim(len/2,.11,height+.88,len,.32,.28);
       }
       if(!level&&j===front&&b.id!=='teach1'&&!(photos&&b.id==='canteen1')){
         const u=(Math.floor((count-1)/2)+.5)*bay;
         trim(u,.12,1.29,2.83,.25,2.58,slate);
         for(const offset of [-1.32,0,1.32])trim(u+offset,.26,1.27,.09,.06,2.54);
         trim(u,.28,2.14,2.75,.07,.08);
         trim(u,.79,2.76,4.06,1.67,.18);
         trim(u,1.61,2.77,4.1,.09,.15,b.id==='clinic'?.805:slate);
         if(b.id==='clinic'){
           trim(u,.12,3.35,.68,.08,.2,.805);
           trim(u,.12,3.35,.2,.08,.68,.805);
         }
       }
       if(len<5)return;
       const balcony=residence&&j===front&&level>0;
       if(balcony){
         trim(len/2,.49,.08,len,1.12,.16);
         trim(len/2,1,.39,len,.14,.56);
         for(const y of [.79,1.03])trim(len/2,1,y,len,.045,.04,slate);
         for(let k=0;k<count*3;k++)trim(k*bay/3,1,.86,.035,.035,.43,slate);
       }
       for(let k=0;k<count;k++){
         const u=(k+.5)*bay;
         if(!level&&j===front&&k===Math.floor((count-1)/2))continue;
         trim(u,.085,height*.301,bay*.78,.21,.074);
         if(balcony&&k%2===0)trim(u-bay*.39,.94,height*.5,.19,.2,height);
         if(level&&j!==front&&(residence||b.id==='canteen1')&&k%3===1){
           trim(u,.21,.6,.89,.49,.56);
           const fan=drumPart(.204,.204,.048,12).rotateX(Math.PI/2).rotateY(a);
           add(fan,x+u*dx+orientation*dz*.47,.6,z+u*dz-orientation*dx*.47,slate);
         }
       }
       if(residence&&top&&j===front){
         trim(len*.23,-3.1,height+.86,3.6,3.44,1.72);
         trim(len*.23,-3.1,height+1.78,3.94,3.74,.16,slate);
         if(b.floors>=3){
           const tank=(r,h,y,t)=>add(drumPart(r,r,h,16),x+.76*len*dx-orientation*dz*2.1,y,z+.76*len*dz+orientation*dx*2.1,t);
           tank(.78,1.36,height+.68,slate);
           for(const y of [.18,.7,1.34])tank(.815,.058,height+y,cream);
         }
       }
     });
   }
   if(b.id==='gym'){
     // 椭圆体艺馆的连续檐带、竖向分格和内收屋盖。
     const r=b.w/2,d=b.d/2;
     for(let k=0;k<36;k++){
       const a=k*Math.PI/18,t=a+Math.PI/36;
       const angle=-Math.atan2(d*Math.cos(t),-r*Math.sin(t));
       const bay=2*Math.sin(Math.PI/36)*Math.hypot(r*Math.sin(t),d*Math.cos(t));
       block(b.x+r*Math.cos(a),height/2,b.z+d*Math.sin(a),.42,height,.44,cream,angle);
       for(const y of [1.1,6.84,9.55])block(b.x+r*Math.cos(t),y,b.z+d*Math.sin(t),bay+.18,.48,.62,cream,angle);
     }
     add(drumPart(.78,1,1.62,48).scale(r,1,d),b.x,height+1.33,b.z,cream);
   }
   if(b.id==='planetarium'){
     for(let k=0;k<12;k++){
       const g=hoopPart(b.w*.46,.045,5,20,Math.PI/2).scale(1,.48,1).rotateY(k*Math.PI/6);
       add(g,b.x,height+.04,b.z,slate);
     }
     add(drumPart(b.w*.475,b.w*.49,.31,36),b.x,height,b.z,slate);
   }
   if(b.id==='teach1'){
     const p=b.outline;
     // 内院三侧廊沿同一对称轴展开，首层留出穿行空间。
     for(const [i,j,n] of [[5,4,8],[7,6,8],[6,5,6]]){
       if(level)gallery(p[i],p[j],n,1.22);
       if(top){
         const [x,z]=p[i],dx=p[j][0]-x,dz=p[j][1]-z;
         block(x+dx/2,height+.25,z+dz/2,Math.hypot(dx,dz),.5,.26,cream,-Math.atan2(dz,dx));
       }
     }
   }

   if(b.id==='hall'){
     // 西端主入口，四组双扇木门，右侧两组侧门。中央留通道。
     block(72.5,-.09,102.5,40,.18,21);
     block(92.3,4.65,102.5,.4,9.3,21);
     block(52.6,4.65,94.6,.4,9.3,5.2);
     block(52.6,4.65,110.4,.4,9.3,5.2);
     block(52.6,3.4,102.5,.44,.64,10.6);
     function door(cx,cz,side,open){
       const panel=(u,v,w,h,t,offset=0)=>side?block(cx+u,v,cz+offset,w,h,t,clay):block(cx-offset,v,cz+u,t,h,w,clay);
       for(const sign of [-1,1]){
         panel(sign*1.22,1.55,.13,3.1,.4);
         if(open){panel(sign*1.12,1.5,.09,3,1.18,-.51);continue}
         panel(sign*.58,1.52,1.14,3,.14);
         for(const h of [.32,1.23,2.69])panel(sign*.58,h,1.06,.1,.09,.09);
         panel(sign*.13,1.4,.065,.43,.11,.12);
       }
     }
     for(let j=0;j<4;j++)door(52.6,98.6+2.6*j,false,j===1||j===2);
     for(const x of [57,64])door(x,112.86,true,x===57);
     for(const [a,b] of [[52.5,55.7],[58.3,62.7],[65.3,92.5]])block((a+b)/2,1.55,112.86,b-a,3.1,.38);
     block(72.5,6.2,112.86,40,6.2,.38);
     block(51.5,3.25,102.5,2.75,.25,12);
     if(photos)block(52.61,6.5,102.5,.4,5.6,10.6);
     else {
     // 拱顶整窗，每根竖梃随拱线抬升
     for(let j=0;j<24;j++){
       const z=97.1+.45*(j+.5),cap=6.45+1.77*Math.sqrt(1-((z-102.5)/5.4)**2);
       block(52.61,(cap+3.7)/2,z,.12,cap-3.7,.46,glass);
       block(52.61,(cap+9.3)/2,z,.4,9.3-cap,.46);
       block(52.46,(cap+3.7)/2,z,.12,cap-3.7,.047);
     }
     for(const h of [4.7,5.7,6.4])block(52.45,h,102.5,.12,.075,10.8);
     }
     for(let j=0;j<10;j++){
       const x=54.5+j*4;
       block(x,.48,92.2,4,.96,.4);
       block(x,4,92.2,3.72,6.1,.14,glass);
       for(let k=-3;k<=3;k++)block(x+k*.49,4,92.08,.055,6.1,.1,photos?.266:clay);
       for(let k=1;k<7;k++)block(x,k*.86+1,92.07,3.78,.07,.11,photos?.266:clay);
       block(x-1.92,4.65,92.2,.39,9.3,.67);
       block(x,7.41,92.2,4,.8,.5);
       for(let k=0;k<6;k++)for(const t of [-1,1])add(blockPart(.08,1.34,.14).rotateZ(t*.49),x-1.65+k*.66,8.39,92.15);
       block(x,9.15,92.2,4,.3,.65);
       block(x,9.19,102.5,.18,.22,21);
     }
     for(const sign of [-1,1])add(blockPart(41.5,.26,11.8).rotateX(sign*.22),72.5,height+1.25,102.45+sign*5.63,slate);
     // 礼堂木地板、羽毛球场线、屋架和舞台侧幕。
     block(70.21,.013,102.5,35.24,.024,20.23,.152);
     for(let i=0;i<4;i++){
       const cx=57.8+i*8.32;
       for(const dx of [-3.05,-2.59,2.59,3.05])block(cx+dx,.032,102.5,.047,.013,13.4);
       for(const dz of [-6.7,-5.94,-1.98,1.98,5.94,6.7])block(cx,.032,102.5+dz,6.12,.013,.047);
       for(const side of [-1,1])block(cx,.032,102.5+side*4.34,.05,.013,4.72);
       for(const side of [-1,1]){
         const truss=blockPart(.15,.21,10.64).rotateX(side*.22);
         add(truss,cx,10.22,102.5+side*5.14);
         for(let n=0;n<5;n++)add(blockPart(.1,.11,2.45).rotateX(side*(n%2?.48:-.48)),cx,9.61,102.5+side*(1+n*2));
         block(cx,8.98,102.5+side*4.38,.19,.1,3.18);
       }
       block(cx,9.1,102.5,.2,.24,20.8);
     }
     block(91.9,4.41,102.5,.19,7.66,16.45,slate);
     block(87.96,7.39,102.5,.35,.94,17,clay);
     for(const side of [-1,1]){
       for(let k=0;k<9;k++)block(88+.11*(k%2),3.82,102.5+side*(6.65+k*.23),.35,6.4,.25,clay);
       for(let k=0;k<3;k++)block(86.94+k*.32,.092*(k+1),102.5+side*7.58,.34,.184*(k+1),1.51);
     }
     block(90,.31,102.5,4.2,.62,18,clay);
     return;
   }
   if(b.id==='teach2'){
     // 排球场侧四层外廊，顶层退台延续到广场侧。
     if(level<4){
       const bay=3.12;
       for(let k=0;k<6;k++){
         const z=-47.16+bay*(k+.5),x=84.5+.21*Math.abs(k-2.5);
         block((87+x)/2,.025,z,87-x,.17,bay+.01);
         if(!level)block(84.7,-1.93,z,1.14,4.02,bay);
         block(x+.12,height/2,z-bay/2,.33,height,.31);
         block(x+.99,height-.12,z,2.26,.24,bay+.015);
         // 外廊内墙、门扇、亮窗和分格
         block(86.34,height/2,z,.22,height,bay);
         const door=z+(k%2?-.91:.91),win=z+(k%2?.53:-.53);
         block(86.19,1.24,door,.11,2.39,.93,slate);
         block(86.15,2.58,door,.075,.26,.94,glass);
         block(86.17,1.76,win,.1,1.42,1.55,glass);
         for(const d of [-.32,.32])block(86.09,1.76,win+d,.055,1.42,.046);
         block(86.09,2.16,win,.055,.052,1.56);
         block(86.08,1.04,win,.24,.08,1.68);
         if(level){
           block(x,.39,z,.2,.85,bay+.04);
           for(const y of [.18,.36])block(x-.11,y,z,.04,.072,bay+.03,clay);
           block(x,.98,z,.065,.05,bay+.02,slate);
           for(const dz of [-1.48,0,1.48])block(x,.88,z+dz,.045,.21,.045,slate);
         }
         if(level===3){
           block(x,height+.4,z,.22,.82,bay+.03);
           for(const h of [.12,.3])block(x-.12,height+h,z,.04,.075,bay+.03,clay);
         }
       }
       block(85.14,height/2,-28.49,.36,height,.34);
     }
     if(level>=4){
       block(90.42,height/2,-37.8,.23,height,18.6);
       for(let j=0;j<18;j++){
         const z=-46.54+1.02*j;
         block(90.26,1.84,z,.13,1.44,.96,glass);
         block(90.17,2.24,z,.065,.05,1);
       }
       add(drumPart(1.32,1.32,height,32),90.45,height/2,-31.2);
       if(top){
         block(90.15,height,-37.8,1.23,.44,18.9,clay);
         block(94.7,height+.12,-37.8,8.1,.19,18.7,slate);
       }
     }
     if(level===4){
       block(88.08,2.62,-31.46,5.25,.27,6.32);
       block(85.45,2.78,-31.46,.19,.36,6.38,clay);
       for(const z of [-34.39,-28.56])block(85.86,1.28,z,.31,2.56,.31);
     }
     if(level>=2){
     // 从七一楼穿过广场可正视弧形横廊。上下三条横幅随各自楼层拆开。
     const pt=t=>[102+29*t,-54.6+2.35*Math.sin(t*Math.PI)];
     for(let j=0;j<24;j++){
       const [x,z]=pt(j/24),[X,Z]=pt((j+1)/24),ang=-Math.atan2(Z-z,X-x);
       const cx=(x+X)/2,cz=(z+Z)/2,len=Math.hypot(X-x,Z-z);
       block(cx,level>2?.1:-.03,(cz-54.89)/2,1.23,level>2?.2:.1,cz+54.89);
       if(level>2||j<7||j>=17)block(cx,.52,cz,len+.03,1.04,.22,cream,ang);
       if(level>=3&&level<=5)block(cx,.54,cz+.13,len+.04,.76,.08,cream,ang);
       if(level>2?j%3===0:([0,3,6,7,17,18,21].includes(j)))block(x,height/2,z-.09,.23,height,.25);
       if(top){
         block(cx,height-.1,cz,len+.04,.3,1.46,cream,ang);
         block(cx,height+.19,cz-.09,len+.045,.39,1.31,clay,ang);
       }
     }
     for(const x of [102,131])add(drumPart(1.63,1.63,height,32),x,height/2,-54.32);
     if(top)block(114,height+.86,-59,7,1.72,4);
     if(level===2)block(116.5,1.43,-54.77,6.3,2.8,.15,slate);
     }
   }
   if (b.id === 'teach2' || b.id === 'lab') {
     b.outline.forEach((a,j) => {
       const end = b.outline[(j+1)%b.outline.length];
       const length = Math.hypot(end[0]-a[0],end[1]-a[1]);
       if(length>16 && !(b.id==="teach2"&&(level<2||a[0]>97||j===7||j===5))) gallery(a,end,Math.ceil(length/4.6),b.id==='lab'&&j===2?1.68:1.06);
     });
   }
 }

 function diningFloor(b,i,h,parts){
   const white=.087,green=.266,pink=.445,glass=.625,trim=.805;
   const put=(g,t)=>parts.push(paint(g.translate(-b.x,0,-b.z),[t,.972]));
   const box=(x,y,z,w,r,d,t=white,a=0)=>put(blockPart(w,r,d).rotateY(a).translate(x,y,z),t);
   const core=[[125,133.9],[132.49,143.09],...b.outline.slice(2,9),[125,123.9]];
   const ring=core.map(([x,z])=>[x-b.x,z-b.z]);
   parts.push(prism(ring,0,h));
   const cx=125,cz=129;
   const at=(a,r)=>[cx-r*Math.cos(a),cz+r*Math.sin(a)];
   const sweep=(r,y,w,rise,t,extent=1.47)=>{
     for(let k=0;k<32;k++){
       const a=extent*((k+.5)/16-1),[x,z]=at(a,r);
       box(x,y,z,w,rise,2*(r+w/2)*Math.tan(extent/32)+.009,t,a);
     }
   };
   const shell=[4.1,6.48,5.48,4.94,4.34][i], outer=[7.42,8.52,6.68,6.08,5.26][i];
   const fan=(r,y,d,t)=>put(drumPart(r,r,d,48,1,false,Math.PI,Math.PI).translate(cx,y,cz),t);
   fan(shell,h/2,h,white);
   fan(outer,h-.16,.32,white);
   for(let j=-4;j<=4;j++){
     const a=j*.319,[x,z]=at(a,shell+.045);
     const windowWidth=i?.76:.92;
     box(x,h*.51,z,.14,h*.77,windowWidth,glass,a);
     for(const y of [.28,.68,.84])box(x-.09*Math.cos(a),h*y,z+.09*Math.sin(a),.052,.06,windowWidth,trim,a);
     const [px,pz]=at(a+.12,shell+.23);
     box(px,h*.49,pz,.46,h*.98,.21,white,a+.12);

     const [u,v]=at(a+.133,shell+.1);
     box(u,h/2,v,.34,h,.31,white,a+.133);
   }
   if(i===0){
     box(120.64,1.52,129,.22,3.04,3.85,trim);
     for(let j=-1;j<=1;j++)box(120.5,1.55,129+1.19*j,.1,2.87,1.1,glass);
     box(120.37,2.52,129,.09,.085,3.78);
     for(const sign of [-1,1])box(119.45,2,cz+sign*3.68,.44,4,.52);
     box(118,3.04,130.75,5,.15,2.35,.625);
     for(let j=0;j<6;j++)box(115.6+j*.94,3.14,130.75,.065,.07,2.4,trim);
     for(const z of [129.75,131.75])box(115.6,1.51,z,.095,3.03,.095,trim);
     box(115.45,.59,131.15,.34,1.18,3.6);
       box(115.245,.65,131.15,.075,.81,3.49,white);
       box(115.19,1.08,131.15,.11,.088,3.56,trim);
     box(115.45,1.21,131.15,.4,.12,3.72,trim);
   }
   // 花槽、植被与栏杆并入承托它们的楼层。
   sweep(outer-.15,h+.12,.31,.46,white);
   sweep(outer-.17,h+.37,.35,.065,trim);
   sweep(outer-.02,h-.23,.085,.098,trim);
   for(let k=0;k<(photos?0:25);k++){
     const a=-1.37+k*.114;
     const [x,z]=at(a,outer+.02);
     const fall=.14+.32*(1+Math.cos(13*a+2*i));
     box(x,h+.31-fall/2,z,.075,fall,.058,green,a);
     if(k%3===1)put(orbPart(.092,6,4).translate(x,h+.34-fall,z),pink);
   }
   if(i===1||i===3){
     sweep(outer-.48,h+.91,.055,.065,trim);
     sweep(outer-.48,h+.67,.055,.045,trim);
     for(let j=-10;j<=10;j++){
       const [x,z]=at(j*.145,outer-.48);
       box(x,h+.44,z,.06,.93,.06,trim);
     }
   }
   for(let k=0;k<(photos?13:58);k++){
     const a=photos?(k-6)*.21:(k-28.5)*.049,[x,z]=at(a,outer-.33+.16*Math.sin(k*4));
     const size=(photos?.46:1)*(.14+.084*(1+Math.sin(k*1.8+i)));
     put(orbPart(size,7,5).translate(x,h+.39,z),green);
     if(!photos&&(k+2*i)%5<2)put(orbPart(.117,6,4).translate(x,h+.48+size,z),pink);
   }
   for(let j=1;j<6;j++){
     const [x,z]=core[j],[u,v]=core[j+1],len=Math.hypot(x-u,z-v),a=-Math.atan2(v-z,u-x);
     box((x+u)/2,h-.12,(z+v)/2,len+.25,.26,.39,white,a);
     if(i===b.floors-1)box((x+u)/2,h+.33,(z+v)/2,len+.16,.66,.23,white,a);
   }
   if(i===b.floors-1){
     box(137,h+.99,133,6.7,1.98,4.9);
     box(137,h+2.03,133,7.12,.18,5.32,trim);
     for(let j=0;j<10;j++)box(133.61,h+.97,131.3+j*.35,.085,1.35,.15,glass);
   }
 }

 function officeFloor(b,i,h,parts){
   const theta=Math.atan2(2.9,13.76),top=i===b.floors-1;
   const white=.087,blue=.266,wood=.445,metal=.625,leaf=.805;
   const put=(g,t)=>parts.push(paint(g.rotateY(theta).translate(129.48-b.x,0,-14.74-b.z),[t,.972]));
   const box=(x,y,z,w,r,d,t=white,angle=0)=>put(blockPart(w,r,d).rotateY(angle).translate(x,y,z),t);
   const ring=b.outline.map(([x,z])=>[x-b.x,z-b.z]);
   parts.push(prism(ring,0,h,false,[5]));
   for(const side of [-1,1]){
     for(const x of [6.83,17.62]){
       const z=x<10?0:4.96;
       box(side*x,h/2,z,.36,h,.34,blue);
       for(let j=0;j<6;j++)box(side*(x-.33),.21+j*.56,z-.05,.43,.24,.2,blue);
     }
     box(side*4.65,1.75,-.06,1.42,2.06,.16,metal);
     box(side*4.65,2.17,-.15,1.43,.07,.06);
     if(i===0)for(const x of [2.95,4.05])box(side*x,1.58,-3.1,.71,3.16,.74);
     if(i===1){
       box(side*3.47,.54,-1.06,.92,.77,.75);
       put(drumPart(.29,.29,.1,14).rotateX(Math.PI/2).translate(side*3.47,.54,-1.48),metal);
     }
   }
   box(0,1.52,-.12,4.1,2.83,.21,i===2?metal:wood);
   for(let j=-2;j<=2;j++){
     box(j*.78,1.73,-.24,.7,i===2?1.86:1.21,.06,metal);
     box(j*.78,2.47,-.28,.7,.06,.055);
   }
   if(i<2){
     const w=i?5.2:9.6,d=i?1.28:3.85;
     box(0,h-.18,-d/2,w,.36,d);
     box(0,h-.32,-d,w+.18,.09,.18,blue);
     box(0,h+.3,-d,w,.62,.16);
     box(0,h+.65,-d,w+.15,.1,.24,blue);
     for(const sign of [-1,1])box(sign*w/2,h+.3,-d/2,.15,.63,d);
   }
   // 背向广场的弧廊，分段沿切线布置栏板与花槽。
   const curve=x=>32.05+2.35*(1-x*x/196);
   for(let k=0;k<28;k++){
     const x=k-13.5,z=curve(x),a=Math.atan(4.1*x/196);
     box(x,.1,(z+29.65)/2,1.02,.2,z-29.65);
     box(x,h-.12,(z+29.65)/2,1.02,.24,z-29.65);
     box(x,.48,z,1.055,.86,.21,white,a);
     box(x,.96,z,1.055,.08,.23,blue,a);
     box(x,1.14,z,1.055,.052,.058,metal,a);
     if(k%4===0)box(x-.5,h/2,curve(x-.5)-.21,.28,h,.32);
     if(i===1&&k%4!==0){
       box(x,.99,z-.24,1,.26,.37,leaf,a);
       for(const off of [-.28,.21])put(orbPart(.21,7,5).scale(1.32,.8,1).translate(x+off,1.17+.07*Math.cos(k),z-.24),leaf);
     }
     if(k%4===1){
       box(x,1.28,29.56,1.14,2.52,.19,wood);
       box(x,2.1,29.7,.95,.53,.09,metal);
     }
     if(k%4===3)box(x,h*.5,z-.21,.06,h,.065,metal);
   }
   for(let j=0;j<ring.length;j++){
     const [x,z]=ring[j],[X,Z]=ring[(j+1)%ring.length],len=Math.hypot(X-x,Z-z),a=-Math.atan2(Z-z,X-x);
     const edge=(t,y,w,r,d,tint)=>parts.push(paint(blockPart(w,r,d).rotateY(a).translate(x+(X-x)*t,y,z+(Z-z)*t),[tint,.972]));
     edge(.5,h-.09,len+.08,.17,.24,blue);
     if(top){
       edge(.5,h+.43,len+.12,.88,.28,white);
       edge(.5,h+.89,len+.28,.13,.44,blue);
       const n=Math.ceil(len/1.45);
       for(let k=0;k<n;k++)edge(k/n,h+.77,.18,.36,.57,blue);
     }
   }
 }

 function dormDetail(b,i,h,parts){
   const top=i===b.floors-1;
   const put=(g,u)=>parts.push(paint(g,[u,.972]));
   const white=.087,grey=.625,rust=.445,glass=.725,metal=.822,frame=.94;
   if(b.id==='dorm-a'){
     // 局部横轴顺着宿舍长边，正向纵轴朝教学楼。
     const origin=[aFront.x,aFront.z], a=aFront.angle;
     const transform=g=>g.rotateY(-a).translate(origin[0]-b.x,0,origin[1]-b.z);
     const box=(x,y,z,w,r,d,t=white)=>put(transform(blockPart(w,r,d).translate(x,y,z)),t);
     const stone=(x,z,w,d)=>{
       const g=prism(rect(x,z,w,d),0,h);
       parts.push(transform(g));
     };
     stone(0,-1.6,34.8,17.2);
     for(const side of [-1,1]){
       stone(side*13.2,8.6,8.4,3.2);
       for(const xx of [11.1,15.3]){
         box(xx*side,h*.53,10.21,1.43,1.9,.12,rust);
         box(xx*side,h*.53,10.29,1.21,1.65,.06,grey);
         box(xx*side,h*.53,10.35,.065,1.7,.05,rust);
         box(xx*side,h*.53+.42,10.35,1.3,.06,.05,rust);
         box(xx*side,h*.53+1,10.41,1.75,.12,.51);
       }
       for(const z of [-6,3]){
         box(side*17.7,.61,z,.6,.58,.88);
         put(transform(drumPart(.21,.21,.07,12).rotateZ(Math.PI/2).translate(side*18.02,.63,z)),grey);
       }
     }
     const arc=x=>9.8+1.25*(1-x*x/81);
     for(let k=0;k<18;k++){
       const x=k-8.5,z=arc(x);
       box(x,.09,(z+6.92)/2,1.015,.18,z-6.92);
       const lip=(y,r,t)=>put(transform(blockPart(1.047,r,.17).rotateY(Math.atan(x*2.5/81)).translate(x,y,z+.075)),t);
       lip(.09,.18,white);lip(h-.09,.18,white);
       if(i){lip(.56,.86,white);lip(1.05,.066,grey)}
       box(x,h-.09,(z+6.92)/2,1.015,.18,z-6.92);
       
       
       if(k%3===0)box(x-.5,h/2,arc(x-.5)-.13,.24,h,.28);
     }
     for(let j=-2;j<=2;j++){
       const x=j*3.42;
       box(x,1.23,7.04,1.04,2.46,.19,rust);
       box(x,2.03,7.15,.9,.59,.045,grey);
       if(i){
     box(x,2.06,arc(x)+.18,3.53,.037,.037,grey);
         for(let k=0;k<3;k++){
           const u=x-.61+.52*k;
           if((j+k+i)%3===0)continue;
      if(i===1)box(u,1.61,arc(x)+.18,.38,.8,.055,k%2?grey:white);
         }
       }
     }
     for(const side of [-1,1]){
       box(side*9.24,h/2,10.26,.09,h,.12,grey);
       box(side*13.2,h-.16,10.31,8.48,.16,.36);
       if(i){
         box(side*13.2,.61,10.54,.9,.59,.47);
         put(transform(drumPart(.22,.22,.055,12).rotateX(Math.PI/2).translate(side*13.2,.62,10.79)),grey);
       }
     }
     const door=aFront.bay,alloy=.215;
     // 将门和挑廊放在同一窗格，护栏只装在二、三层。
     if(!i){
       box(door,1.38,-10.24,3.38,2.76,.13,grey);
       for(const side of [-1,1]){
         box(door+side*1.57,1.41,-10.37,.21,2.82,.34);
         box(door+side*.69,1.13,-10.34,1.34,2.26,.09,alloy);
         box(door+side*.69,1.43,-10.4,1.17,1.35,.045,grey);
         box(door+side*.69,.42,-10.4,1.17,.47,.045,grey);
         for(let k=1;k<6;k++)box(door+side*(.105+k*.195),1.43,-10.44,.025,1.36,.035,alloy);
         box(door+side*.12,1.06,-10.48,.039,.38,.06);
       }
       box(door,2.31,-10.38,2.89,.09,.13,alloy);
       for(let k=-4;k<=4;k++)box(door+k*.315,2.51,-10.38,.035,.4,.08,alloy);
       box(door,2.84,-10.44,3.73,.2,.6);
       box(door,.046,-10.64,3.65,.092,.88,alloy);
     }else{
       box(door,1.76,-10.25,4.32,1.92,.14,rust);
       box(door,1.76,-10.35,4.1,1.71,.08,grey);
       for(const u of [-1,0,1])box(door+u,1.76,-10.42,.072,1.76,.09,rust);
       box(door,2.18,-10.42,4.16,.076,.085,rust);
       box(door,.07,-10.61,4.65,.18,1.18);
       for(let k=-9;k<=9;k++)box(door+k*.24,.51,-11.12,.084,.79,.105);
       for(const y of [.19,.93])box(door,y,-11.12,4.59,.125,.16);
       for(const side of [-1,1])box(door+2.22*side,.55,-10.64,.15,.92,.99);
     }
     if(top){
       box(0,h+.14,0,35.35,.28,21,grey);
       box(0,h+.31,0,34.6,.08,20.2,rust);
       box(-11,h+.405,0,12,.08,20.15,grey);
       for(let j=-17;j<=17;j++)box(j,h+.36,0,.03,.03,20,grey);
       for(let j=-9;j<=9;j++)box(0,h+.36,j,34.6,.03,.03,grey);
       for(const side of [-1,1]){
         box(0,h+.52,side*10.32,35.2,.44,.22);
         box(side*17.48,h+.52,0,.22,.44,20.6);
         put(transform(drumPart(.94,.94,2,20).translate(side*10,h+1.42,3)),white);
         for(let j=0;j<5;j++)put(transform(drumPart(.97,.97,.048,20).translate(side*10,h+.56+j*.44,3)),grey);
         box(side*6,h+2.43,4,.075,4.25,.075,grey);
         box(side*6,h+3.65,4,.38,1.5,.19);
         box(side*9,h+.44,0,.11,.11,12,grey);
         for(let j=0;j<4;j++)box(side*(3+j*3),h+.71,-9,.85,.7,.53);
       }
     }
     return;
   }
   if(b.id==='west-m'){
     // U 形单体的三段外廊围合内院；入口位于后排中轴。
     const angle=westAngle;
     const place=(g,u,z,y,t=white)=>put(g.translate(u,y,z).rotateY(angle),t);
     const box=(u,z,y,w,d,r,t)=>place(blockPart(w,r,d),u,z,y,t);
     const ring=b.outline.map(([x,z])=>[x-b.x,z-b.z]);
     parts.push(prism(ring,0,h,false,[1,2,3,4,5]));
     for(const side of [-1,1]){
       // 山墙与楼板外侧腰线
       box(side*13.75,21.02,h/2,8.51,.16,h);
       if(i)box(side*12.73,21.14,.13,10.72,.19,.26);
       box(side*13.75,21.128,h-.085,8.5,.086,.14,.112);
       box(side*17.86,21.14,h/2,.108,.111,h,grey);
       box(side*18.04,4.5,.13,.16,33,.26);
     }
     for(const face of [-1,0,1]){
       const wing=face!==0;
       const bar=(u,v,y,w,d,r,t)=>wing?box(face*(9.5-v),u,y,d,w,r,t):box(u,v,y,w,d,r,t);
       const len=wing?21:15,mid=wing?10.5:0;
       bar(mid,1.05,i?.055:-.074,len,2.14,.16);
       bar(mid,1.04,h-.095,len,2.15,.19);
       if(i||wing){
         bar(mid,2.04,.46,len,.18,.76);
         bar(mid,2.04,.985,len,.05,.055,grey);
         for(let j=0;j<=len;j+=1.5)bar(mid-len/2+j,2.04,.91,.04,.05,.19,grey);
       }
       if(wing||i){
         const bays=wing?6:5;
         for(let j=0;j<bays;j++){
           const u=mid+len*((j+.5)/bays-.5);
           bar(u,.07,1.21,1.07,.15,2.37,rust);
           bar(u,.16,2.04,.91,.055,.54,glass);
           for(const side of [-1,1])bar(u+side*.535,.16,1.2,.065,.095,2.4,frame);
           for(const y of [1.75,2.35])bar(u,.16,y,1.12,.095,.07,frame);
           bar(u,.95,h-.26,.16,2.08,.16);
           bar(u+.34,.21,1.03,.09,.05,.24,metal);
           bar(u+.28,.25,1.06,.18,.052,.04,frame);
           if((j+i)%3===1)for(let k=-3;k<=3;k++)bar(u+k*.225,2.03,1.94,.085,.15,2.17,rust);
         }
       }
       if(top){
         bar(mid,1.14,h+.13,len,2.55,.27);
         bar(mid,2.39,h+.39,len,.2,.31,rust);
         bar(mid,2.36,h+.6,len,.38,.11);
       }
     }
     if(!i){
       box(0,.1,1.31,4.7,.22,2.62,glass);
       for(let j=-2;j<=2;j++)box(j*1.12,.25,1.31,.076,.085,2.62);
       box(0,.26,2.21,4.64,.08,.09);
       box(0,1.39,2.79,7.8,2.98,.22);
       box(0,2.87,2.71,7.82,.12,.16,rust);
     }
     if(top){
       put(prism(ring,h,.14,true),grey);
       for(const side of [-1,1]){
         box(side*17.96,4.5,h+.28,.16,33,.55);
         box(side*13.76,21,h+.27,8.65,.23,.55);
         box(side*13.76,21.1,h+.44,8.68,.22,.13,rust);
         box(side*13.6,3,h+.83,3.3,4,1.5);
         box(side*13.6,3,h+1.64,3.78,4.46,.18);
       }
       box(0,-11.94,h+.29,36,.21,.53);
       place(hoopPart(.99,.065,6,36),11.78,21.16,1.75,.805);
       for(const side of [-1,1])place(blockPart(.95,.12,.08).rotateZ(-side*.89),11.78+side*.28,21.19,1.92,.805);
       box(11.78,21.19,1.56,1.43,.09,.12,.805);
     }
     return;
   }
   const ring=b.outline.map(([x,z])=>[x-b.x,z-b.z]);
   parts.push(prism(ring,0,h,false,[0,1,2]));
   // K 栋朝入口端面。Sculta 倒角板轮廓随楼层一起拆解。
   const front=(g,t=white)=>put(g.rotateY(westAngle),t);
   const panel=(x,z,y,w,d,r,t)=>front(blockPart(w,r,d).translate(x,y,13.4+z),t);
   const slab=[[-2.3,-0.36],[-2.06,-0.6],[2.06,-0.6],[2.3,-0.36],[2.3,0.36],[2.06,0.6],[-2.06,0.6],[-2.3,0.36]].map(([x,z])=>[x,z+13.9]);
   const windowBay=(x,w,y,r)=>{
     panel(x,.05,y,w,.11,r,frame);
     panel(x,.12,y,w-.14,.045,r-.15,glass);
     panel(x,.16,y,.055,.05,r,frame);
     panel(x,.16,y+r*.23,w,.05,.05,frame);
     panel(x,.13,y-r/2,w+.12,.3,.075);
   };
   if(!i){
     for(let j=-2;j<=2;j++)windowBay(j*2.75,2.18,1.46,1.86);
   }else{
     for(const side of [-1,1])for(const x of [3.58,5.93])windowBay(side*x,1.43,1.68,1.43);
     windowBay(0,3.96,1.37,2.52);
     front(prism(slab,0,.2,true));
     front(prism(slab,h-.17,.17,true));
     panel(0,1,.48,4.12,.18,.62);
     for(const side of [-1,1]){
       panel(side*2.17,.45,h/2,.22,.9,h);
       panel(side*2.1,.92,h/2,.27,.22,h);
     }
     for(let k=-12;k<=12;k++)panel(k*.16,1.025,1.9,.036,.052,2.28,metal);
     for(const y of [.84,1.41,2.96])panel(0,1.055,y,4.1,.07,.055,metal);
     if(top)front(prism(slab,h,.13,true),rust);
   }
   const edges=[1];
   for(const j of edges){
     const [x,z]=ring[j],[X,Z]=ring[j+1],len=Math.hypot(X-x,Z-z);
     const c=(X-x)/len,s=(Z-z)/len;
     const bar=(u,v,y,w,r,d,t=white)=>put(blockPart(w,r,d).rotateY(-Math.atan2(s,c)).translate(x+c*u-s*v,y,z+s*u+c*v),t);
     const bays=6,w=len/bays;
     bar(len/2,.06,h-.14,len+.2,.29,.34);
     for(let k=0;k<bays;k++){
       const u=(k+.5)*w;
       if(!i||k%2){
         bar(u,.12,1.66,w*.62,1.48,.15,glass);
         bar(u,.22,1.66,.065,1.51,.055);
         bar(u,.22,2.07,w*.64,.063,.06);
         bar(u,.21,.91,w*.7,.09,.34);
         continue;
       }
       bar(u,.08,1.16,w*.7,2.3,.16,glass);
       bar(u,.47,.14,w,.28,1.08);
       bar(u,.49,h-.08,w,.16,1.12);
       bar(u,.95,.45,w,.57,.16);
       for(const side of [-1,1])bar(u+side*(w/2-.09),.46,h/2,.18,h,1.05);
       for(let n=-7;n<=7;n++)bar(u+n*w/16,.98,h/2,.041,h-.18,.047);
       bar(u,.99,1.28,w,.059,.05);
     }
   }
   if(top){
     const cap=prism(ring,h,.34,true);
     put(cap,rust);
     ring.forEach(([x,z],j)=>{
       const [X,Z]=ring[(j+1)%ring.length];
       put(blockPart(Math.hypot(X-x,Z-z)+.18,.38,.32).rotateY(-Math.atan2(Z-z,X-x)).translate((X+x)/2,h+.47,(Z+z)/2),rust);
     });
   }
 }

 function roofDetails(b,i,h,parts){
  if(i!==b.floors-1)return
  // 四坡瓦顶用连续收窄的屋面，檐口与屋脊单独成型。
  function hip(x,z,w,d,a,rise,tone){
   const put=(p,c)=>{p.toneColor=c;parts.push(p.rotateY(a).translate(x-b.x,h,z-b.z))}
   const roof=new Part(function(c){
    const mesh={...cuboid,p:new Float32Array(cuboid.p),n:new Float32Array(cuboid.n)}
    for(let j=0;j<mesh.p.length;j+=3){
     if(mesh.p[j+1]>0){mesh.p[j]*=.027;mesh.p[j+2]*=.76}
     if(Math.abs(mesh.n[j])>.8)mesh.n[j+1]=.486*w/rise
     if(Math.abs(mesh.n[j+2])>.8)mesh.n[j+1]=.12*d/rise
    }
    for(let j=0;j<mesh.n.length;j+=3){
     mesh.n[j]*=w;mesh.n[j+1]*=rise;mesh.n[j+2]*=d
    }
    this.emit(c,mesh,w,rise,d)
   })
   put(roof.translate(0,rise/2+.23,0),tone)
   put(blockPart(w+.32,.28,d+.32).translate(0,.11,0),ivory)
   put(blockPart(.26,.19,d*.775).translate(0,rise+.26,0),0x693f33)
   for(let side of [-1,1]){
    const n=Math.floor(d/.42)
    for(let j=1;j<n;j++){
     const u=(j/n-.5)*d,frac=Math.min(1,(d/2-Math.abs(u))/(d*.12))
     put(blockPart(hypot(w*.488,rise)*frac,.062,.077).rotateZ(-side*atan2(rise,w*.488)).translate(side*(w*.5-w*.244*frac),rise*frac/2+.25,u),0xa4684c)
    }
   }
  }
  if(b.roof)hip(...b.roof,3.2,0x805044)
  if(b.id==='teach1'){
   const a=atan2(8.137,35.0683)
   for(const [x,z] of [[82.345,-220.399],[89.805,-188.253]])hip(x,z,13.98,36.91,a+PI/2,1.86,0x885341)
   hip(68,-202.85,13.28,34.86,a,1.72,0x8a5946)
  }
  if(b.id==='red')hip(b.x,b.z,15.96,25.8,PI/2,2.45,0x87392f)
  if(b.id==='gym'){
   const rx=b.w*.5,rz=b.d*.5
   for(let q=0;q<60;q++){
    let t=2*PI*q/60
    beam(0xd0c8b7,[rx*.78*cos(t),h+2.16,rz*.78*sin(t)],[rx*cos(t),h+.54,rz*sin(t)],.105,.087)
   }
   for(let j=0;j<3;j++)parts.push(paint(drumPart(.92,1,.21,48).scale(rx*(.64-.065*j),1,rz*(.64-.065*j)).translate(0,h+2.23+.2*j,0),[.087]))
  }
  if(b.id==='teach1'||b.id==='teach2'||b.id==='media'){
   const [x,z]=b.id==='teach1'?[68,-204]:b.id==='teach2'?[91,-68]:[121,-70]
   parts.push(blockPart(5.9,1.88,4.6).translate(x-b.x,h+.94,z-b.z))
   parts.push(paint(blockPart(6.51,.22,5.1).translate(x-b.x,h+1.95,z-b.z),[.087]))
   for(let j=-2;j<=2;j++)parts.push(paint(blockPart(.66,.67,.09).translate(x-b.x+.98*j,h+1,z-b.z+2.32),[.266]))
  }
  if(b.id==='hall'){
   for(let i=-40;i<=40;i++)for(const s of [-1,1])beam(0x69737a,[i*.51,h+2.69,-.05],[i*.51,h+.11,11.36*s-.05],.052,.07)
  }
 }
 const detail=hillside({ref,sc,solid,box,beam,quad,mat,group,extrusion})
 for(const b of ref.buildings){
  if(['library','teach3'].includes(b.id))continue
  if(photos&&['gym','planetarium','sept3'].includes(b.id))continue
  const outline=b.id==='gym'?oval(b.x,b.z,b.w/2,b.d/2,36):b.outline
  const local=ring=>ring.map(([x,z])=>[x-b.x,z-b.z])
  for(let i=0;i<b.floors;i++){
   const parts=[],height=Array.isArray(b.floorHeight)?b.floorHeight[i]:b.floorHeight
   group(b.id+'/'+i)
   if(b.id==='dorm-c'){detail.cFloor(b,i,height);continue}
   if(b.id==='dorm-a')detail.aFloor(b,i,height,aFront)
   if(b.id==='hall'){/* 通高礼堂的外围由柱梁与窗墙合围。 */}
   else if(b.id==='teach2'){
    const ring=i<2?courtWing:i<4?outline:[...outline.slice(0,7),[90.5,-47.18],[90.5,-28.41],...outline.slice(9)]
    parts.push(prism(local(ring),0,height))
   }else if(photos&&b.id==='canteen1'&&!i){
    // 首层沿两食堂间大路设两处凹入式门廊。门、雨篷及外下行梯在 dining.mjs 生成。
    const [[X,Z],[x,z]]=outline.slice(2,4),len=hypot(X-x,Z-z)
    const pt=(u,v)=>[x+((X-x)*u+(Z-z)*v)/len,z+((Z-z)*u-(X-x)*v)/len]
    const recess=[...outline.slice(0,3)]
    for(const u of [16.5,7.4])recess.push(pt(u+1.25,0),pt(u+1.25,-3.2),pt(u-1.25,-3.2),pt(u-1.25,0))
    parts.push(prism(local(recess.concat(outline.slice(3))),0,height,false,[2,3,4,5,6,7,8,9,10]))
   }else if(b.id==='canteen2')diningFloor(b,i,height,parts)
   else if(b.id==='admin')officeFloor(b,i,height,parts)
   else if(['dorm-a','west-m','west-k'].includes(b.id))dormDetail(b,i,height,parts)
   else{
    parts.push(prism(local(outline),0,height))
    if(b.feature==='dome')parts.push(paint(orbPart(Math.min(b.w,b.d)*.46,32).scale(1,.48,1).translate(0,height,0),[.087]))
    if(b.feature==='ellipse')parts.push(prism(oval(0,0,b.w*.515,b.d*.515,48),height,.55,true))
   }
   facadeDetails(b,i,height,parts)
   roofDetails(b,i,height,parts)
   for(const p of parts){
    try{p.draw(p.toneColor??color(b,p.tone),b,i)}
    catch(e){throw Error(b.id+' 第'+(i+1)+'层 '+e.message,{cause:e})}
   }
  }
 }
 // 操场按卫星轮廓长轴布置。红跑道和草地采用航拍全景里的现状，保留旧全景中的看台布局。
 function stadium(){
  group('07 大操场 · 跑道、球场和看台')
  const area=ref.areas.find(a=>a.layout==='stadium')
  const terrain=ref.terrain,lerp=(a,b,t)=>a+(b-a)*t,clamp=(a,b,c)=>Math.min(c,Math.max(b,a))
  function bounds(ring){const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1]);return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)]}
  const closed=points=>[...points,points[0]]
  function orientedArea(outline) {
  const count = outline.length;
  const x = outline.reduce((sum, p) => sum + p[0], 0) / count;
  const z = outline.reduce((sum, p) => sum + p[1], 0) / count;
  let xx = 0, zz = 0, xz = 0;
  for (const [a, b] of outline) { xx += (a - x) ** 2; zz += (b - z) ** 2; xz += (a - x) * (b - z); }
  const angle = Math.atan2(2 * xz, xx - zz) / 2;
  const c = Math.cos(angle), s = Math.sin(angle);
  const xy = outline.map(([a, b]) => [(a - x) * c + (b - z) * s, -(a - x) * s + (b - z) * c]);
  const [u0, u1, v0, v1] = bounds(xy);
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { w: u1 - u0, d: v1 - v0, at: (a, b) => [x + (a + u) * c - (b + v) * s, z + (a + u) * s + (b + v) * c] };
  }
 function rawHeight(x, z) {
   const fx = clamp((x - terrain.minX) / terrain.step, 0, terrain.cols - 1.001);
   const fz = clamp((terrain.maxZ - z) / terrain.step, 0, terrain.rows - 1.001);
   const ix = Math.floor(fx), iz = Math.floor(fz);
   const row = terrain.grid[iz], next = terrain.grid[iz + 1];
   return lerp(lerp(row[ix], row[ix + 1], fx - ix), lerp(next[ix], next[ix + 1], fx - ix), fz - iz);
 }
  const heights=area.outline.map(([x,z])=>rawHeight(x,z)).sort((a,b)=>a-b)
  const y=(area.ground??heights[Math.floor((heights.length-1)*.5)])+.18
  const {w,d,at}=orientedArea(area.outline)
  const toWorld=points=>points.map(([u,v])=>at(u,v))
  const ring=(a,b)=>closed(rect(0,0,a,b))
  const posts=0xf9f8f4,seats=0xf0af35,concrete=0xbebab1,steel=0x667474,fabric=0xfff8e7
  const point=([u,v,h])=>{let [x,z]=at(u,v);return [x,y+h,z]}
  const stripe=(points,width=.12)=>{
   for(let k=1;k<points.length;k++){
    const [u,v]=points[k-1],[a,b]=points[k]
    if(hypot(a-u,b-v)<.0001)continue
    const high=(q,r)=>hypot(Math.max(0,Math.abs(q)-straight),r)>radius-7.35?.013:.052
    beam(posts,point([u,v,high(u,v)]),point([a,b,high(a,b)]),width,.014)
   }
  }
    const radius = d * 0.44;
    const straight = Math.max(8, w / 2 - radius - 3.5);
    const track = r => {
      const path = [];
      for (const side of [1, -1]) {
        for (let i = 0; i <= 26; i++) {
          const angle = -Math.PI / 2 + (side < 0 ? Math.PI : 0) + i * Math.PI / 26;
          path.push([side * straight + Math.cos(angle) * r, Math.sin(angle) * r]);
        }
      }
      return path;
    };
  const turf=toWorld(track(radius-7.35))
  function slab(points,height,depth,c){
    const part=prism(points,height-depth,depth,true);part.draw(mat(12,c))
  }
  slab(toWorld(track(radius)),y,.32,0xc65042)
  slab(turf,y+.032,.078,0x428459)
  const rr=radius-7.39
  for(let j=-12;j<12;j+=2){
    const a=(straight+rr)*j/12,b=(straight+rr)*(j+1)/12
    const reach=u=>Math.sqrt(Math.max(0,rr*rr-Math.max(0,Math.abs(u)-straight)**2))
    const clip=u=>Math.max(-straight-rr+.04,Math.min(straight+rr-.04,u))
    const path=Array.from({length:5},(_,k)=>{const u=clip(a+(b-a)*k/4);return [u,reach(u)]})
    slab(toWorld([...path,...path.slice().reverse().map(([u,v])=>[u,-v])]),y+.04,.018,0x55955c)
  }
    for (let i = 0; i <= 6; i++) stripe(closed(track(radius - i * 1.08 - 0.55)), 0.16);
    const fd = (radius - 8) * 1.63;
    const fw=2*(straight+Math.sqrt((radius-7.7)**2-(fd/2)**2)-.35);
    stripe(ring(fw, fd), 0.17);
    stripe([[0, -fd / 2], [0, fd / 2]], 0.17);
    stripe(closed(oval(0, 0, 7, 7)), 0.17);
    // 两侧直道的分道起跑线与接力区标志
    for(const side of [-1,1]){
      stripe([[side*(straight-1),side*(radius-7.03)],[side*(straight-1),side*(radius-.55)]],.12);
      for(let k=0;k<6;k++){
        const v=side*(radius-1.09-1.08*k);
        const u=side*(straight-7-k*1.38);
        stripe([[u,v-.52],[u,v+.52]],.11);
        stripe([[-u-.33,v-.21],[-u,v],[-u-.33,v+.21]],.09);
      }
    }
    for (const side of [-1, 1]) {
      stripe(closed(rect(side * (fw / 2 - 5.5), 0, 11, fd * 0.53)), 0.17);
      stripe(closed(rect(side * (fw / 2 - 2.2), 0, 4.4, fd * 0.24)), 0.17);
    }
    
  const [x0,z0]=at(0,0),[x1,z1]=at(1,0),rot=-Math.atan2(z1-z0,x1-x0)
  function stadiumBox(c,u,v,h,w,d,r,tilt=0){
    const [x,z]=at(u,v)
    const p=blockPart(w,r,d).rotateX(tilt).rotateY(rot).translate(x,y+h,z)
    p.draw(c)
  }
  const tube=(a,b,r=.065)=>beam(steel,point(a),point(b),r,r,8)
  stadiumBox(concrete,0,41,-3,62,11.8,6);
  for(let row=0;row<6;row++){
    const z=37.95+row*.88,h=.28+row*.37;
    stadiumBox(concrete,0,z,h/2,30,.89,h);
    for(let i=0;i<36;i++){
      const u=(i%12-5.5)*.72+(Math.floor(i/12)-1)*9.66;
      stadiumBox(seats,u,z,h+.29,.58,.48,.12);
      stadiumBox(seats,u,z+.22,h+.51,.58,.08,.42,-.12);
      stadiumBox(steel,u,z,h+.12,.11,.21,.25);
    }
    for(const u of [-4.83,4.83])stadiumBox(concrete,u,z+.22,h+.09,1.04,.44,.18);
    for(const side of [-1,1])stadiumBox(concrete,side*15.1,z,h/2+.49,.3,.89,h+.98);
  }
  stadiumBox(concrete,0,43.13,1.68,30.54,.42,3.36);
  for(const u of [-15,-5,5,15]){
    tube([u,43,3],[u,43,9.8],.15);
    tube([u,43,4.8],[u,36,8.41],.11);
    tube([u,36,8.41],[u,44,7.45],.095);
    tube([u,43,9.8],[u,36,8.41],.052);
    for(let j=0;j<4;j++)tube([u,36+1.75*j,8.41-.21*j],[u,37.75+1.75*j,7.51-.89*j],.055);
  }
  for(const u of [-10,0,10]){
    // 三跨张拉棚，边索落在前后两道桁架上。
    const canopy=(x,v)=>8.41-.12*(v-36)+(1-x*x/25)*(.43+1.12*Math.sin(Math.PI*(v-36)/8));
    // 双曲膜面按弧线分片，用上下两层三角面在桁架之间铺开。
    for(let j=0;j<20;j++)for(let k=0;k<10;k++){
      const corner=(i,t)=>point([u+i/2-5,36+.8*t,canopy(i/2-5,36+.8*t)])
      const a=corner(j,k),b=corner(j+1,k),c=corner(j+1,k+1),d=corner(j,k+1)
      quad(fabric,a,d,c,b,true)
    }
    for(const v of [36,44])for(let j=-5;j<5;j++)
      tube([u+j,v,canopy(j,v)],[u+j+1,v,canopy(j+1,v)],.062);
    tube([u,36,8.33],[u,43,7.5],.077);tube([u,40,7.85],[u,40,9.97],.076);
    tube([u-5,43,9.8],[u,40,9.97],.036);
    tube([u+5,43,9.8],[u,40,9.97],.036);
    for(const v of [36,43]){
      const h=v===36?8.34:7.51;
      tube([u-5,v,h-.48],[u+5,v,h-.48]);
      for(let j=0;j<10;j++)tube([u-5+j,v,h-(j%2)*.48],[u-4+j,v,h-((j+1)%2)*.48],.04);
    }
  }
  for(const side of [-1,1]){
    stadiumBox(concrete,side*23,41,1.47,9,5.8,2.94);
    stadiumBox(fabric,side*23,41,3,9.43,6.16,.16);
    stadiumBox(steel,side*19.94,38.03,1.14,1.51,.11,2.28);
    for(let j=0;j<4;j++)stadiumBox(steel,side*(21.72+j*1.44),38.03,1.68,1.19,.11,1.15);
    for(const u of [-36,-12,12,36]){
      const v=side*36.56;
      tube([u,v,-2],[u,v,16],.114);
      for(let j=-2;j<=2;j++)stadiumBox(fabric,u+j*.48,v,16,.46,.35,.73,side*.43);
    }
    const lineX=side*fw/2;
    for(const v of [-3.66,3.66]){
      stadiumBox(posts,lineX,v,1.21,.12,.12,2.5);
      tube([lineX,v,2.44],[lineX+side*1.85,v,0],.044);
    }
    stadiumBox(posts,lineX,0,2.44,.12,7.44,.12);
    for(let j=0;j<=16;j++)tube([lineX,-3.66+j*.4575,2.44],[lineX+side*1.85,-3.66+j*.4575,0],.017);
    for(let j=1;j<=7;j++)tube([lineX+side*j*.264,-3.66,2.44-j*.348],[lineX+side*j*.264,3.66,2.44-j*.348],.017);
  }
 }
 stadium()
 detail.grounds()
}
