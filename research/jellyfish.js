(() => {
  const view = document.getElementById("jellyfish");
  const main = view.parentElement;
  const ctx = view.getContext("2d", { alpha: false });
  const motion = document.getElementById("motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, PI, abs, floor, round, sqrt } = Math;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const noise = (x, y = 0) => { const n = sin(x * 127.1 + y * 311.7) * 43758.545; return n - floor(n); };
  const ocean = () => document.body.dataset.view === "ocean";
  let offsetX, offsetY, W, H, cw, ch, cols, rows, portrait, dpr, grid, cuts;
  let time = 0, drift = 0, frame, last, playing = !reduced.matches;
  const reefs = ["fan", "sponge", "coral"].map((id, i) => ({
    button: document.querySelector('[data-reef="' + id + '"]'), ink: 1 + i
  }));
  const animals = [1,2,4,3].map(ink=>({ink}));

  // One alphabet, six inks. The drawing lives in type cells, including its outlines.
  const inks = [
    ["#1c394b","#28546b","#417c93","#498ca1","#66b3bd","#8bced0"], // surface
    ["#1e4656","#285e6e","#397f89","#52a6ab","#70c9c1","#9ae3ce"], // ray
    ["#403862","#514d79","#706797","#9587bd","#b598d7","#dab4e0"], // jelly
    ["#54374a","#80455a","#a46263","#cc7867","#e99a76","#ffca8d"], // fish
    ["#1d3c3d","#2c5549","#40735d","#57966d","#81b578","#b0ce87"], // kelp
    ["#4d4039","#594c41","#79614c","#9d7c58","#c39d72","#dfb984"]  // sand
  ].flat();
  function put(x, y, c, ink, shade) {
    const fx=x, fy=y;
    x = round(x); y = round(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    offsetX[y*cols+x]=fx-x;
    offsetY[y*cols+x]=fy-y;
    grid[y*cols+x] = c === " " ? 0 : (ink*6 + clamp(round(shade),0,5))*128 + c.charCodeAt(0);
  }
  function type(x, y, str, ink, shade) {
    for (let i=0; i<str.length; i++) if (str[i] !== " ") put(x+i,y,str[i],ink,shade);
  }
  // Place contour marks in fractional cells to keep slopes continuous.
  function ridge(x, y, ink, shade) {
    put(x, y, ink===5 && noise(x,7)>.75?"~":"-", ink, shade);
  }
  function line(x, y, dx, ink, shade) {
    put(x, y, abs(dx)<.32 ? "|" : dx>0 ? "\\" : "/", ink, shade);
  }

  // Two lengths of breaking surf. Foam turns under the lip, shadows trail the crest.
  const breakers = [
    ["             _..---.._",
     "          .-'  .-~~-. '.",
     "       .-'  .-'     (  )",
     "____.-'  .-'     .   '-.___",
     "   ..--~~    ~--..__    ~~~"],
    ["",
     "        _.--~~-._",
     "     .-'   .-~-. )",
     "__.-'  _.-'    '.___",
     "  ~~~''    --.._   "]
  ];
  function surface() {
    const spacing = [27,20,20,27,20];
    const cycle = spacing.reduce((a,b)=>a+b);
    let x=(time*1.9+9)%cycle-cycle;
    for(let i=0;x<cols;i++) {
      const length=spacing[i%spacing.length];
      const rows=breakers[length===27?0:1];
      const lift=.5*sin(time*1.45+2*PI*i/spacing.length);
      rows.forEach((row,j)=>{
        for(let k=0;k<row.length;k++) {
          if(row[k]===" ")continue;
          const shade=j===4?2:k<length*.37+2*(3-j)?5:j===0?5:4;
          put(x+k,1+j+lift*(1-j/4),row[k],0,shade);
        }
      });
      x+=length;
    }
  }

  const bank = u => rows*(portrait?.91:.84) - 3*abs(2*u-1)**2
    + 1.32*sin(u*PI*3-.7) + .84*sin(u*PI*6+.2) + .22*sin(u*PI*15);
  function kelp(x, root, size, seed) {
    // Paired contours give the rooted blades width at the fold and taper at the tip.
    for (const k of [-1,1,0]) {
      const len=round(size*(k ? .54+.31*noise(seed,k) : 1));
      const bend=f=>k*len*.4*f**.7 + f**.7*(1.45*sin(7*f+seed+k-time*.7)+1.55*sin(time*.52+seed));
      for (let j=0; j<len; j++) {
        const f=j/len, px=x+bend(f), py=root-j;
        const slope=bend(f)-bend((j+1)/len);
        const span=sin(PI*f)**.6*(1.12+.4*cos(f*10+k+seed));
        const mark=abs(slope)<.36?"|":slope>0?"\\":"/";
        put(px-span,py,mark==="|"?"(":mark,4,k?3:4);
        if(span>.82)put(px,py,j%3===0?":":mark,4,1);
        put(px+span,py,mark==="|"?")":mark,4,k?2:3);
        if(j===len-1)put(px,py,slope>0?"(":")",4,5);
      }
    }
    type(x-3,root,"_(\\|/)_",5,4);
  }
  function seabed() {
    for (let x=0; x<cols; x++) {
      const u=x/cols, y=bank(u);
      ridge(x,y,5,4);
      for(let r=Math.ceil(y+.7); r<rows; r++) {
        const n=noise(x,r);
        if (n<.4) put(x,r,n<.06?":":n<.10?"o":".",5,1+noise(x+9,r)*2);
      }
      for (let k=1;k<=2;k++) {
        const depth=.33*k+.09*sin(15*u+k*2);
        if (cos(17*u+k*4) > -.35) ridge(x, y+(rows-y)*depth,5,4-k);
      }
    }
  }
  function foreground() {
    const beds = portrait ? [[.804,8],[.92,13]] : [[.029,25],[.074,10],[.32,15],[.683,19],[.93,12],[.97,22]];
    beds.forEach(([u,len],i)=>{
      const x=round(u*cols);
      kelp(x, round(bank(u))+3, Math.min(len,round(rows*.29)), i+1);
    });
    for (const u of portrait?[.21,.72]:[.16,.36,.655,.88]) {
      const y=round(bank(u))+5, x=round(u*cols);
      type(x-3,y-1,".ooo.",5,4);
      type(x-4,y,"(\\|:|/)",5,5);
      type(x-3,y+1,"'\\_/'",5,3);
    }
  }
  function water() {
    // A traveling caustic mesh under the wave faces and pools of sunlight below.
    // Shade moves along stable hatches so the water breathes without sparkling noise.
    const tide=time*.58;
    for(let i=0;i<cols;i++) {
      const u=i/cols;
      for(let j=4;j<rows*.53;j++) {
        const f=(j-4)/rows, v=u+f*.24;
        const n=noise(i,j);
        const ray=cos(v*24+.48*sin(tide+v*11))+cos(v*76-.34*tide)+.48*cos(v*157+tide);
        const light=(ray+1.24)*Math.exp(-f*6);
        const wave=sin(i*.14+j*.63+tide)+.58*sin(j-i*.21+tide*.63);
        if(j<rows*.165 && wave>1.04 && n>.12) {
          put(i,j+.26*sin(tide+i*.24),n>.7?"~":n>.27?"-":"=",0,2.8-14*f+light*.27);
        } else if(light>n*2.25+.32) {
          const mark=n<.19?".":n<.52?",":n<.77?":":"/";
          put(i,j,mark,0,light*.64-.5);
        }
      }
      // Distant crags recede behind the living reef.
      const shelf=rows*(portrait?.83:.735)-rows*(.14*abs(2*u-1)**3+.046*sin(u*14)+.024*cos(u*44)) - noise(i,6)*1.2;
      for(let j=round(shelf);j<bank(u);j++) {
        const n=noise(i,j);
        if(n<.26)continue;
        put(i,j,n>.83?"-":n>.54?":":".",0,n>.81?1:0);
      }
    }
    for(let i=0;i<(portrait?1:3);i++) {
      const range=cols+40;
      for(let k=0;k<5;k++) {
        const pos=(time*(2+i*.6)+i*range*.41-k*7+range*2)%range-12;
        const x=i===1?cols-pos:pos;
        const y=rows*(portrait?.45:.33+i*.092)+2*sin(time*.64-k*.6+i)+2*noise(k,i);
        type(x,y,i===1?"<.><":"><.>",0,1);
      }
    }
    for (let i=0; i<cols*rows/34; i++) {
      const x=noise(i,2)*cols+1.4*sin(time*.44+i), y=6+noise(i,4)*(rows-13)+.9*cos(time*.41+i);
      put(x,y,i%7===0?":":".",0,i%4===0?1:0);
    }
    for (let i=0;i<(portrait?3:5);i++) {
      const x=cols*(portrait?[.07,.82,.95][i]:[.04,.305,.68,.84,.97][i]);
      for(let j=0;j<10;j++) {
        const age=(time*.052+j*.029+noise(i,9))%1;
        const y=(rows-11)*(1-age)+4;
        put(x+1.7*sin(age*13+i)+3*noise(i,j),y,"o.:'O.o:0."[j],0,age>.84?0:1+j%3);
      }
    }
    surface();
  }

  // Draw anatomy at four samples per letter in each direction. Red stores the
  // value, green selects the ink. Only the resulting typeset marks are shown.
  const study=document.createElement("canvas");
  const pen=study.getContext("2d",{willReadFrequently:true});
  const paint=(ink,value)=>"rgb("+value+","+(ink*32)+",0)";
  function fill(path,ink,light,dark=light,top=0,bottom=100) {
    const shade=pen.createLinearGradient(0,top,0,bottom);
    shade.addColorStop(0,paint(ink,light));shade.addColorStop(1,paint(ink,dark));
    pen.fillStyle=shade;
    pen.fill(new Path2D(path));
  }
  function trace(path,ink,v,size) {
    pen.strokeStyle=paint(ink,v);pen.lineWidth=size;
    pen.stroke(new Path2D(path));
  }
  function spot(x,y,r,ink,v) {
    pen.beginPath();pen.ellipse(x,y,r,r*1.5,0,0,PI*2);
    pen.fillStyle=paint(ink,v);pen.fill();
  }
  function specimen(a,paintBody) {
    const {x,y,w,h}=a;
    const width=round(w), height=round(h);
    study.width=width*4;study.height=height*4;
    pen.scale(study.width/100,study.height/100);
    paintBody();
    const data=pen.getImageData(0,0,study.width,study.height).data;
    const ramp="..,:;+*x%o#@";
    for(let j=0;j<height;j++)for(let i=0;i<width;i++) {
      let sum=0, light=0, peak=0, color=0, dx=0,dy=0;
      for(let k=0;k<16;k++) {
        const p=4*((4*j+(k>>2))*study.width+4*i+(k&3));
        const alpha=data[p+3]/255, v=data[p]*alpha;
        sum+=alpha;light+=v;peak=Math.max(peak,v);color+=data[p+1]*alpha;
        dx+=(k&2)?v:-v;dy+=k>7?v:-v;
      }
      if(sum<1.35)continue;
      const ink=a.ink===3 ? 3 : round(color/(32*sum));
      const v=(light/sum*.72+peak*.28)/255;
      const density=clamp(v*(.7+.3*sum/16)+.11*(noise(i,j)-.5),0,1);
      let glyph=ramp[round(density*(ramp.length-1))];
      if(sum<7)glyph=abs(dx)>abs(dy)*2?"|":abs(dy)>abs(dx)*2?"-":dx*dy>0?"/":"\\";
      put(x+i-width/2,y+j,glyph,ink,v*5+.3);
    }
  }
  function ray(a) {
    // Viewed from above the near shoulder, rolling into a turn. The tail trails
    // behind the pelvic fins while the tips lag the wing stroke.
    specimen(a,()=>{
      const t=time*1.24, lift=12*sin(t-.64);
      const left=31+lift, right=40+lift*.95;
      trace("M49 54 C64 37 53 17 76 12 Q88 11 91 "+(5+4*sin(t)),1,169,1.04);
      const mantle="M36 65 C26 52 19 "+(left+3)+" 1 "+left+
        " C15 "+(left+14)+" 13 67 29 74 Q39 79 53 80 C73 82 82 "+
        (right+8)+" 99 "+right+" C78 "+(right-4)+" 69 58 58 60 "+
        "Q52 55 53 46 Q49 51 45 56 Q40 56 36 65Z";
      fill(mantle,1,77,158,23,76);
      pen.save();pen.clip(new Path2D(mantle));
      for(let k=0;k<13;k++) {
        trace("M40 76 Q"+(20+k*.6)+" 60 "+(4+k*2)+" "+(left+k*2),1,124,1);
        trace("M48 80 Q64 "+(66+k*.5)+" "+(65+k*2.85)+" "+(53+k*.3+lift),1,118,1);
      }
      fill("M33 71 Q32 57 51 53 L45 63 Q37 63 33 71 M51 72 Q53 58 78 53 Q63 59 58 71Z",1,222,116,56,71);
      for(let i=0;i<110;i++)spot(noise(i,63)*96,27+noise(i,88)*51,.43+.66*noise(i,19),1,i%4?217:47);
      pen.restore();
      trace("M1 "+left+" C15 "+(left+14)+" 13 67 29 74 Q39 79 53 80 C73 82 82 "+(right+8)+" 99 "+right,1,248,2.45);
      fill("M30 72 Q34 82 27 90 Q37 89 38 78 L48 80 Q49 94 55 96 Q53 89 59 74 Q48 64 30 72",1,130,237,68,91);
      trace("M36 76 Q44 73 52 79",0,12,3.6);
      spot(31,72,2.2,0,15);spot(56,76,2.1,0,15);
    });
  }

  function jelly({x,y,w,h}) {
    const beat=time*1.38, pulse=sin(beat);
    const r=floor(w*(.47-.027*pulse)), cap=round(h*.321);
    const rim=y+cap, lip=u=>rim+cap*.175*(1-u*u)+.31*cos(u*17);
    // Paired ribbons turn edge-on as the bell contracts. Outer tendrils stay separate.
    const count=portrait?7:11;
    for(let i=-count;i<=count;i++) {
      const u=i/(count+.5), length=round((h-cap-2)*(1-.4*u*u-.19*noise(i,5)));
      const root=lip(u);
      const curl=f=>u*r*(1-.27*f)+r*f*(.125*sin(9*f-beat*.67+i*1.2)+.225*sin(beat*.42-f*4))+.82*sin(11*f+beat+i);
      for(let j=1;j<=length;j++) {
        const f=j/length, dx=curl(f), slope=dx-curl((j-1)/length);
        const bright=4.6-2.7*f+.6*cos(i*3);
        line(x+dx,root+j,slope,2,bright);
        if(abs(u)<.51 && i%2===0 && f<.8) {
          const fold=3.2*cos(beat*.7-j*.69+i)*(1-f*.54);
          put(x+dx+fold,root+j,fold>0?")":"(",2,bright+1);
          if(abs(fold)>1.24) put(x+dx+fold*.5,root+j,j%3?"*":"o",2,bright-.5);
        }
      }
    }
    for(let k=-1;k<=1;k++) {
      const len=(h-cap)*(.68-.12*abs(k));
      for(let j=1;j<len;j++) {
        const f=j/len, t=beat*.73+j*.8+k*1.75;
        const px=x+r*(.235*k+.11*sin(t*.4))+.14*j*sin(beat*.47-j*.3);
        const py=lip(k*.2)+j;
        const span=(2.2+cos(t))*(1-f)**.42;
        for(let u=-floor(span);u<=span;u++)
          put(px+u,py,u===0?"*":sin(t+u)>0?")":"(",2,3.75+cos(t+u)-f);
      }
    }
    // Radial canals and a scalloped skirt follow the elliptical bell.
    for(let j=0;j<=cap;j++) {
      const t=j/cap, span=round(r*sqrt(1-(1-t)**2));
      for(let i=-span;i<=span;i++) {
        const u=i/Math.max(1,span), d=abs(u);
        const rib=cos(PI*(u*6+.08*sin(t*6+beat)));
        const n=noise(i,j);
        const glint=n>.86 && t>.12;
        const c=d>.96?(u<0?"/":"\\"):glint?"o":rib>.8?(d<.18?"|":u>0?"\\":"/")
          :n<.21?".":n<.43?":":n<.66?"+":n<.84?"*":t<.55?"#":"%";
        put(x+i,y+j,c,2,glint||d>.96?5:2.6+rib+1.55*(1-t)-u*.6);
      }
    }
    for(let i=-r;i<=r;i++) {
      const u=i/r, px=x+i;
      ridge(px,rim-1.2*(1-u*u),2,3);
      const hem=lip(u);
      for(let j=rim;j<hem-.1;j++) put(px,j,i%3===0?"|":":",2,2);
      put(px,hem,"(_o_)"[(i+r)%5],2,5);
      if(i%4===0) put(px,hem+1,"'",2,4);
      ridge(px,rim-cap*sqrt(1-u*u),2,5);
    }
  }

  function school({x,y,w,h}) {
    // A deep-bodied butterflyfish with a continuous dorsal fin and a forked tail.
    const group=portrait||w<34?[[-.27,.01,.43],[.234,.18,.56],[-.14,.7,.435]]:
      [[-.16,.01,.45],[.25,.31,.52],[-.247,.46,.353],[.035,.815,.386]];
    group.forEach(([u,v,s],i)=>{
      const t=time*2.35+i*2;
      const body={ink:3,x:x+w*u+sin(t*.34)*1.3,y:y+h*v+.62*cos(t*.55),w:w*s,h:Math.max(4,h*s*.74)};
      specimen(body,()=>{
        const flap=sin(t)*9;
        fill("M33 50 Q22 23 2 "+(19+flap)+" Q13 52 2 "+(86+flap)+" Q26 76 33 50",3,211,138,20,85);
        fill("M28 41 Q45 27 40 3 Q64 7 77 32 M38 69 L32 95 Q57 92 68 68",3,201,156);
        const body="M23 49 C41 8 81 11 98 50 Q99 54 92 55 C73 88 41 83 23 58 Z";
        fill(body,3,238,102,24,82);
        pen.save();pen.clip(new Path2D(body));
        for(let k=0;k<3;k++) trace("M"+(36+18*k)+" 11 q-13 44 5 77",3,37,9);
        trace("M26 48 Q53 31 89 44",5,231,2.4);
        pen.restore();
        trace("M30 42 Q61 0 96 45",5,230,3);
        spot(82,44,6,3,25);spot(83,43,2,5,245);
      });
      const eyeX=body.x+body.w*.305,eyeY=body.y+body.h*.39;
      put(eyeX-1,eyeY,".",3,1);
      put(eyeX,eyeY,"O",5,5);
    });
  }

  function turtle(a) {
    // Three-quarter profile. The far paddle lifts first, the closer blade
    // sweeps back under the shell, and the head stays ahead of both.
    specimen(a,()=>{
      const beat=time*1.37, lift=sin(beat);
      const reach=73+10*cos(beat), high=14+10*sin(beat-.65);
      fill("M54 48 Q60 18 "+reach+" "+high+" Q"+(reach+5)+" "+high+" 70 33 L68 51Z",4,178,62,10,47);
      fill("M25 47 Q9 48 1 68 Q10 69 28 59 L17 75 Q34 67 36 52Z",4,154,94,46,72);
      fill("M22 43 C44 52 64 46 77 35 C83 22 97 26 99 38 L95 38 L98 41 C91 51 81 45 75 52 Q51 72 22 55Z",4,221,106,28,61);
      trace("M21 53 Q53 73 81 44",5,216,3.8);
      for(let i=0;i<23;i++)spot(76+noise(i,71)*17,34+noise(i,79)*10,.87,4,89);
      spot(89,34,2.65,5,248);spot(89,34,1.75,4,22);
      trace("M90 41 L98 38",4,52,1.6);
      const shell="M10 51 Q19 47 25 34 C37 6 63 8 74 43 Q55 58 10 51Z";
      fill(shell,4,185,60,17,54);
      pen.save();pen.clip(new Path2D(shell));
      for(let k=0;k<5;k++) {
        const x=14+k*13;
        trace("M"+x+" 15 l6 13 -5 12 5 13",5,236,2.6);
        trace("M"+(x+2)+" 38 l5 -8 5 8 -5 7 Z",4,106,1.6);
      }
      trace("M12 35 L33 28 L43 32 L55 26 L66 30 L73 24 M18 43 Q46 49 75 36",5,200,2);
      pen.restore();
      trace(shell,5,210,1.85);
      const tip=34+13*cos(beat-.5), low=90+7*lift;
      const blade="M62 45 C57 49 60 "+(low-18)+" "+tip+" "+low+
        " Q"+(tip+1)+" "+(low+6)+" "+(tip+11)+" "+(low-3)+" Q78 62 72 46 Q68 40 62 45Z";
      fill(blade,4,200,108,46,low);
      pen.save();pen.clip(new Path2D(blade));
      for(let i=0;i<64;i++)spot(27+noise(i,8)*48,45+noise(i,9)*48,1.1,4,65);
      pen.restore();
      trace(blade,4,228,1.45);
    });
    const eye=a.x+a.w*.384;
    put(eye-1,a.y+a.h*.32,".",4,1);
    put(eye,a.y+a.h*.32,"O",5,5);
    put(eye+1,a.y+a.h*.32,".",4,1);
  }

  // The ledges share the sand's horizon. On narrow screens they outcrop from alternate walls.
  function rock({x,y,w,ink},index) {
    const r=w*.55;
    const low=round(bank(x/cols)+2);
    for(let j=-5; j<=low-y+1;j++) {
      const depth=(j+5)/(low-y+6);
      const spread=r*(.7+.26*Math.sin(Math.min(1,(j+5)/8)*1.57)+.08*depth);
      const flank=round(spread*(1+.055*sin(j*1.7+index)));
      const reach=portrait ? round(flank*Math.max(.19,1-Math.max(0,j-3)*.054)) : flank;
      const left=portrait&&index!==1?-round(x):-reach, right=portrait&&index===1?cols-round(x):reach;
      for(let i=left;i<=right;i++) {
        const u=i/r, n=noise(i+index*200,j);
        const top=-5+round(2.5*u*u+.68*sin(i*.24)+.35*cos(i*.51+index));
        const py=y+j;
        if(j<top || py>bank((x+i)/cols)+1.6+sin(i*.25))continue;
        const rim=j===top || i===left || i===right;
        const shelf=cos(j*1.2+i*.097+.6*sin(i*.25)+index);
        const face=cos(i*.3+j*.18+index)+.5*sin(i*.09-j*.7);
        const value=(portrait&&j>6?.45:1.25)+shelf*.58+face*.5+n-.65*depth;
        const mark=rim?"_-:o+"[floor(n*5)]:shelf>.79?"=---~"[floor(n*5)]:
          face>.67?"//;:+"[floor(n*5)]:n>.66?":":n>.39?".":n>.25?",":" ";
        const pigment=rim?ink:shelf>.79?5:face>.7?1:0;
        put(x+i,py,mark,pigment,rim?3+n*1.25:value);
      }
    }
  }
  function fan(x,y,w,h) {
    // The fan's radial ribs fork and reconnect in a fine net.
    const radius=w*.425;
    for(let j=0;j<=h;j++) {
      const f=j/h, span=radius*sin(f*1.72)**1.29;
      for(let i=-floor(span);i<=span;i++) {
        const u=i/Math.max(1,span), n=noise(i,j);
        const edge=f+.32*u*u;
        if(edge>1+.045*sin(u*21))continue;
        const vein=cos(u*PI*7+.4*sin(j*.93));
        const web=sin(u*45+j*1.7)*cos(u*16-j*1.23);
        const tip=edge>.91;
        if(vein<.1&&abs(web)<.42&&!tip)continue;
        const char=tip?(n>.66?"*":"o"):vein>.66?(abs(u)<.14?"|":u>0?"/":"\\"):n>.6?"+":web>.4?"x":":";
        put(x+i+.7*f*sin(time*.72+f*3),y-j,char,1,tip?4+n:2+vein+n+f);
      }
    }
  }
  function tubes(x,y,w,h) {
    for(const [u,s,depth] of [[-.29,.74,0],[.09,1,0],[.3,.67,0],[-.095,.85,1],[.19,.49,2],[-.33,.42,2]]) {
      const len=round(h*s), r=Math.max(2,round(w*.094*s**.5));
      const px=x+w*u, py=y+depth;
      for(let j=0;j<len;j++) {
        const f=j/len, cx=px+w*u*.28*(f-1),half=round(r*(.82+.18*f));
        for(let i=-half;i<=half;i++) {
          const n=noise(i+round(px),j);
          const c=i===-half?"(":i===half?")":n>.78?"o":n>.46?":":n>.28?"*":".";
          put(cx+i,py-j,c,2,2.6-i/r+1.25*n+.65*sin(f*8+u));
        }
      }
      for(let i=-r;i<=r;i++) {
        const dy=sqrt(1-(i/r)**2)*Math.max(1,r*.29);
        put(px+i,py-len,".",2,0);
        ridge(px+i,py-len-dy,2,4);
        put(px+i,py-len+dy,i%2?"=":"o",2,5);
      }
      const phase=(time*.24+u+2)%1;
      put(px+sin(phase*4),py-len-2-phase*3,"o",2,3-3*phase);
    }
  }
  function staghorn(x,y,w,h) {
    function grow(px,py,angle,len,level,seed) {
      const dx=sin(angle)*len*w/h*.28,dy=-cos(angle)*len;
      const steps=Math.ceil(Math.max(abs(dx),abs(dy)));
      for(let j=0;j<=steps;j++) {
        const f=j/steps, cx=px+dx*f**1.4,cy=py+dy*f;
        const thickness=Math.max(0,round(level*w*.009*(1-.55*f)));
        for(let k=-thickness;k<=thickness;k++)
          put(cx+k,cy,k<0?"(":k>0?")":level>1?"#":abs(angle)<.3?"|":angle>0?"/":"\\",3,3+noise(seed,j)-k);
      }
      if(!level) {put(px+dx,py+dy,"o",3,5);return;}
      for(const dir of [-1,1])grow(px+dx,py+dy,angle*.54+dir*(.31+noise(seed,dir)*.78),len*.72,level-1,seed*3+dir);
    }
    for(let k=-2;k<=2;k++)grow(x+k*w*.075,y,k*.52,h*(.37-.023*abs(k)),3,7+k);
  }
  function reef(a,index) {
    rock(a,index);
    const {x,y,w,h,ink}=a;
    const root=y-4;
    [fan,tubes,staghorn][index](x,root,Math.min(w,cols*.54),h);
    // Small polyps nestle in the cracks where the living colony meets the ledge.
    for(let i=0;i<w*.75;i++) {
      const u=noise(i,index+83)-.5;
      put(x+w*u*.9,root+1+u*u*6-noise(i,9)*2.5,"o:+*"[i%4],ink,2+noise(i,63)*3);
    }
  }

  function layout() {
    // Positions are separate from the moving silhouettes. The reef is the index.
    const places=portrait?
      [[.245,.082,.42,.146],[.71,.093,.4,.227],[.255,.235,.426,.15],[.74,.344,.43,.102]]:
      [[.14,.135,.254,.325],[.389,.112,.214,.377],[.623,.176,.226,.29],[.877,.139,.213,.292]];
    animals.forEach((a,i)=>{
      const [u,v,w,h]=places[i], phase=drift*.35+i*1.53;
      const height=Math.min(rows*h,cols*w*[.61,.98,.56,.52][i]);
      const width=Math.min(cols*w,height*[2.65,1.43,2.58,2.65][i]);
      Object.assign(a,{x:cols*(u+(i===0?.012:.02)*sin(phase)),y:Math.max(6,rows*(v+(portrait?.007:.016)*cos(phase*1.8))),w:width,h:height});
    });
  }
  function anchors() {
    for(const [i,a] of reefs.entries()) {
      const label=a.button.firstElementChild;
      const w=Math.min(cols*.92,Math.max(label.offsetWidth/cw+9,cols*(portrait?.54:.25)));
      const x=clamp(cols*(portrait?[.285,.701,.31][i]:[.175,.50,.825][i]),w/2+.5,cols-w/2-.5);
      const y=round(rows*(portrait?[.56,.719,.873][i]:[.733,.793,.717][i]));
      const h=round(Math.min(rows*(portrait?.108:.19),w*.28));
      const top=y-h-5;
      Object.assign(a,{x,y,w,h});
      Object.assign(a.button.style,{left:(x+.5-w/2)*cw+"px",top:top*ch+"px",width:w*cw+"px",height:(h+9)*ch+"px"});
      a.button.style.setProperty("--label-top",((y-top+.5)*ch-label.offsetHeight/2)+"px");
    }
  }

  // Dragging scatters the actual letters. A stationary tap still selects the note.
  let drag=null, mode="cut", suppressClick=false;
  const threads=[], visitors=[];
  const tools=[...document.querySelectorAll("[data-brush]")];
  for(const tool of tools) tool.addEventListener("click",()=>{
    mode=tool.dataset.brush;
    for(const btn of tools) btn.setAttribute("aria-pressed",btn===tool);
    main.dataset.brush=mode;
  });
  function point(e) {
    const box=view.getBoundingClientRect();
    return [(e.clientX-box.left)/cw-.5,(e.clientY-box.top)/ch-.5];
  }
  function stroke(x,y) {
    const radius=portrait?27:46;
    if(mode==="grow") {
      const {anchor,nodes}=drag.thread;
      const last=nodes.at(-1);
      if(last && Math.hypot(x-anchor.x-last.x,y-anchor.y-last.y)<.67) return;
      nodes.push({x:x-anchor.x,y:y-anchor.y});
      if(nodes.length>480)nodes.shift();
      drag.thread.born=time;
      return;
    }
    const rx=Math.ceil(radius/cw),ry=Math.ceil(radius/ch);
    for(let j=Math.max(0,round(y)-ry);j<=Math.min(rows-1,round(y)+ry);j++) {
      for(let i=Math.max(0,round(x)-rx);i<=Math.min(cols-1,round(x)+rx);i++) {
        const dx=(i-x)*cw,dy=(j-y)*ch,dist=Math.hypot(dx,dy);
        if(dist>=radius) continue;
        const idx=j*cols+i;
        // Only the closest sample determines which side of the stroke a letter moves to.
        if(!cuts[idx] || cuts[idx].dist>dist || time-cuts[idx].born>.55) {
          const angle=Math.atan2(dy,dx)+(noise(i,j)-.5)*.85;
          const speed=(radius-dist+2)*(.92+noise(j,i)*.78);
          cuts[idx]={born:time,dist,dx:speed*cos(angle),dy:speed*sin(angle)};
        }
      }
    }
    for(const {nodes,anchor} of threads) for(const n of nodes) {
      if(Math.hypot((anchor.x+n.x-x)*cw,(anchor.y+n.y-y)*ch)<radius*.7)n.cut=true;
    }
  }
  main.addEventListener("pointerdown",e=>{
    if(!ocean()||!e.isPrimary||e.button!==0||e.target.closest("section"))return;
    suppressClick=false;
    if(e.target.closest("[data-reef] span")||document.body.dataset.inspect)return;
    const [x,y]=point(e);
    const anchor=reefs.find(a=>a.button===e.target) || animals.find(a=>abs(x-a.x)<a.w/2 && y>a.y && y<a.y+a.h) || {x:0,y:0,ink:y>rows-11?4:1};
    drag={id:e.pointerId,x,y,active:false,thread:{anchor,nodes:[],born:time}};
    e.target.setPointerCapture(e.pointerId);
  });
  function move(e) {
    if(!drag||e.pointerId!==drag.id)return;
    const [x,y]=point(e), dx=x-drag.x,dy=y-drag.y;
    if(!drag.active) {
      if(Math.hypot(dx*cw,dy*ch)<7)return;
      drag.active=true;
      if(mode==="grow") {
        threads.push(drag.thread);
        if(threads.length>24)threads.shift();
      }
    }
    const steps=Math.ceil(Math.hypot(dx,dy)*1.35);
    if(!steps)return;
    for(let i=0;i<=steps;i++)stroke(drag.x+dx*i/steps,drag.y+dy*i/steps);
    drag.x=x;drag.y=y;
    if(!playing)draw();
  }
  main.addEventListener("pointermove",move);
  main.addEventListener("pointerup",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    move(e);
    suppressClick=drag.active;
    if(!drag.active&&e.target===view) {
      visitors.push({x:clamp(drag.x,3,cols-4),y:drag.y,born:time});
      if(visitors.length>16)visitors.shift();
      if(!playing)draw();
    }
    drag=null;
  });
  main.addEventListener("pointercancel",()=>{drag=null;});
  main.addEventListener("click",e=>{
    if(suppressClick && e.detail) {
      e.stopPropagation();
      e.preventDefault();
      suppressClick=false;
    }
  },true);

  function additions() {
    for(const {nodes,anchor,born} of threads) {
      const age=time-born;
      if(age>24)continue;
      nodes.forEach(({x,y,cut},i)=>{
        if(cut)return;
        const sway=Math.min(i/12,1)*sin(age*1.7-i*.23)*Math.min(1,age);
        const value=5-Math.max(0,age-19);
        const px=anchor.x+x+sway,py=anchor.y+y;
        const next=nodes[i+1]||nodes[i-1]||nodes[i];
        const angle=Math.atan2(next.y-y,next.x-x);
        const curl=2.4*sin(i*.29-age*1.3);
        const ox=cos(angle+PI/2)*curl,oy=sin(angle+PI/2)*curl*.68;
        put(px+ox,py+oy,i%4===0?"o":":",anchor.ink,value-1);
        put(px-ox,py-oy,i%4===0?"*":".",anchor.ink,value-1);
        put(px,py,"o+*:+"[i%5],anchor.ink,value);
        if(i===nodes.length-1)put(px,py,"@",anchor.ink,5);
      });
    }
    for(const v of visitors) {
      const age=time-v.born, right=v.x<cols/2;
      const x=v.x+(right?1:-1)*age*3.3, y=v.y+1.5*sin(age*2)-age*.5;
      type(x-3,y,right?"><((o>":"<o))><",3,5);
      if(age>.3)put(x+(right?-4:4),y-1,"o",0,3);
    }
  }
  // Rasterize each character once per ink and pixel density.
  const atlas=document.createElement("canvas");
  let tileW, tileH, buffer, pixels, paper;
  const stamps=[];
  function typeset() {
    tileW=Math.ceil(cw*dpr*1.6);
    tileH=Math.ceil(ch*dpr*1.5);
    atlas.width=tileW*96;
    atlas.height=tileH*inks.length;
    const pen=atlas.getContext("2d");
    pen.fillStyle="#081621";
    pen.fillRect(0,0,atlas.width,atlas.height);
    pen.textAlign="center";
    pen.textBaseline="middle";
    pen.font=round(ch*1.14*dpr)+"px 'Courier New',monospace";
    inks.forEach((ink,j)=>{
      pen.fillStyle=ink;
      for(let i=0;i<96;i++)
        pen.fillText(String.fromCharCode(i+32),(i+.5)*tileW,(j+.5)*tileH);
    });
    // Omit blank pixels so adjacent strokes and scattered letters can overlap.
    const image=pen.getImageData(0,0,atlas.width,atlas.height);
    const data=new Uint32Array(image.data.buffer);
    paper=data[0];
    for(let shade=0;shade<inks.length;shade++) for(let c=32;c<128;c++) {
      const dots=[];
      for(let j=0;j<tileH;j++) for(let k=0;k<tileW;k++) {
        const rgba=data[(shade*tileH+j)*atlas.width+(c-32)*tileW+k];
        if(rgba!==paper)dots.push(j*view.width+k,rgba);
      }
      stamps[shade*128+c]=new Uint32Array(dots);
    }
    buffer=ctx.createImageData(view.width,view.height);
    pixels=new Uint32Array(buffer.data.buffer);
  }
  function draw() {
    grid.fill(0);
    layout();
    water();
    ray(animals[0]); jelly(animals[1]); turtle(animals[2]); school(animals[3]);
    seabed();
    reefs.forEach(reef);
    foreground();
    additions();
    pixels.fill(paper);
    const pitch=buffer.width;
    for(let i=0;i<grid.length;i++) {
      const id=grid[i], cut=cuts[i];
      if(cut&&time-cut.born>=3.4)cuts[i]=null;
      if(!id)continue;
      let x=(i%cols+.5+offsetX[i])*cw,y=(floor(i/cols)+.5+offsetY[i])*ch;
      let ink=id>>7;
      if(cuts[i]) {
        const age=time-cut.born;
        const amount=(.93+.07*Math.min(1,age*5))*(1-clamp((age-1.1)/2.3,0,1)**2)**2;
        x+=cut.dx*amount;
        y+=(cut.dy-age*7)*amount;
        if(ink%6<5)ink+=round(amount);
      }
      const dots=stamps[ink*128+(id&127)];
      const left=round(x*dpr-tileW/2),top=round(y*dpr-tileH/2);
      const base=top*pitch+left;
      if(left>=0 && left+tileW<=pitch) {
        for(let k=0;k<dots.length;k+=2) pixels[base+dots[k]]=dots[k+1];
      } else {
        for(let k=0;k<dots.length;k+=2) {
          const col=left+dots[k]%pitch;
          if(col>=0 && col<pitch)pixels[base+dots[k]]=dots[k+1];
        }
      }
    }
    ctx.putImageData(buffer,0,0);
  }
  function resize() {
    if(!ocean())return;
    const {width,height}=view.getBoundingClientRect();
    const ratio=Math.min(2,devicePixelRatio||1);
    if(width<100||height<180||(width===W&&height===H&&ratio===dpr))return;
    W=width; H=height; dpr=ratio;
    view.width=round(W*dpr);view.height=round(H*dpr);
    portrait=W<Math.max(710,H*1.02);
    cols=floor(W/(portrait?4.8:5.6));
    rows=floor(H/(portrait?8.25:9.4));
    cw=W/cols;ch=H/rows;
    typeset();
    grid=new Uint16Array(cols*rows);
    offsetX=new Float32Array(grid.length);
    offsetY=new Float32Array(grid.length);
    cuts=new Array(grid.length);
    threads.length=visitors.length=0;
    drag=null;
    anchors();
    draw();
  }
  function tick(now) {
    if(!playing||!ocean()||document.hidden)return;
    if(!last||now-last>=32) {
      const dt=last?Math.min(.1,(now-last)/1000):0;
      time+=dt;
      if(!drag&&!document.body.dataset.inspect)drift+=dt;
      last=now;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=null;
    motion.textContent=playing?"Pause motion":"Play motion";
    if(playing&&ocean()&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  motion.addEventListener("click",()=>{playing=!playing;sync();});
  reduced.addEventListener("change",()=>{playing=!reduced.matches;sync();});
  document.addEventListener("visibilitychange",sync);
  document.addEventListener("research:viewchange",()=>{drag=null;resize();sync();});
  new ResizeObserver(resize).observe(view);
  window.addEventListener("resize",resize);
  resize();sync();
})();
