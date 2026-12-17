(() => {
  const canvas = document.getElementById('particle-sphere');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const hero = canvas.closest('.hero');
  const TAU = Math.PI * 2;
  let width = 1, height = 1, angle = 0, elapsed = 0;
  let dragYaw = 0, dragPitch = 0, targetYaw = 0, targetPitch = 0;
  let last = null, frameId = null;

  // Bright asymmetrical bands move with the globe, making its 3D spin unmistakable.
  const particles = Array.from({length: 1320}, (_, i) => {
    const y = 1 - 2 * (i + .5) / 1320;
    const lon = i * Math.PI * (3 - Math.sqrt(5));
    const radius = Math.sqrt(1 - y*y);
    const lat = Math.asin(y);
    const pattern = Math.pow(Math.max(0, Math.cos(lon * 2 + lat * 3.8)), 10);
    const hotspot = Math.pow(Math.max(0, Math.cos(lon - .8 + .55 * Math.sin(lat * 4))), 14);
    return {x:radius*Math.cos(lon), y, z:radius*Math.sin(lon), light:Math.min(1, .23 + .6*pattern + .62*hotspot), seed:i};
  });

  function point(lat, lon) {
    return [Math.cos(lat)*Math.cos(lon), Math.sin(lat), Math.cos(lat)*Math.sin(lon)];
  }
  const mesh = [];
  for (let m=0; m<12; m++) {
    const lon = m * TAU/12;
    mesh.push({bright:m===1 || m===5, points:Array.from({length:81},(_,i)=>point(-Math.PI/2+i*Math.PI/80,lon))});
  }
  [-60,-35,-12,12,35,60].forEach(deg => {
    mesh.push({bright:false, points:Array.from({length:97},(_,i)=>point(deg*Math.PI/180,i*TAU/96))});
  });

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    render();
  }

  function render() {
    ctx.clearRect(0,0,width,height);
    const centerX = width/2, centerY = height/2;
    const radius = Math.min(width,height)*.365;
    const glow = ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,radius*1.53);
    glow.addColorStop(0,'rgba(230,235,242,.095)');
    glow.addColorStop(.58,'rgba(235,240,250,.045)');
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,width,height);
    const yaw = angle + dragYaw;
    const pitch = .24 + dragPitch;
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    function project(x,y,z,scale=1) {
      const X=x*cy-z*sy, Z=x*sy+z*cy;
      const Y=y*cp-Z*sp, depth=y*sp+Z*cp;
      const perspective=3.35/(3.35-depth);
      return [centerX + X*radius*perspective*scale,centerY+Y*radius*perspective*scale,depth,perspective];
    }
    // Draw the back and front segments separately for depth and a clear rotating wireframe.
    for (let front of [false,true]) for (let bright of [false,true]) {
      ctx.beginPath();
      for (const line of mesh) {
        if(line.bright!==bright)continue;
        let prev=null;
        for(const p of line.points) {
          const q=project(...p);
          if(prev && ((q[2]+prev[2])*.5>0)===front) {
            ctx.moveTo(prev[0],prev[1]);ctx.lineTo(q[0],q[1]);
          }
          prev=q;
        }
      }
      ctx.lineWidth=bright?1.05:.55;
      ctx.strokeStyle=front?(bright?'rgba(242,244,250,.53)':'rgba(220,224,232,.20)'):(bright?'rgba(225,230,240,.10)':'rgba(220,225,235,.045)');
      ctx.stroke();
    }
    const projected = particles.map(({x,y,z,light,seed}) => {
      const wave = 1 + .01*Math.sin(seed*.19+elapsed*.0016);
      return [...project(x,y,z,wave),light];
    });
    projected.sort((a,b)=>a[2]-b[2]);
    for(const [x,y,z,p,light] of projected) {
      const depth=(z+1)/2;
      const opacity=Math.min(.97,.09+.27*depth+light*(.13+.49*depth));
      ctx.beginPath();
      ctx.fillStyle='rgba(244,247,255,'+opacity.toFixed(3)+')';
      ctx.arc(x,y,(.56+.56*light+.13*depth)*p,0,TAU);
      ctx.fill();
    }
    // A thin orbit and moving satellite reinforce rotation without adding text.
    ctx.beginPath();
    ctx.strokeStyle='rgba(225,230,245,.22)';
    ctx.lineWidth=.85;
    ctx.ellipse(centerX,centerY,radius*1.42,radius*.35,-.4,0,TAU);
    ctx.stroke();
    const t=elapsed*.00135, a=radius*1.42*Math.cos(t), b=radius*.35*Math.sin(t);
    const x=centerX+a*Math.cos(-.4)-b*Math.sin(-.4),y=centerY+a*Math.sin(-.4)+b*Math.cos(-.4);
    ctx.beginPath();ctx.fillStyle='rgba(255,255,255,.95)';ctx.arc(x,y,2.5,0,TAU);ctx.fill();
  }

  // Time-based rotation: a full turn in 5.5 seconds, regardless of frame rate.
  // Rotate continuously while the page is open, without a pause toggle.
  function tick(time) {
    const delta = last===null ? 0 : Math.min(65, Math.max(0,time-last));
    last=time;
    elapsed += delta;
    angle=(angle + delta*TAU/5500)%TAU;
    dragYaw += (targetYaw-dragYaw)*.055;
    dragPitch += (targetPitch-dragPitch)*.055;
    render();
    frameId=requestAnimationFrame(tick);
  }
  hero?.addEventListener('pointermove', event => {
    const rect=hero.getBoundingClientRect();
    targetYaw=((event.clientX-rect.left)/rect.width-.5)*1.5;
    targetPitch=((event.clientY-rect.top)/rect.height-.5)*.7;
  },{passive:true});
  hero?.addEventListener('pointerleave', () => {targetYaw=0;targetPitch=0;});
  if(typeof ResizeObserver==='function') new ResizeObserver(size).observe(canvas);
  else addEventListener('resize',size);
  size();
  frameId=requestAnimationFrame(tick);
  addEventListener('pagehide',()=>{if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;});
  addEventListener('pageshow',()=>{if(frameId===null){last=null;frameId=requestAnimationFrame(tick);}});
})();
