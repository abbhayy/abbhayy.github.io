/* Three original 3D project illustrations. Geometry rendered in perspective on Canvas. */
(() => {
  const TAU=Math.PI*2, PI=Math.PI;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const mul=(v,s)=>v.map(x=>x*s);
  const gray=(n,a=1)=>'rgba('+Math.round(clamp(n,0,255))+','+Math.round(clamp(n,0,255))+','+Math.round(clamp(n,0,255))+','+a+')';
  function rotate(p,yaw=0,pitch=0,roll=0){
    let [x,y,z]=p;
    let c=Math.cos(yaw),s=Math.sin(yaw); [x,z]=[x*c+z*s,z*c-x*s];
    c=Math.cos(pitch);s=Math.sin(pitch); [y,z]=[y*c-z*s,y*s+z*c];
    c=Math.cos(roll);s=Math.sin(roll);[x,y]=[x*c-y*s,x*s+y*c];
    return [x,y,z];
  }
  function pose(center=[0,0,0],ry=0,rx=0,rz=0){return {p:v=>add(rotate(v,ry,rx,rz),center),n:v=>rotate(v,ry,rx,rz)};}
  function init(host,kind) {
    const canvas=document.createElement('canvas');
    canvas.className='project-canvas3d';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
    const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas.remove();return null;}
    host.classList.add('has-3d');
    let w=1,h=1,visible=true,t=0,last=null,mx=0,my=0,tx=0,ty=0;
    let batch=[],view;
    function resize(){
      w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);
      const dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);draw();
    }
    function project(v) {
      const p=view(v), d=5.4/(5.4-p[2]), s=Math.min(w,h)*.385;
      return [w/2+p[0]*s*d,h/2-p[1]*s*d,p[2],d];
    }
    function path(points,close=false){
      ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);if(close)ctx.closePath();
    }
    function immediateLine(points,style,width=1){
      path(points);ctx.lineWidth=width;ctx.strokeStyle=style;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
    }
    function line(a,b,style,width=1) {
      const p=project(a),q=project(b);
      batch.push({z:(p[2]+q[2])/2,draw:()=>immediateLine([p,q],style,width)});
    }
    function polySegments(points,shade,weight=1){
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],z=(view(a)[2]+view(b)[2])/2;
        line(a,b,shade(z),weight);
      }
    }
    function dot(v,r,alpha){
      const p=project(v);batch.push({z:p[2],draw:()=>{ctx.beginPath();ctx.fillStyle=gray(248,alpha);ctx.arc(p[0],p[1],r*p[3],0,TAU);ctx.fill()}});
    }
    function shadeNormal(n){return clamp(.57+.23*n[1]+.29*n[2]-.11*n[0],.24,1);}
    // Six genuine cuboid faces: face-local coordinates also carry functional artwork.
    function cuboid(p,ext,material,decor=null){
      const [x,y,z]=ext;
      const faces=[
        {id:'front',c:[0,0,z],n:[0,0,1],u:[x,0,0],v:[0,y,0]},
        {id:'back',c:[0,0,-z],n:[0,0,-1],u:[-x,0,0],v:[0,y,0]},
        {id:'right',c:[x,0,0],n:[1,0,0],u:[0,0,-z],v:[0,y,0]},
        {id:'left',c:[-x,0,0],n:[-1,0,0],u:[0,0,z],v:[0,y,0]},
        {id:'top',c:[0,y,0],n:[0,1,0],u:[x,0,0],v:[0,0,-z]},
        {id:'bottom',c:[0,-y,0],n:[0,-1,0],u:[x,0,0],v:[0,0,z]}
      ];
      for(const f of faces){
        const n=view(p.n(f.n)),center=project(p.p(f.c));
        if(n[2]<-.012)continue;
        const facePoint=(u,v)=>project(p.p(add(f.c,add(mul(f.u,u),mul(f.v,v)))));
        const corners=[facePoint(-1,-1),facePoint(1,-1),facePoint(1,1),facePoint(-1,1)];
        const light=shadeNormal(n);
        batch.push({z:center[2],draw:()=>{
          path(corners,true);
          const g=ctx.createLinearGradient(corners[3][0],corners[3][1],corners[1][0]+.001,corners[1][1]+.001);
          const base=material.base, shine=material.shine;
          g.addColorStop(0,gray(base+shine*light+16,material.alpha||1));
          g.addColorStop(.55,gray(base+shine*light*.6,material.alpha||1));
          g.addColorStop(1,gray(base+shine*light*.27,material.alpha||1));
          ctx.fillStyle=g;ctx.fill();ctx.lineWidth=material.edgeWidth||.85;ctx.strokeStyle=gray(material.edge||160,.75);ctx.stroke();
          if(decor){
            const L=(pts,color,thickness=1)=>immediateLine(pts.map(([u,v])=>facePoint(u,v)),color,thickness*center[3]);
            decor(f,L,facePoint,n,center);
          }
        }});
      }
    }
    const panelMat={base:15,shine:37,edge:177,edgeWidth:1};
    const chromeMat={base:49,shine:180,edge:227,edgeWidth:1};
    const lightMat={base:87,shine:143,edge:245,edgeWidth:.65};
    function codeFront(f,L,fp,n,center) {
      if(f.id!=='front'&&f.id!=='back')return;
      const color=gray(245,.98);
      L([[-.78,.7],[.79,.7]],gray(200,.52),.75);
      for(let i=0;i<3;i++){
        const q=fp(-.69+i*.15,.84);ctx.beginPath();ctx.fillStyle=gray(210,.85-i*.16);ctx.arc(q[0],q[1],Math.max(.8,1.6*center[3]),0,TAU);ctx.fill();
      }
      L([[-.26,.47],[-.5,.23],[-.26,-.01]],color,2.4);
      L([[.26,.47],[.5,.23],[.26,-.01]],color,2.4);
      L([[.1,.56],[-.1,-.09]],color,2.2);
      L([[-.66,-.27],[.58,-.27]],gray(227,.82),1.15);
      L([[-.66,-.41],[.16,-.41]],gray(205,.66),1);
      L([[-.43,-.56],[.47,-.56]],gray(240,.74),1);
      L([[-.43,-.7],[-.05,-.7]],gray(195,.6),.9);
    }
    function plusFront(f,L,fp,n,center) {
      const color=gray(14,.94);
      L([[-.39,0],[.39,0]],color,3.6);
      L([[0,-.39],[0,.39]],color,3.6);
      L([[-.72,.72],[.72,.72]],gray(255,.22),.7);
    }

    function echo(time) {
      const bob=.035*Math.sin(time*1.6);
      const center=[0,.24+bob,0], r=.72;
      const globe=pose(center,time*.77,.21,.12);
      const sphere=(lat,lon)=>globe.p([r*Math.cos(lat)*Math.cos(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(lon)]);
      for(let m=0;m<12;m++){
        const lon=m*TAU/12;
        polySegments(Array.from({length:39},(_,i)=>sphere(-PI/2+i*PI/38,lon)),z=>gray(m===1?237:180,z>.19?(m===1?.89:.48):.11),m===1?1.15:.65);
      }
      [-60,-36,-15,15,36,60].forEach(deg=>{
        polySegments(Array.from({length:55},(_,i)=>sphere(deg*PI/180,i*TAU/54)),z=>gray(205,z>.16?.52:.12),.7);
      });
      for(let i=0;i<170;i++){
        const y=1-2*(i+.5)/170,q=sphere(Math.asin(y),i*PI*(3-Math.sqrt(5)));
        const z=view(q)[2];dot(q,i%11===0?1.25:.72,z>.12?.75:.22);
      }
      // Extruded, individually animated sound bars.
      for(let i=0;i<15;i++){
        const x=(i-7)*.116;
        const amp=.28+.17*Math.sin(i*.8-time*5)+.12*Math.cos(i*.62+time*3.2);
        const height=.13+Math.max(.05,amp)*(1-.23*Math.abs(i-7)/7);
        cuboid(pose([x,-.92+height/2,.07],.12,0,0),[.033,height/2,.054],lightMat);
      }
    }
    function code(time) {
      const yaw=time*.60, pitch=.16+.17*Math.sin(time*.75), bob=.052*Math.sin(time*1.5);
      const global=pose([0,bob,0],yaw,pitch,-.095);
      function sub(center,roll){
        const local=pose(center,0,0,roll);
        return {p:v=>global.p(local.p(v)),n:v=>global.n(local.n(v))};
      }
      // Two stacked, thickness-bearing interface slabs, front and rear detail readable as they turn.
      cuboid(sub([.25,.19,-.31],-.16),[.73,.56,.062],panelMat,codeFront);
      cuboid(sub([-.13,-.07,.12],.14),[.78,.59,.075],panelMat,codeFront);
    }
    function med(time){
      const bob=.025*Math.sin(time*1.9);
      const core=pose([0,bob,0],time*.72,.44+Math.sin(time*.6)*.12,.12);
      cuboid(core,[.40,.40,.40],chromeMat,plusFront);
      for(let j=0;j<3;j++){
        const ry=.55*time+j*TAU/3,rx=[.78,-.68,.15][j],rz=[-.42,.39,1.1][j];
        const ring=pose([0,bob,0],ry,rx,rz);
        const rad=1.02;
        const ringPoint=a=>ring.p([rad*Math.cos(a),rad*Math.sin(a),0]);
        polySegments(Array.from({length:92},(_,i)=>ringPoint(i*TAU/91)),z=>gray(210,z>.2?.64:.19),.85);
        for(let k=0;k<(j===0?2:1);k++){
          let theta=time*(j%2?-1:1)*(.78+j*.12)+j*1.8+k*PI;
          const center=ringPoint(theta);
          cuboid(pose(center,theta,.5,theta*.5),[.095,.095,.095],lightMat);
        }
      }
    }
    function draw(){
      ctx.clearRect(0,0,w,h);
      const halo=ctx.createRadialGradient(w/2,h/2,1,w/2,h/2,Math.min(w,h)*.55);
      halo.addColorStop(0,'rgba(230,235,240,.055)');halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
      batch=[];
      view=v=>rotate(v,mx*.62,my*.46,0);
      ({echo,code,med})[kind](t);
      batch.sort((a,b)=>a.z-b.z);
      batch.forEach(item=>item.draw());
    }
    host.closest('.project-portal').addEventListener('pointermove',e=>{
      const b=host.getBoundingClientRect();tx=clamp((e.clientX-b.left)/b.width-.5,-.5,.5)*1.7;ty=clamp((e.clientY-b.top)/b.height-.5,-.5,.5)*1.4;
    },{passive:true});
    host.closest('.project-portal').addEventListener('pointerleave',()=>{tx=ty=0});
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=null;if(visible)draw();},{rootMargin:'160px'}).observe(host);
    if('ResizeObserver' in window)new ResizeObserver(resize).observe(host);else addEventListener('resize',resize);
    resize();
    return now=>{
      const delta=last===null?0:Math.min(.055,Math.max(0,(now-last)/1000));last=now;
      if(!visible)return;
      if(!reduced.matches){t+=delta;mx+=(tx-mx)*.065;my+=(ty-my)*.065;draw();}
    };
  }
  const scenes=[['.echo-art','echo'],['.code-art','code'],['.med-art','med']].map(([selector,kind])=>{const host=document.querySelector(selector);return host?init(host,kind):null}).filter(Boolean);
  function frame(now){for(const scene of scenes)scene(now);requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
})();
