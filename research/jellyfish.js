(() => {
  const view = document.getElementById("jellyfish");
  const button = document.getElementById("motion");
  const output = view.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"), hover = matchMedia("(hover: hover)");
  const source = document.createElement("canvas"), backing = document.createElement("canvas");
  const g = source.getContext("2d", { willReadFrequently: true });
  const bg = backing.getContext("2d");
  const { sin, cos, PI, sqrt, exp, abs } = Math;
  const noise = (x, y = 0) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  let width, height, cols, rows, cellW, cellH, portrait, dpr, atlas;
  let time = 0, travel = 0, frame, last = null, painted = null, playing = !reduced.matches;

  function path(ctx, color, draw, fill = false, strokeWidth = 1) {
    ctx.beginPath(); draw(ctx); ctx[fill ? "fillStyle" : "strokeStyle"] = color;
    if (fill) ctx.fill(); else { ctx.lineWidth = strokeWidth; ctx.stroke(); }
  }
  function ellipse(ctx, x, y, rx, ry, color, angle = 0) {
    path(ctx, color, p => p.ellipse(x,y,rx,ry,angle,0,2*PI), true);
  }
  function gradient(ctx, x1,y1,x2,y2, ...stops) {
    const fill=ctx.createLinearGradient(x1,y1,x2,y2);
    stops.forEach(([offset,color])=>fill.addColorStop(offset,color));
    return fill;
  }
  const colors = {
    foam: "#b9dede", water: "#5d9cb8", algae: "#438e7c", distant: "#2c637c",
    reef: "#756b4c", earth: "#514f40", cream: "#fff1bc", ochre: "#be9160",
  };

  // The sandy bank rises gently along the rocky shoulders of the canyon.
  function sandLine(u){
    const edge=abs(u-.5)*2;
    return height*((portrait?.89:.83)-.045*edge**1.8
      +.021*sin(u*2*PI-.7)+.010*cos(u*5*PI));
  }
  function bedPoint(u,depth){
    const horizon=sandLine(u);
    return horizon+(height-horizon)*depth;
  }
  function sandBed(){
    // Warm, muted sediment over the blue rock rather than an indistinct turquoise wall.
    bg.save();
    path(bg,gradient(bg,0,height*.76,0,height,[0,"#313a34"],[.46,"#444438"],[1,"#554c3c"]),p=>{
      p.moveTo(0,height);
      for(let j=0;j<=100;j++){
        const u=j/100;p.lineTo(u*width,sandLine(u));
      }
      p.lineTo(width,height);p.closePath();
    },true);
    // Interrupted ridges are closer together in the distance and fan into broad foreground ripples.
    for(let k=0;k<8;k++){
      const depth=(k/8)**1.6;
      const count=portrait?4:9;
      for(let j=0;j<count;j++){
        const u=(j+noise(j,k+477)*.45)/count;
        const len=(.52+.36*noise(j,k+953))/count;
        const w0=u*width,w1=Math.min(1,u+len)*width;
        const wave=(x)=>bedPoint(x,depth)+height*(.006+.010*depth)*sin(x*17+k*.67);
        const y0=wave(u),y1=wave(Math.min(1,u+len));
        const lift=height*(.009+.024*depth);
        if(k%2===0)path(bg,depth>.40?"#645b46":"#505546",p=>{
          p.moveTo(w0,y0+lift*.42);p.quadraticCurveTo((w0+w1)/2,(y0+y1)/2-lift*.65,w1,y1+lift*.42);
        },false,1.3+depth*2.1);
        path(bg,depth>.50?"#8e7855":"#6d6950",p=>{
          p.moveTo(w0,y0);p.quadraticCurveTo((w0+w1)/2,(y0+y1)/2-lift,w1,y1);
        },false,1.1+depth*1.4);
      }
    }
    // The grains and small pebbles keep the sand's texture directional but not a uniform glyph grid.
    const count=Math.floor(width*(height*.17)/68);
    for(let i=0;i<count;i++){
      const u=noise(i,511),depth=noise(i,512),x=u*width,y=bedPoint(u,depth);
      const grain=.9+depth*noise(i,514)*2.8;
      ellipse(bg,x,y,grain*(1+.5*depth),grain*.55,
        i%5===0?"#af9468":i%3===0?"#877458":"#4d493d");
    }
    // A few partly buried pebbles cast a short shadow in the same direction as the surface light.
    for(let i=0;i<(portrait?6:13);i++){
      const u=.02+.96*noise(i,515),depth=.38+.55*noise(i,516);
      const x=u*width,y=bedPoint(u,depth),r=(2.8+noise(i,517)*7)*(portrait?.72:1);
      ellipse(bg,x+r*.3,y+r*.35,r*1.2,r*.47,"#333d38");
      ellipse(bg,x,y,r,r*.58,"#88795b",-.12);
      path(bg,"#a69370",p=>p.ellipse(x-r*.08,y-r*.08,r*.83,r*.42,-.12,PI,1.75*PI),false,1.1);
    }
    bg.restore();
  }
  // Depth is painted in distinct pigment planes; directional hatching defines contours.
  // Every stroke is ultimately converted into typography, not shown as vector artwork.
  function background() {
    bg.setTransform(source.width/width,0,0,source.height/height,0,0);
    bg.fillStyle=gradient(bg,0,0,0,height,[0,"#172b3b"],[.2,"#102231"],[.62,"#081722"],[1,"#142b2a"]);
    bg.fillRect(0,0,width,height);
    const horizon=height*(portrait?.86:.79);
    for(let layer=0;layer<3;layer++){
      const tone=["#1e425b","#28516a","#3d645f"][layer];
      const floor=horizon+layer*height*.055;
      path(bg,tone,p=>{
        p.moveTo(0,height);p.lineTo(0,floor-height*(.28+layer*.035));
        for(let x=0;x<=width;x+=width/80){
          const u=x/width, edge=abs(u-.5)*2;
          const ridge=height*(.11*cos(u*17+layer*2)+.04*sin(u*39-layer*3)+.015*cos(u*91+layer));
          const y=floor-height*(.23+layer*.045)*edge**2.3+ridge;
          p.lineTo(x,y);
        }
        p.lineTo(width,height);p.closePath();
      },true);
      // Fluted stone terraces follow the same geology as the silhouette.
      for(let k=0;k<8;k++){
        path(bg,layer===2?"#456d66":"#2d5068",p=>{
          for(let j=0;j<=100;j++){
            const u=j/100, x=u*width, edge=abs(u-.5)*2;
            const ridge=height*(.11*cos(u*17+layer*2)+.04*sin(u*39-layer*3)+.015*cos(u*91+layer));
            const y=floor-height*(.23+layer*.045)*edge**2.3+ridge+height*(k*.017+.014*sin(u*13+k*.33));
            if(j===0||noise(j,k+layer*13)<.13)p.moveTo(x,y);else p.lineTo(x,y);
          }
        },false,1.2+noise(k,layer)*2.5);
      }
    }
    sandBed();
    // Overhanging rock shelves at different depths, framing the sandy bank without a false border.
    for(let side of [-1,1]){
      const ox=side<0?0:width, sign=side<0?1:-1;
      const reach=width*(portrait?.12:.19);
      for(let i=0;i<5;i++){
        const y0=height*((portrait?.60:.46)+i*.115), w=reach*(.35+.65*noise(i,side));
        path(bg,["#22495e","#2a576b","#325e66","#3a6659","#4a7054"][i],p=>{
          p.moveTo(ox,y0-height*.22);p.bezierCurveTo(ox+sign*w*.95,y0-height*.07,ox+sign*w*.18,y0-height*.13,ox+sign*w,y0);
          p.lineTo(ox+sign*w*.83,y0+height*.032);p.lineTo(ox+sign*w*.56,y0+height*.035);p.lineTo(ox+sign*w*.37,height);p.lineTo(ox,height);p.closePath();
        },true);
        for(let n=0;n<7;n++)path(bg,"#688e82",p=>{
          const y=y0+height*(n*.012+.004);
          p.moveTo(ox,y-.032*height);p.quadraticCurveTo(ox+sign*w*.47,y+5*sin(n),ox+sign*w*.81*(1-n*.075),y-.005*height);
        },false,2);
      }
    }
    // A broken stippled field reads as suspended marine sediment, not stars.
    for(let i=0;i<Math.floor(width*height/440);i++){
      const x=noise(i,11)*width,y=noise(i,18)*height;
      const depth=noise(i,71);
      const opacity=.13+.22*depth;
      bg.globalAlpha=opacity;
      ellipse(bg,x,y,1+1.5*depth,1+2.5*depth,depth>.72?colors.foam:colors.water);
    }
    bg.globalAlpha=1;
  }

  function light() {
    // Light shafts drift together across the chamber, emanating from a rippled surface.
    g.save();g.globalCompositeOperation="screen";

    for(let i=0;i<5;i++){
      const x=width*(.14+i*.108+.14*noise(i,18))+sin(time*.17+i*.79)*width*.025;
      const thickness=width*(.018+noise(i,5)*.041);
      const y0=height*.045, y1=height*(.55+.18*noise(i,9)), spread=thickness*3.6;
      path(g,gradient(g,0,y0,0,y1,[0,"rgba(117,187,216,.44)"],[.42,"rgba(66,131,177,.16)"],[1,"rgba(15,33,57,0)"]),p=>{
        p.moveTo(x-thickness,y0);p.lineTo(x+thickness,y0);
        p.lineTo(x+spread-width*.17,y1);p.lineTo(x-spread-width*.17,y1);p.closePath();
      }, true);
    }
    // Refracted wave fronts recede below the literal ASCII surface crests.
    for(let row=0;row<6;row++){
      const amp=height*(.004+row*.001), y=height*(.052+row*.016);
      path(g,row%4===0?"rgba(163,213,231,.33)":"rgba(110,178,211,.23)",p=>{
        for(let j=0;j<=160;j++){
          const x=width*j/160, u=x/width;
          const yy=y+amp*(sin(u*24-row*.49+time*.36)+.7*cos(u*53+row*.63-time*.32));
          if(j===0||noise(j,row+22)<.18)p.moveTo(x,yy);else p.lineTo(x,yy);
        }
      },false,row%4===0?2.8:1.65);
    }
    g.restore();
    // Backlit particles float upward in groups, their smaller siblings in the distant water.
    for(let i=0;i<(portrait?36:85);i++){
      const x0=noise(i,121)*width,y0=height*(.1+.84*noise(i,129));
      const y=(y0+height-(time*(3+4*noise(i,144)))%height)%height, radius=1.2+noise(i,17)**5*4.3;
      if(y<55)continue;
      const x=x0+10*sin(time*.35+i+y*.015);
      if(radius>2.6)path(g,"rgba(166,211,224,.40)",p=>p.arc(x,y,radius,0,PI*2),false,1.35);
      else ellipse(g,x,y,radius,radius, "rgba(176,218,231,.39)");
    }
    // A scattered school of tiny distant silhouettes travels in a coordinated arc.
    const cluster=portrait?7:24;
    for(let i=0;i<cluster;i++){
      const u=noise(i,763);
      const x=(.66*width+width*.30*u+time*6+width)%(width*1.15)-width*.06;
      const y=height*(.3+.11*sin(u*PI*1.7)+.13*noise(i,31));
      g.save();g.translate(x,y);g.scale(.18+.16*noise(i,1),.18+.16*noise(i,1));g.rotate(-.22);
      fishBody(i, time*1.2, true);
      g.restore();
    }
  }

  // Independent, distant life gives the scene visible currents beyond the three specimens.
  // These marks are rendered into the same glyph field, never into interactive hit regions.
  function currents() {
    const groups=portrait?2:3;
    for(let i=0;i<groups;i++){
      const anchor=width*(portrait?[.11,.89][i]:[.29,.68,.93][i]), rise=height*.77;
      for(let j=0;j<7;j++){
        const progress=(time*(.041+.008*i)+j*.143+noise(i,907)*.25)%1;
        const y=height*.94-progress*rise;
        const radius=(4.8+noise(j,i+904)*3.8)*(1+.18*progress);
        const x=anchor+sin(progress*PI*3+time*.52+i)*width*.023+(noise(j,i+803)-.5)*width*.034;
        // Rise from fixed reef vents, drift with the tide, and fade into surface light.
        const opacity=.26+.30*sin(progress*PI);
        path(g,"rgba(112,191,208,"+opacity+")",p=>p.arc(x,y,radius,-.2,1.72*PI),false,2.1);
        if(j%3===0)
          ellipse(g,x-radius*.43,y-radius*.58,1.5,1.8,"rgba(146,203,213,"+opacity*.67+")");
      }
    }
    for(let band=0;band<2;band++){
      const direction=band===0?1:-1;
      const count=portrait?3:6;
      const range=width+210;
      const offset=(time*(portrait?8:14)*(1+band*.17)+range*(.23+band*.33))%range;
      for(let i=0;i<count;i++){
        const spacing=portrait?30:46;
        const along=(offset-i*spacing+range)%range-105;
        const x=direction===1?along:width-along;
        const y=height*(band===0?.29:.67)+sin(time*.47-i*.48+band)*height*.029+(noise(i,band+457)-.5)*height*.035;
        const size=(portrait?.34:.41)+noise(i,band+450)*.1;
        g.save();g.translate(x,y);g.scale(direction*size,size);
        g.rotate(.10*sin(time*.5+i));
        fishBody(i+band*9,time*1.6,true);g.restore();
      }
    }
  }

  function fishBody(index, phase, distant=false) {
    const bright=distant?"#6295a4":"#f4bd96";
    const shadow=distant?"#315663":"#b67d75", edge=distant?"#739892":"#ffe1a7";
    const tail=12*sin(phase*2.5+index*2);
    // Faultless fish silhouettes first: forked tail, tapered caudal peduncle, dorsal and pectoral fins.
    path(g,shadow,p=>{
      p.moveTo(-38,0);p.bezierCurveTo(-49,-6,-55,-18+tail,-74,-23+tail);
      p.lineTo(-64,0+tail*.7);p.lineTo(-75,22+tail);p.quadraticCurveTo(-54,22+tail,-39,5);p.closePath();
    }, true);
    path(g,bright,p=>{
      p.moveTo(-38,-1);p.quadraticCurveTo(-55,-11+tail,-73,-22+tail);
      p.moveTo(-38,3);p.quadraticCurveTo(-59,14+tail,-73,21+tail);
    },false,2.4);
    path(g,shadow,p=>{
      p.moveTo(-28,-12);p.quadraticCurveTo(-10,-32,14,-18);p.lineTo(0,-11);
      p.moveTo(-12,13);p.quadraticCurveTo(-23,25,-38,14);p.closePath();
    }, true);
    const fishGradient=distant?gradient(g,0,-18,0,16,[0,"#315261"],[.35,"#527983"],[1,"#2d4755"]):gradient(g,0,-18,0,16,[0,shadow],[.23,"#efb29b"],[.42,bright],[.69,"#d68c77"],[1,"#8b535b"]);
    path(g,fishGradient,p=>{
      p.moveTo(-43,0);p.bezierCurveTo(-25,-16,4,-22,25,-12);p.quadraticCurveTo(38,-6,40,0);p.quadraticCurveTo(34,10,20,13);p.bezierCurveTo(0,19,-25,12,-43,0);p.closePath();
    },true);
    if(distant)return;
    path(g,edge,p=>{p.moveTo(-41,0);p.bezierCurveTo(-22,-16,4,-21,25,-12);p.quadraticCurveTo(35,-7,39,0);},false,1.8);
    // Scale and gill engravings are subtle enough to maintain the shape.
    g.save();g.globalAlpha=.48;
    for(let x=-26;x<17;x+=8)for(let y=-9;y<11;y+=7){
      if(abs(y)<14*(1-abs(x/42)**1.4))path(g,"#80515e",p=>p.arc(x,y+(x%2?2:0),4,-PI/2,PI/2),false,1.3);
    }
    g.restore();
    path(g,"#8b5360",p=>{p.moveTo(19,-10);p.quadraticCurveTo(12,-2,18,11);},false,2);
    path(g,"#dc9b76",p=>{p.moveTo(6,3);p.quadraticCurveTo(-8,-5,-13,13);p.lineTo(12,8);p.closePath();},true);
    ellipse(g,28,-4,4.9,4.2,"#593c51");ellipse(g,28,-4,3.3,3.1,"#fff0d1");ellipse(g,28.5,-4,1.7,1.7,"#392632");
  }

  function jelly() {
    const beat=time*1.42, pulse=(.5+.5*sin(beat))**2;
    const radius=173-17*pulse, crown=143+12*pulse;
    g.translate(0,-113+6*sin(beat));g.rotate(.06+.07*sin(time*.46));
    // Long trailing arms hang in distinct anatomical families. Back threads first.
    for(let i=0;i<37;i++){
      const u=(i-18)/19, length=300+98*noise(i,13)-99*abs(u)**1.5;
      const root=radius*u*.91, seed=noise(i,18)*6.3;
      const outer=abs(u)>.48;
      path(g,gradient(g,0,0,0,length,[0,outer?"#ecd0f7":"#d2e8f4"],[.4,outer?"#c9a5d4":"#aabbe0"],[.76,outer?"rgba(198,147,207,.52)":"rgba(139,165,215,.5)"],[1,outer?"rgba(150,99,188,.09)":"rgba(78,121,179,.06)"]),p=>{
        for(let j=0;j<=72;j++){
          const f=j/72, t=f*length;
          const x=root*(1-.16*f)+f**.8*(32*sin(seed+beat*.52-t/89)+19*cos(t/44+seed)+15*sin(beat*.32-t/64));
          const y=t+12*sin(seed)*(1-f)+16*(1-u*u);
          if(j===0)p.moveTo(x,y);else p.lineTo(x,y);
        }
      },false,outer?2.9+1.7*noise(i,9):2.5+1.8*noise(i,9));
    }
    // Four ribbon-like oral arms, twisted along the flow, have folded luminous edges.
    for(let i=0;i<5;i++){
      const u=(i-2)/2.6, length=264+45*noise(i,45), root=u*radius*.56;
      const sides=[];
      for(let s of [-1,1]){
        const nodes=[];
        for(let j=0;j<=60;j++){
          const f=j/60, y=f*length+14, t=beat*.5-y/55+i*1.7;
          const w=(24+9*cos(y/17+i))*(1-f)**.65;
          const x=root+29*f*sin(y/66-beat*.56+i)+9*f*cos(y/14+beat)+s*w*cos(t);
          nodes.push([x,y+7*sin(t+s)]);
        }sides.push(nodes);
      }
      path(g,gradient(g,0,0,0,length,[0,"rgba(242,203,234,.87)"],[.36,"rgba(184,137,185,.78)"],[.75,"rgba(103,132,181,.68)"],[1,"rgba(98,104,162,0)"]),p=>{
        [...sides[0],...sides[1].slice().reverse()].forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y));p.closePath();
      },true);
      for(let s of sides)path(g,gradient(g,0,0,0,length,[0,"#fff0fa"],[.48,"rgba(235,186,227,.83)"],[1,"rgba(140,162,215,0)"]),p=>s.forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y)),false,3.6);
      for(let j=2;j<sides[0].length-1;j+=2)path(g,"rgba(95,80,136,.76)",p=>{
        const a=sides[0][j],b=sides[1][j];p.moveTo(a[0],a[1]);p.quadraticCurveTo((a[0]+b[0])/2,a[1]+6,b[0],b[1]);
      },false,1.6);
    }
    // The translucent dome is a sculpted bell with crown, visible gonads, canals, scalloped velum.
    const edgePts=[];
    for(let j=0;j<=64;j++){const u=j/32-1;edgePts.push([radius*u,24*sqrt(Math.max(0,1-u*u))+6*sin(j*PI/3)]);}
    const domeGradient=g.createRadialGradient(-radius*.28,-crown*.64,6,0,-crown*.13,radius*1.12);
    [[0,"#fff1ed"],[.17,"#d2bce9"],[.38,"#a2a4d7"],[.66,"#747eb9"],[.9,"#37446e"],[1,"#293955"]].forEach(([a,b])=>domeGradient.addColorStop(a,b));
    function dome(p){
      p.moveTo(-radius,0);p.bezierCurveTo(-radius*.99,-crown*.83,-radius*.37,-crown*1.04,0,-crown);
      p.bezierCurveTo(radius*.48,-crown*1.05,radius*.99,-crown*.62,radius,0);
      for(let j=edgePts.length-1;j>=0;j--)p.lineTo(...edgePts[j]);p.closePath();
    }
    path(g,domeGradient,dome,true);
    g.save();g.beginPath();dome(g);g.clip();
    // Curving ribs follow the meridians of the tissue rather than straight rows.
    for(let k=-11;k<=11;k++){
      const u=k/12, x=radius*u;
      const a=(1-abs(u))**.55;
      path(g,k%3===0?"rgba(242,230,253,.92)":"rgba(205,212,249,.57)",p=>{
        p.moveTo(x*.11,-crown*.96);
        p.bezierCurveTo(x*.38,-crown*.78,x*.87,-crown*.32,x,19*sqrt(1-u*u));
      },false,k%3===0?3.8:2.2);
      path(g,"rgba(36,55,92,.72)",p=>{
        p.moveTo(x*.1-3,-crown*.97);
        p.bezierCurveTo(x*.38-4,-crown*.78,x*.87-4,-crown*.32,x-4,20*sqrt(1-u*u));
      },false,3);
    }
    for(let k=1;k<13;k++){
      const t=k/13, spread=radius*sqrt(1-(1-t)**2);
      path(g,k%4===0?"rgba(165,185,230,.5)":"rgba(61,78,133,.31)",p=>{
        p.moveTo(-spread,-crown*(1-t));p.quadraticCurveTo(0,-crown*(1-t)+25*t,spread,-crown*(1-t));
      },false,k%4===0?2.0:1.3);
    }
    // A sprinkling of conspicuous spots marks the upper crown, with light strongest to the left.
    for(let i=0;i<130;i++){
      const u=noise(i,56)*2-1,v=noise(i,61);
      const x=radius*u*sqrt(1-v*v),y=-crown*v;
      const tone=noise(i,64);
      ellipse(g,x,y,1.1+tone*2.3,1.5+tone, tone>.72?"rgba(248,224,246,.72)":"rgba(76,93,152,.5)");
    }
    // Moon-jelly organs: four distinct horseshoe lobes trace the stomach under the translucent bell.
    for(let i=0;i<4;i++){
      const angle=PI*.5*i+PI*.25;
      const x=cos(angle)*42,y=-35+sin(angle)*24;
      g.save();g.translate(x,y);g.rotate(angle*.42);
      path(g,"rgba(232,176,216,.88)",p=>p.ellipse(0,0,20,12,0,.1,PI*1.82),false,5.8);
      path(g,"rgba(252,221,244,.65)",p=>p.ellipse(0,0,15,9,0,.1,PI*1.7),false,2);
      g.restore();
    }
    g.restore();
    path(g,"#fdf0ff",p=>{
      p.moveTo(-radius,0);p.bezierCurveTo(-radius*.99,-crown*.83,-radius*.37,-crown*1.04,0,-crown);
      p.bezierCurveTo(radius*.48,-crown*1.05,radius*.99,-crown*.62,radius,0);
    },false,5.1);
    path(g,"#a6c8db",p=>p.ellipse(0,2,radius,24,0,0,PI*2),false,2.2);
    for(let k=0;k<3;k++)path(g,k===0?"#fff0fa":k===1?"#c1b2df":"#8ca6d1",p=>edgePts.forEach(([x,y],j)=>j?p.lineTo(x,y+k*5):p.moveTo(x,y+k*5)),false,k===0?5.5:2.1);
    for(let i=0;i<edgePts.length;i+=2){const [x,y]=edgePts[i];ellipse(g,x,y+3,2.8,3.3,"#ead8f7");}
  }

  function ray() {
    const beat=time*1.1, flap=sin(beat), tilt=-.21+.06*sin(beat*.7);
    g.rotate(tilt);g.translate(0,-13);
    // Long whiplike tail hangs from the body's underside.
    path(g,gradient(g,0,44,0,155,[0,"#a6d8df"],[.5,"#67aebe"],[1,"rgba(77,145,166,.14)"]),p=>{
      p.moveTo(0,41);p.bezierCurveTo(13,99,-8+20*sin(beat),118,54+34*cos(beat*.67),153);
      p.bezierCurveTo(83,168,128+18*sin(beat),144,163+30*sin(beat*.45),128);
    },false,3.1);
    for(let side of [-1,1]){
      const front=[],back=[], n=60;
      for(let i=0;i<=n;i++){
        const u=i/n, lift=(31*sin(beat-u*2.5+side*.24)+19)*u**2, x=side*u*212*(1-.035*flap);
        front.push([x,-53-35*sin(u*PI)+39*u+lift]);
        back.push([x,-53-35*sin(u*PI)+39*u+lift+(112+30*sin(u*PI))*((1-u)**1.1)]);
      }
      function wing(p){front.forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y));back.slice().reverse().forEach(([x,y])=>p.lineTo(x,y));p.closePath();}
      const fill=gradient(g,0,-76,0,66,[0,"#c7f2ef"],[.2,"#9edfe0"],[.53,"#5297ab"],[.78,"#315b78"],[1,"#a6e1d9"]);
      path(g,fill,wing,true);
      g.save();g.beginPath();wing(g);g.clip();
      // Swept fin rays and stippled leopard markings: the individual ray's own anatomy.
      for(let k=1;k<=19;k++){
        const i=Math.round(k/20*n), [x,y]=front[i], e=back[Math.max(0,i-11)];
        path(g,k%4===0?"rgba(183,230,224,.67)":"rgba(111,179,198,.48)",p=>{
          p.moveTo(x,y);p.bezierCurveTo(x*.93,y+41,e[0]*1.12,e[1]-22,e[0],e[1]);
        },false,k%4===0?2.7:1.45);
      }
      for(let k=0;k<70;k++){
        const i=Math.floor(noise(k,side+17)*n),u=noise(k,side+29);
        const [x,y]=front[i],b=back[i][1],r=1.4+3.3*noise(k,side);
        if (b-y<10)continue;
        const py=y+u*(b-y);
        ellipse(g,x,py,r,r*.68,"rgba(36,91,120,.8)");
        path(g,"rgba(169,218,220,.52)",p=>p.ellipse(x,py,r+2,r*.68+1.5,0,0,PI*2),false,1.2);
      }
      g.restore();
      path(g,"#dcfff6",p=>front.forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y)),false,5.2);
      path(g,"#b2e5db",p=>back.forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y)),false,2.8);
    }
    const bodyFill=gradient(g,-28,-45,26,-2,[0,"#c9f2e8"],[.55,"#68aab8"],[1,"#c1e8e6"]);
    path(g,bodyFill,p=>{p.moveTo(-32,-69);p.bezierCurveTo(-54,-37,-33,25,0,73);p.bezierCurveTo(30,28,51,-39,32,-69);p.quadraticCurveTo(0,-82,-32,-69);p.closePath();},true);
    for(let side of [-1,1]){
      path(g,"#9bd5da",p=>{p.moveTo(side*23,-58);p.quadraticCurveTo(side*51,-88,side*42,-123);p.quadraticCurveTo(side*18,-115,side*26,-87);p.closePath();},true);
      path(g,"#b8eee9",p=>{p.moveTo(side*23,-58);p.quadraticCurveTo(side*51,-88,side*42,-123);},false,3.6);
      ellipse(g,side*29,-60,5.5,4.4,"#1c3d55");ellipse(g,side*28,-61,2,2,"#e2fff5");
      for(let k=0;k<5;k++)path(g,"#28566b",p=>{const y=-38+k*10;p.moveTo(side*12,y);p.quadraticCurveTo(side*26,y+10,side*30,y+3);},false,2.6);
    }
    path(g,"#b8e9e2",p=>{p.moveTo(0,-56);p.bezierCurveTo(-4,-20,6,28,0,68);},false,2.9);
  }

  const shoal=[[-.37,-.19,.74],[-.13,-.37,1.05],[.17,-.29,.71],[.40,-.12,.81],[-.28,.06,1.02],[.03,-.01,.88],[.29,.13,1.07],[-.43,.21,.54],[-.07,.32,.81],[.39,.34,.58],[.13,.40,.47],[-.47,-.40,.46]];
  function school(){
    for(let i of [7,11,4,0,8,1,2,10,6,9,5,3]){
      const [u,v,scale]=shoal[i], phase=time*1.35+i*.58;
      if(portrait&&[7,11,10,9].includes(i))continue;
      g.save();g.translate(u*390+13*sin(phase*.7),v*240+8*cos(phase*.9));g.rotate(-.2+.2*cos(phase*.4+i));
      g.scale(scale*(portrait?1.37:1)*(.83+.30*noise(i,31)),scale*(portrait?1.26:1)*(.94+.32*noise(i,16)));fishBody(i,phase);g.restore();
    }
  }

  // A rooted botanical foreground. Each organism has its own habit rather than shared noise.
  function seaFan(ctx, x, y, span, seed, phase, color, tip) {
    ctx.save();ctx.translate(x,y);ctx.rotate(.05*sin(phase+seed));
    function branch(px,py,a,length,depth,id) {
      const qx=px+sin(a)*length,qy=py-cos(a)*length;
      path(ctx,depth===0?tip:color,p=>{p.moveTo(px,py);p.quadraticCurveTo(px+sin(a-.16)*length*.5,py-cos(a)*length*.55,qx,qy);},false,1+depth*.83);
      if(depth===0){
        ellipse(ctx,qx,qy,1.5,2.1,tip);return;
      }
      const angle=.26+.12*noise(id,seed), len=length*(.64+.09*noise(id,seed+9));
      branch(qx,qy,a-angle,len,depth-1,id*3+1);
      branch(qx,qy,a+angle*.88,len*.96,depth-1,id*3+2);
      if(depth>2)branch(qx,qy,a+.1*sin(id),len*.73,depth-1,id*3+3);
    }
    branch(0,0,0,span*.36,4,seed+1);ctx.restore();
  }
  function holdfast(ctx,x,y,size,seed){
    // Kelp fixes to a pebble or rock with branching haptera, not floating straight roots.
    ellipse(ctx,x+size*.1,y+size*.14,size*.67,size*.20,"#353e37");
    ellipse(ctx,x,y,size*.49,size*.23,"#74684d");
    for(let k=0;k<6;k++){
      const angle=(k/5-.5)*PI*.93,spread=size*(.42+.25*noise(k,seed));
      const endX=x+sin(angle)*spread,endY=y+cos(angle)*size*.20;
      path(ctx,k%2?"#8d8a5e":"#a19263",p=>{
        p.moveTo(x,y-size*.10);p.quadraticCurveTo(x+(endX-x)*.58,y-size*.2,endX,endY);
        p.moveTo(endX,endY);p.lineTo(endX+sin(angle+.45)*size*.16,endY+size*.03);
      },false,Math.max(1.3,size*.105));
    }
  }

  function kelp(ctx,x,y,l,seed,tone){
    const lean=(noise(seed,3)-.5)*l*.43;
    holdfast(ctx,x,y,Math.max(9,l*.103),seed);
    for(let strand=-1;strand<=1;strand++){
      const length=l*(strand===0?.95:.68+.18*noise(seed,strand));
      const sway=(f)=>lean*f+strand*l*.13*f+f*f*l*.17*sin(f*4-time*.56+seed+strand*.8);
      const point=f=>[x+sway(f),y-length*f];
      // A distinct stipe stays attached at f=0 as the upper plant flexes with the tide.
      path(ctx,"#526e4e",p=>{for(let j=0;j<=28;j++){
        const v=point(j/28);j?p.lineTo(...v):p.moveTo(...v);
      }},false,Math.max(2.4,l*.026));
      path(ctx,tone,p=>{for(let j=0;j<=28;j++){
        const [px,py]=point(j/28);j?p.lineTo(px+1.2,py):p.moveTo(px+1.2,py);
      }},false,Math.max(1.6,l*.014));
      const blades=strand===0?9:6;
      for(let j=0;j<blades;j++){
        const f=.13+.78*j/blades,[px,py]=point(f);
        const side=(j+strand)%2===0?1:-1,blade=l*(.26+.09*noise(j,seed))*(1-f*.57);
        const tipX=px+side*blade+blade*.20*sin(time*.7+seed+f*5);
        const tipY=py-blade*(.82+.27*sin(time*.5+f*4+seed));
        const midX=(px+tipX)/2,midY=(py+tipY)/2,thick=Math.max(5,blade*.33);
        const color=j%3===0?"#a9c884":tone;
        // Lanceolate, curling fronds with tapered tips and a darker folded lower edge.
        path(ctx,"#52856a",p=>{
          p.moveTo(px,py);p.quadraticCurveTo(midX+side*thick,midY+thick,tipX,tipY);
          p.quadraticCurveTo(midX-side*thick*.35,midY-thick*.20,px,py);p.closePath();
        },true);
        path(ctx,color,p=>{
          p.moveTo(px,py);p.quadraticCurveTo(midX-side*thick*.4,midY-thick,tipX,tipY);
          p.quadraticCurveTo(midX+side*thick*.20,midY+thick*.1,px,py);p.closePath();
        },true);
        path(ctx,"#b2c98a",p=>{
          p.moveTo(px,py);p.quadraticCurveTo(midX,midY-thick*.15,tipX,tipY);
        },false,Math.max(1.3,l*.009));
      }
    }
  }

  function eelgrass(ctx,x,y,l,seed){
    // Short grassy colonies are a different species to the tall, bladed kelp.
    ellipse(ctx,x,y,l*.16,l*.055,"#66694b");
    for(let k=-4;k<=4;k++){
      const length=l*(.58+.42*noise(k,seed)),lean=k*l*.046;
      const sway=sin(time*.7+seed+k*.31)*l*.14;
      const ex=x+lean+sway,ey=y-length;
      path(ctx,k%3===0?"#91b37a":"#6b925d",p=>{
        p.moveTo(x+k*l*.024,y);
        p.quadraticCurveTo(x+lean*.3,y-length*.52,ex,ey);
        p.quadraticCurveTo(x+lean*.6+l*.035,y-length*.45,x+k*l*.024+l*.025,y);
        p.closePath();
      },true);
      path(ctx,"#adc48a",p=>{
        p.moveTo(x+k*l*.024,y);p.quadraticCurveTo(x+lean*.3,y-length*.52,ex,ey);
      },false,1.1);
    }
  }
  function coral(ctx,x,y,scale,seed){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    for(let i=0;i<12;i++){
      const angle=(noise(i,seed)-.5)*2.2,length=27+45*noise(i,seed+8), w=4+5*noise(i,seed+6);
      const endX=sin(angle)*length,endY=-cos(angle)*length;
      path(ctx,i%3===0?"#977c58":"#637c62",p=>{p.moveTo(0,0);p.quadraticCurveTo(endX*.2,endY*.8,endX,endY);},false,w);
      for(let k=0;k<6;k++){const f=k/5, px=endX+cos(k)*4,py=endY+sin(k)*4;ellipse(ctx,px,py,2.3,2.7,i%3===0?"#b9a97b":"#9ab68c");}
    }ctx.restore();
  }
  function shell(ctx,x,y,scale,seed){
    ctx.save();ctx.translate(x,y);ctx.rotate((noise(seed,8)-.5)*.7);ctx.scale(scale,scale);
    const fill=gradient(ctx,-32,0,27,0,[0,"#686e59"],[.25,"#9b9168"],[.49,"#d2b87c"],[1,"#6a8469"]);
    path(ctx,fill,p=>{p.moveTo(0,0);p.bezierCurveTo(-52,-9,-49,-51,0,-51);p.bezierCurveTo(48,-48,49,-9,0,0);p.closePath();},true);
    for(let k=-7;k<=7;k++){const a=k/8*PI*.48;path(ctx,"#e1c990",p=>{p.moveTo(0,0);p.quadraticCurveTo(sin(a)*31,-23,45*sin(a),-42*cos(a));},false,2);}
    path(ctx,"#aaaf7b",p=>{p.moveTo(-39,-29);p.quadraticCurveTo(0,-52,39,-29);},false,2.4);ctx.restore();
  }

  // Plant clumps have actual bed anchors and distinct depths; retain clear open sand between them.
  function foreground() {
    const base=portrait?.75:1;
    const patches=portrait?[
      [.035,.44,75,"grass"],[.14,.78,120,"kelp"],[.24,.56,80,"fan"],
      [.38,.79,53,"grass"],[.66,.74,48,"coral"],[.82,.62,90,"grass"],
      [.92,.84,165,"kelp"],[.99,.95,105,"fan"]
    ]:[
      [.026,.47,100,"grass"],[.10,.58,122,"kelp"],[.19,.66,95,"fan"],
      [.27,.41,68,"grass"],[.34,.57,72,"coral"],[.47,.47,56,"grass"],
      [.56,.62,67,"fan"],[.69,.49,62,"grass"],[.78,.59,88,"coral"],
      [.87,.62,116,"kelp"],[.96,.50,92,"grass"],
      [.055,.88,188,"kelp"],[.16,.91,104,"grass"],[.30,.87,98,"kelp"],
      [.39,.93,66,"grass"],[.64,.91,95,"fan"],[.82,.89,92,"grass"],
      [.95,.91,184,"kelp"]
    ];
    // Render the little plants farther back first, then larger nearer fronds and grounded bases.
    patches.sort((a,b)=>a[1]-b[1]);
    for(let i=0;i<patches.length;i++){
      const [u,depth,size,species]=patches[i];
      const x=u*width,y=bedPoint(u,depth),length=size*base;
      if(species==="kelp"){
        // A dark pocket of water behind the broad fronds separates their profiles from fractured rock.
        g.save();g.translate(x,y-length*.45);g.scale(length*.55,length*.60);
        const shade=g.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,"rgba(8,23,25,.73)");shade.addColorStop(.57,"rgba(8,23,25,.47)");
        shade.addColorStop(1,"rgba(8,23,25,0)");g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
        kelp(g,x,y,length,i,i%2?"#82b575":"#78bb88");
      }
      else if(species==="grass")eelgrass(g,x,y,length,i+90);
      else if(species==="fan"){
        holdfast(g,x,y,Math.max(9,length*.09),i);
        seaFan(g,x,y,length,i,time*.65,"#799879","#a9b88a");
      }else{
        holdfast(g,x,y,Math.max(9,length*.09),i);
        coral(g,x,y,length/70,i);
      }
    }
    for(let i=0;i<(portrait?5:10);i++){
      const u=.18+.65*noise(i,681),depth=.34+.59*noise(i,682),x=u*width,y=bedPoint(u,depth);
      const scale=(.19+noise(i,683)*.46)*base;
      ellipse(g,x+scale*7,y+scale*4,scale*33,scale*8,"#48483e");
      shell(g,x,y,scale,i);
    }
  }

  const creatures=[
    {id:"ray",paint:ray,w:460,h:306,share:.249,speed:.17,phase:1.5,labelAt:.80},
    {id:"jelly",paint:jelly,w:407,h:557,share:.503,speed:.12,phase:-1.14,labelAt:.91},
    {id:"school",paint:school,w:466,h:250,share:.248,speed:.20,phase:2.4,labelAt:.96},
  ];
  for(let a of creatures)a.target=document.querySelector('[data-creature="'+a.id+'"]');
  function place(){
    const margin=Math.min(76,height*.095), label=38, water=height-margin*(portrait?1.40:1.55);
    const lanes=portrait?[width,width,width]:[width*.302,width*.395,width*.303];
    const available=water-3*label;
    let top=margin, left=0;
    for(const [i,a] of creatures.entries()){
      const lane=lanes[i], span=portrait?available*a.share+label:water;
      const minW=Math.min(lane-4,230);
      const shapeW=a.w*(portrait&&a.id==="ray"?1.18:1);
      const scale=Math.min(lane*(portrait?.94:.97)/shapeW,(span-label)*(portrait?.96:.89)/a.h);
      const bw=Math.max(minW,shapeW*scale), bh=a.h*scale+label;
      const drift=a.phase+travel*a.speed;
      const x=(portrait?0:left)+(lane-bw)*(.5+(portrait?.13:.24)*sin(drift));
      const baseline=portrait?.5:[.26,.43,.68][i];
      const y=top+(span-bh)*(baseline+.12*sin(drift-1.1));
      const labelTop=Math.max(0,Math.min(bh-label,a.h*scale*a.labelAt));
      Object.assign(a,{x,y,bw,bh,scale,labelTop});
      Object.assign(a.target.style,{left:x+"px",top:y+"px",width:bw+"px",height:bh+"px"});
      a.target.style.setProperty("--label-top",labelTop+"px");
      if(portrait)top+=span;else left+=lane;
    }
  }

  // Quantised ink palette and ASCII glyph atlas. The illustration never paints raw vector
  // pixels to the visible canvas: it samples the source and prints aligned glyphs only.
  const ramp=" .,:;=+*oO#%@";
  const extra="/\\|_-~";
  const chars=ramp+extra;
  const inks=[
    [88,155,200],  // blue water
    [102,193,211], // cyan
    [151,234,208], // seafoam
    [165,205,143], // reef green
    [248,204,133], // amber
    [245,158,139], // coral
    [192,178,246], // lavender
    [242,184,225], // rose
    [177,187,213], // muted silver-lilac, not white
    // Bright ridges are colored pigment rather than overexposed white.
    [132,187,229], [138,222,233], [176,237,214],
    [193,222,157], [244,208,139], [248,174,144],
    [207,186,244], [241,188,225], [194,203,228],
  ];
  const paleOffset=9;
  const tones=10;
  const backgroundInk="#0a151f";
  let grainMap, screenImage, screen, blank;
  function createAtlas(){
    const c=document.createElement("canvas"), a=c.getContext("2d",{willReadFrequently:true});
    const sw=Math.ceil(cellW*dpr), sh=Math.ceil(cellH*dpr);
    c.width=sw*chars.length;c.height=sh*inks.length*tones;
    a.fillStyle=backgroundInk;a.fillRect(0,0,c.width,c.height);
    a.textAlign="center";a.textBaseline="middle";
    for(let hue=0;hue<inks.length;hue++)for(let t=0;t<tones;t++){
      const base=hue>=paleOffset?.60:.53;
      const v=base+(1-base)*(t/(tones-1))**.85, [r,g,b]=inks[hue];
      a.font=(t>=5?"bold ":"")+Math.round(cellH*dpr*1.04)+"px 'Courier New', monospace";
      a.fillStyle="rgb("+Math.round(r*v)+","+Math.round(g*v)+","+Math.round(b*v)+")";
      for(let k=1;k<chars.length;k++)a.fillText(chars[k],k*sw+sw/2,(hue*tones+t)*sh+sh/2);
    }
    // Precomposite the glyphs once. Printing into a packed RGBA buffer is
    // much cheaper than asking Canvas to blend tens of thousands of sprites.
    const image=a.getImageData(0,0,c.width,c.height);
    const glyphs=new Uint32Array(image.data.buffer);
    const stamps=[];
    for(let t=0;t<inks.length*tones;t++)for(let k=0;k<chars.length;k++){
      const tile=new Uint32Array(sw*sh);
      for(let y=0;y<sh;y++){
        const start=(t*sh+y)*c.width+k*sw;
        tile.set(glyphs.subarray(start,start+sw),y*sw);
      }
      stamps.push(tile);
    }
    const xBounds=new Int32Array(cols+1), yBounds=new Int32Array(rows+1);
    for(let i=0;i<=cols;i++)xBounds[i]=Math.round(i*view.width/cols);
    for(let i=0;i<=rows;i++)yBounds[i]=Math.round(i*view.height/rows);
    atlas={stamps,sw,sh,xBounds,yBounds};
    blank=glyphs[0];
    screenImage=output.createImageData(view.width,view.height);
    screen=new Uint32Array(screenImage.data.buffer);
    grainMap=new Float32Array(cols*rows);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)
      grainMap[row*cols+col]=noise(col,row);
  }
  const luminanceAt=(pixels,i)=>.26*pixels[i]+.60*pixels[i+1]+.14*pixels[i+2];
  // Preserve the source pigment's hue even at bright contours. The former
  // brightness shortcut sent every illuminated creature to the same gold ink.
  function pigment(r,g,b,luminance){
    const max=Math.max(r,g,b),min=Math.min(r,g,b),chroma=max-min;
    if(chroma<14)return luminance>115?8:b>=g?0:1;
    const hue=60*(max===r?(g-b)/chroma+((g<b)?6:0):max===g?(b-r)/chroma+2:(r-g)/chroma+4);
    return hue<27?5:hue<73?4:hue<135?3:hue<174?2:hue<204?1:hue<237?0:hue<295?6:7;
  }
  function surfaceGlyph(row,col){
    if(row>6)return 0;
    for(let band=0;band<2;band++){
      const phase=col*.27+.45*sin(col*.11+band)-time*.72+band*1.2;
      const crest=Math.round(1.4+band*2.65+.85*sin(phase));
      const segment=19+band*5,shift=Math.floor(time*.65)+band*8;
      const block=Math.floor((col+shift)/segment),coverage=.48+.29*noise(block,band+628);
      if(row!==crest||(col+shift)%segment>segment*coverage)continue;
      const slope=cos(phase);
      return chars.indexOf(abs(slope)<.72?"~":slope<0?"/":"\\");
    }
    return 0;
  }
  function typeset(){
    const pixels=g.getImageData(0,0,source.width,source.height).data, stride=source.width*4;
    screen.fill(blank);
    const {stamps,sw,xBounds,yBounds}=atlas, pitch=view.width;
    for(let row=0;row<rows;row++){
      const y0=yBounds[row],yLen=yBounds[row+1]-y0;
      for(let col=0;col<cols;col++){
        const p=(row*2*source.width+col*2)*4, q=p+stride;
        const r=(pixels[p]+pixels[p+4]+pixels[q]+pixels[q+4])*.25,
          b=(pixels[p+2]+pixels[p+6]+pixels[q+2]+pixels[q+6])*.25,
          gr=(pixels[p+1]+pixels[p+5]+pixels[q+1]+pixels[q+5])*.25;
        const average=.26*r+.60*gr+.14*b;
        const peak=Math.max(luminanceAt(pixels,p),luminanceAt(pixels,p+4),luminanceAt(pixels,q),luminanceAt(pixels,q+4));
        const luminance=average*.58+peak*.42;
        const grain=grainMap[row*cols+col], bias=(grain-.5)*.067;
        const density=clamp((luminance-27)/165+bias,0,1);
        let glyph=Math.floor(density*(ramp.length-1));
        const wave=surfaceGlyph(row,col);
        if(!wave&&(glyph===0 || density<.19&&grain>Math.min(.94,density*3.18)))continue;
        const left=pixels[p+1]+pixels[q+1],right=pixels[p+5]+pixels[q+5];
        const top=pixels[p+1]+pixels[p+5],bottom=pixels[q+1]+pixels[q+5];
        const dx=left-right, dy=top-bottom, contour=abs(dx)+abs(dy);
        if(glyph<10 && contour>52 && luminance>55 && grain<.77)
          glyph=ramp.length+(abs(dx)>2*abs(dy)?2:abs(dy)>2*abs(dx)?4:dx*dy>0?1:0);
        let hue=pigment(r,gr,b,luminance)+(luminance>164?paleOffset:0);
        let tone=clamp(Math.round((density**.52*.86+grain*.05+(luminance>85&&contour>65?.18:0))*9),0,9);
        if(wave){glyph=wave;hue=row<3?1:0;tone=row<3?6:4;}
        const stamp=stamps[(hue*tones+tone)*chars.length+glyph];
        const x0=xBounds[col],xLen=xBounds[col+1]-x0;
        let dst=y0*pitch+x0, src=0;
        for(let y=0;y<yLen;y++,dst+=pitch,src+=sw)
          for(let x=0;x<xLen;x++)screen[dst+x]=stamp[src+x];
      }
    }
    output.putImageData(screenImage,0,0);
  }
  function draw(){
    if(!atlas||!isOcean()||width<100||height<180)return;
    place();
    g.setTransform(1,0,0,1,0,0);g.drawImage(backing,0,0);
    g.setTransform(source.width/width,0,0,source.height/height,0,0);
    light();
    currents();
    foreground();
    // Open a quiet pocket of water behind the shoal and its labels so the
    // foreground lettering and anatomy don't compete with a bright reef.
    function quietWater(x,y,rx,ry,strength) {
      g.save();g.translate(x,y);g.scale(rx,ry);
      const shade=g.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,"rgba(7,17,27,"+strength+")");
      shade.addColorStop(.52,"rgba(7,17,27,"+strength*.94+")");
      shade.addColorStop(1,"rgba(7,17,27,0)");
      g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const a of creatures){
      const shapeH=a.h*a.scale;
      // Keep the specimen's larger letterforms legible against receding habitat.
      quietWater(a.x+a.bw/2,a.y+shapeH/2,a.bw*.76,shapeH*.68,
        a.id==="school"?(portrait?.88:.72):(portrait?.63:.52));
      quietWater(a.x+a.bw/2,a.y+a.labelTop+15,
        Math.min(a.bw*.55,142),32,.84);
    }
    for(let a of creatures){
      g.save();g.translate(a.x+a.bw/2,a.y+a.h*a.scale/2);g.scale(a.scale*(portrait&&a.id==="ray"?1.18:1),a.scale);
      a.paint();g.restore();
    }
    typeset();
  }
  const isOcean=()=>document.body.dataset.view!=="plain";
  function resize(){
    if(!isOcean())return;
    const bounds=view.getBoundingClientRect(), nextDpr=Math.min(2,window.devicePixelRatio||1);
    // The plain reading view hides the canvas. Never allocate or paint a zero-size canvas.
    if(bounds.width<100||bounds.height<180)return;
    if(atlas&&width===bounds.width&&height===bounds.height&&dpr===nextDpr)return;
    ({width,height}=bounds);
    portrait=width<height*1.04; dpr=nextDpr;
    view.width=Math.round(width*dpr);view.height=Math.round(height*dpr);
    cols=Math.max(1,Math.floor(width/(portrait?5.6:6.4)));rows=Math.max(1,Math.floor(height/(portrait?9:10.2)));
    cellW=width/cols;cellH=height/rows;
    source.width=backing.width=cols*2;source.height=backing.height=rows*2;
    createAtlas();background();draw();
  }
  function tick(now){
    if(!isOcean()||!playing||document.hidden)return;
    const dt=last===null?0:Math.min(.10,(now-last)/1000);
    time+=dt;
    // Keep the hit region stationary while a visitor aims, tabs, or reads a note.
    const aiming=creatures.some(a=>a.target.matches(":focus-visible")||
      (hover.matches&&a.target.matches(":hover")));
    if(!document.body.dataset.inspect&&!aiming)travel+=dt;last=now;
    // Typography is rasterised in coherent frames; 30fps is ample for slow drifting sea life.
    if(painted===null||now-painted>=31){draw();painted=now;}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=painted=null;button.textContent=playing?"Pause motion":"Play motion";
    if(playing&&isOcean()&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  button.addEventListener("click",()=>{playing=!playing;sync();});
  reduced.addEventListener("change",()=>{playing=!reduced.matches;sync();});
  document.addEventListener("visibilitychange",sync);
  document.addEventListener("research:viewchange",()=>{
    if(isOcean())resize();
    sync();
  });
  window.addEventListener("resize",resize);
  new ResizeObserver(resize).observe(view);
  resize();sync();
})();
