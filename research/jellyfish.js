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

  // Inks go from the shadow of each material to its highest reflected light.
  const inks = [
    ["#102f49","#184c68","#226b89","#308eaa","#5ac7d0","#93e4e4"], // surface
    ["#114458","#186779","#1f949f","#36bbba","#60dfcc","#82e9cf"], // ray
    ["#303471","#5551a3","#826acd","#ac8aeb","#b591ec","#deb7f7"], // jelly
    ["#693352","#9f4061","#d45a62","#fa805f","#ffac67","#ffda96"], // fish
    ["#113938","#1e5e50","#348569","#48ae79","#81d786","#caed98"], // kelp
    ["#473438","#684844","#95614f","#bc8355","#e6ac68","#ffd99b"], // sand
    ["#502c65","#863980","#b8569e","#e87cb3","#fc9ec5","#ffc9c2"], // rose
    ["#10243b","#162e48","#1c3b58","#274e68","#366681","#4983a0"]  // distance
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
          const py=1+j+lift*(1-j/4);
          put(x+k,py,row[k],0,shade);
          if(j===0 && k%3!==1)put(x+k+.6,py-.65,".",0,3+sin(time*1.4+k));
          if(j===3 && k<length*.28)put(x+k,py+.83,"~",0,2);
          if(j===1 && k>length*.64 && k%2===0)put(x+k,py+.93,":",1,3);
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
  // Small colonies break the skyline of the reef. Every frond grows from a
  // holdfast on a ledge, with the longest, lightest blades catching the tide.
  function fronds(x,y,h,lean,ink,seed) {
    const total=round(clamp(h*.45,4,11));
    for(let k=0;k<total;k++) {
      const offset=k/(total-1)-.5;
      const length=h*(.6+.4*noise(seed,k))*(1-.57*abs(offset));
      const angle=lean+1.07*offset;
      const drift=time*.64+seed+offset*.8;
      const trace=f=>h*(angle*f+.11*sin(drift-6*f)*f**1.4);
      for(let j=0;j<=length;j++) {
        const f=j/length, px=x+trace(f), py=y-j;
        const dx=trace(f)-trace((j+1)/length);
        const tone=1.35+2*f+sin(f*5+k)*.78;
        line(px,py,dx,ink,tone);
        if(h>10 && j>1 && j<length-1) {
          const dir=j%2?1:-1;
          put(px+dir,py-.32,dir>0?"/":"\\",ink,tone+.35);
          if(h>16 && k%3===0)put(px+dir*1.76,py-.86,dir>0?")":"(",ink,tone-.4);
        }
        if(j>length-1)put(px,py,"'",ink,tone+1);
      }
    }
  }

  function polyp(x,y,r,ink,seed) {
    for(let j=0;j<10;j++) {
      const theta=PI*(j/9-.5)*.86+.12*sin(time+seed+j*.58);
      const len=r*(.56+.48*noise(seed,j));
      for(let i=0;i<=len;i++) {
        const px=x+sin(theta)*i*1.34,py=y-i*cos(theta);
        const c=i>len-1?j%3?"o":"*":abs(theta)<.3?"|":theta>0?"/":"\\";
        put(px,py,c,ink,1.6+2.95*i/len);
      }
    }
    type(x-2,y,"(\\|/)",ink,2);
  }

  function starfish(x,y,r,angle) {
    for(let k=0;k<5;k++) {
      const a=k*PI*.4+angle;
      for(let j=0;j<=r*1.5;j++) {
        const f=j/(r*1.5), u=x+1.3*j*cos(a+.15*f), v=y+.74*j*sin(a+.15*f);
        put(u,v,j%2?"+":"*",3,5-f);
        if(f<.63)put(u+sin(a),v-cos(a),":",3,3);
      }
    }
    put(x,y,"o",5,5);
  }

  function garden() {
    for(const side of [-1,1]) {
      const at=u=>round(cols*(side<0?u:1-u));
      // The near walls crop out of the frame. Their overhangs bracket the
      // distant school and let the eye follow the ravine into the dark.
      const depth=portrait?.62:.415;
      const lip=cols*(portrait?.064:.105);
      for(let j=floor(rows*depth);j<rows;j++) {
        const t=(j/rows-depth)/(1-depth);
        const width=lip*t**.68*(.95+.16*sin(j*.52+side)+.24*cos(j*.16));
        for(let i=0;i<width;i++) {
          const n=noise(i,j), contour=cos(i*.32+j*.72+side);
          const c=i>width-1?"o":contour>.63?"=":n>.64?"/":n>.24?":":".";
          put(side<0?i:cols-1-i,j,c,contour>.4?1:7,i>width-1?2:1.2+contour+n);
        }
      }
      if(!portrait) {
        for(let j=0;j<6;j++) {
          const u=.007+j*.014;
          const base=rows*(.56+j*.047);
          fronds(at(u),base,rows*(.19-.014*j),-side*.32,j%2?7:1,j+side);
        }
        for(let i=0;i<4;i++) {
          const u=.018+i*.026;
          const x=at(u),y=bank(x/cols)+4;
          fronds(x,y,(.265-i*.033)*rows,side*.35,i%2?4:1,i+36);
        }
      }
    }
  }
  function foreground() {
    const beds = portrait ? [[.782,9],[.917,14]] : [[.038,28],[.071,14],[.32,17],[.67,18],[.927,12],[.96,27]];
    beds.forEach(([u,len],i)=>{
      const x=round(u*cols);
      kelp(x, round(bank(u))+3, Math.min(len,round(rows*.29)), i+1);
    });
    const colonies=portrait?[[.061,5,1],[.6,4,6],[.935,6,3]]:
      [[.018,10,6],[.097,6,3],[.267,7,6],[.305,4,3],[.38,5,4],[.61,5,6],[.713,7,1],[.903,6,6],[.985,10,3]];
    for(const [u,h,ink] of colonies) {
      const y=bank(u)+2;
      const x=cols*u;
      fronds(x,y,h*1.42,-.55,4,h);
      polyp(x,y,h,ink,h+1);
      polyp(x+h*.75,y+.8,h*.65,ink,h+4);
    }
    // Foreground rocks, feather stars and low grasses enter from below.
    for(const side of [-1,1]) {
      const reach=cols*(portrait?.24:.28);
      for(let i=0;i<reach;i++) {
        const x=side<0?i:cols-1-i;
        const top=rows-(portrait?3:7)*(1-i/reach)**.64+sin(i*.43)*.65+1.2*sin(i*.17+side);
        for(let j=Math.floor(top);j<rows;j++) {
          const n=noise(i,j);
          put(x,j,j<top+.25?"~":n>.62?":":n>.32?"+":".",j<top+.3?5:1,j<top+.25?3:2*n);
        }
        if(i%9===2)fronds(x,top,3+noise(i,49)*(portrait?2:6),-.24*side,i%3===0?1:4,i);
      }
      if(!portrait)polyp(cols*(side<0?.105:.892),rows-3,5,side<0?3:6,25);
    }
    const stars=portrait?[.45]:[.282,.732];
    for(const u of stars)starfish(round(u*cols),round(bank(u)+.54*(rows-bank(u))),portrait?2:3,.4+u*9);
    for (const u of portrait?[.21,.72]:[.204,.399,.655,.85]) {
      const y=round(bank(u))+5, x=round(u*cols);
      type(x-3,y-1,".ooo.",5,4);
      type(x-4,y,"(\\|:|/)",5,5);
      type(x-3,y+1,"'\\_/'",5,3);
    }
  }
  // Compute the illumination in the same moving grid as the type. The surface
  // focus spreads into a fan of rays. The ripples refract each ray separately.
  let wash, emission, scratch, lightImage;
  const lightMap=document.createElement("canvas");
  const lamp=lightMap.getContext("2d",{alpha:false});
  const pointer={x:-1000,y:-1000,time:-100};
  main.addEventListener("pointermove",e=>{
    if(!playing||!ocean()||document.body.dataset.inspect)return;
    [pointer.x,pointer.y]=point(e);
    pointer.time=time;
  });
  function water() {
    const tide=time*.54;
    const exposure=Math.max(0,1-(time-pointer.time)*.65);
    const sun=.395+.028*sin(tide*.37);
    const lens=wash, moon=animals[1];
    for(let i=0;i<cols;i++) {
      const u=i/cols;
      const a=cos(u*16+tide*.5)*.6+.36*cos(u*47-tide*.41);
      for(let j=0;j<rows;j++) {
        const d=j/rows, f=Math.max(0,d-4/rows);
        if(d>.65) {
          const p=(j*cols+i)*4;
          const sand=clamp((d-.78)*4,0,1);
          lens[p]=3+6*sand;lens[p+1]=9+2*sand;lens[p+2]=22-3*sand;lens[p+3]=255;
          continue;
        }
        const n=noise(i,j);
        const az=(u-sun+.12*d)/(1+d*1.2);
        const beam=f>.57?0:cos(az*66+.85*sin(az*17+tide*.41))+.52*cos(az*147-tide*.58)+.48*cos(az*281+tide*.6);
        const broad=Math.exp(-az*az*22);
        const shaft=Math.max(0,beam+.37)*(.08+.92*broad)*Math.exp(-f*4.4);
        const sky=(.46+.55*broad+.11*a)*Math.exp(-f*5.7);
        const caustic=f>.25?0:cos(i*.134+j*.61+tide)+.76*sin(j-i*.167+tide*.67)+.29*cos(j*.34+i*.28);
        const fleck=Math.max(0,caustic-.73)*Math.exp(-f*9);
        const light=sky*1.12+shaft*.94+fleck*.39;
        const violet=d>.62?0:Math.max(0,1-((i-moon.x)/(1.03*moon.w))**2-((j-moon.y-moon.h*.22)/(.59*moon.h))**2)**2;
        const torch=exposure>0 ? exposure*Math.max(0,1-((i-pointer.x)*cw/123)**2-((j-pointer.y)*ch/123)**2)**3 : 0;
        const idx=(j*cols+i)*4;
        lens[idx]=3+light*3+violet*21+torch*5;
        lens[idx+1]=9+light*25+violet*4+torch*36;
        lens[idx+2]=22+sky*35+shaft*24+fleck*14+violet*37+torch*42;
        lens[idx+3]=255;
        if(j<4)continue;
        if(fleck>.22 && n>.11) {
          put(i,j+.23*sin(tide+i*.18),n>.71?"~":n>.27?"-":"=",0,1.2+fleck*3.6);
        }else if(shaft>.24+n*.61) {
          put(i,j,n<.19?".":n<.46?",":n<.69?":":az<-.04?"/":"\\",0,shaft*1.35-.39);
        }
      }
      // Distant crags recede behind the living reef.
      const shelf=rows*(portrait?.81:.698)-rows*(.28*abs(2*u-1)**3+.044*sin(u*14)+.031*cos(u*44)) - noise(i,6)*1.2;
      for(let j=round(shelf);j<bank(u);j++) {
        const n=noise(i,j);
        if(n<.26)continue;
        put(i,j,n>.87?"/":n>.64?":":".",7,n>.80?2:0);
      }
    }
    // A shoal follows the current up the far side of the reef. Individuals
    // bank together at the turn, showing a flash of silver on their flanks.
    const shoal=portrait?32:105;
    for(let k=0;k<shoal;k++) {
      const u=(time*.032+noise(k,107))%1;
      const phase=u*PI*1.88-time*.16;
      const spread=sin(PI*u)**1.45;
      const x=cols*(u*1.16-.09)+1.7*sin(k+time);
      const y=rows*((portrait?.445:.5)+.113*sin(phase+.85)+(.016+.103*spread)*(noise(k,23)-.5));
      const flash=Math.max(0,cos(phase*3+time*1.63+k*.14));
      const size=noise(k,72);
      const tone=.2+1.65*flash+size*.74;
      if(size>.82) {
        type(x,y,"><->",0,tone);
        put(x+1,y-.25,".",1,tone);
      } else if(size>.42)type(x,y,"->",0,tone);
      else put(x,y,cos(phase)>.35?"\\":cos(phase)<-.55?"/":"-",0,tone);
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
    const ramp=a.ink===1?"..,:;+*oxO%#":"..,:;+*x%o#@";
    for(let j=0;j<height;j++)for(let i=0;i<width;i++) {
      let sum=0, light=0, peak=0, color=0, dx=0,dy=0;
      for(let k=0;k<16;k++) {
        const p=4*((4*j+(k>>2))*study.width+4*i+(k&3));
        const alpha=data[p+3]/255, v=data[p]*alpha;
        sum+=alpha;light+=v;peak=Math.max(peak,v);color+=data[p+1]*alpha;
        dx+=(k&2)?v:-v;dy+=k>7?v:-v;
      }
      if(sum<1.35)continue;
      const ink=round(color/(32*sum));
      const v=(light/sum*.72+peak*.28)/255;
      if(v<.137) {put(x+i-width/2,y+j," ",0,0);continue;}
      const density=clamp(v*(.7+.3*sum/16)+(a.ink===1?.24:.128)*(noise(i,j)-.5),0,1);
      let glyph=ramp[round(density*(ramp.length-1))];
      if(sum<7)glyph=abs(dx)>abs(dy)*2?"|":abs(dy)>abs(dx)*2?"-":dx*dy>0?"/":"\\";
      put(x+(a===animals[2]?-1:1)*(i-width/2),y+j,glyph,ink,v*5+.3);
    }
  }
  function ray(a) {
    // Viewed from above the near shoulder, rolling into a turn. The tail trails
    // behind the pelvic fins while the tips lag the wing stroke.
    specimen(a,()=>{
      const t=time*.94, lift=14*sin(t-.6), bank=sin(time*.44);
      const left=23+lift+6*bank, right=41+lift-6*bank;
      // The slender tail follows the roll long after the wings change direction.
      trace("M48 45 C57 23 49 14 67 10 Q78 8 83 "+(5+3*sin(t)),1,193,.91);
      trace("M48 45 Q53 36 55 22",1,184,1.1);
      // The flexible outer thirds curl before the next downstroke.
      const wing="M37 48 C26 "+(46+lift*.5)+" 21 "+(left-4)+" 1 "+left+
        " C12 "+(left+5)+" 11 "+(66+lift*.65)+" 34 75 Q45 80 56 79 C80 "+
        (79+lift*.55)+" 82 "+(right+7)+" 99 "+right+
        " C82 "+(right-7)+" 76 "+(51+lift*.46)+" 61 48 C56 47 52 44 52 39 "+
        "Q51 32 54 27 Q49 30 46 37 Q43 44 37 48Z";
      fill(wing,1,61,124,25,79);
      pen.save();pen.clip(new Path2D(wing));
      // Two broad mantles of pigment meet down the backbone.
      for(const side of [-1,1]) {
        pen.save();
        if(side>0){pen.translate(100,5);pen.scale(-1,1);}
        const tip=side<0?left:right-5;
        for(let k=0;k<24;k++) {
          const f=k/24;
          trace("M45 75 Q"+(14+26*f)+" "+(60+lift*.6+6*f)+" "+(2+32*f)+" "+(tip+(48-tip)*f),1,k%4===0?140:75,.66);
        }
        fill("M26 48 Q35 57 46 44 Q41 53 44 58 Q39 56 33 63 Q31 54 26 48Z",1,198,140,43,63);
        trace("M25 47 Q37 58 45 45",1,208,.83);
        for(let i=0;i<120;i++) {
          const u=noise(i,57+side), v=noise(i,51+side);
          const x=9+u*30,y=tip+(71-tip)*u+v*19-8;
          spot(x,y,.32+.62*noise(i,97),1,i%4?227:32);
        }
        pen.restore();
      }
      fill("M29 46 C36 49 40 51 47 41 Q45 52 36 59 Q37 51 29 46 M53 44 Q55 52 70 48 Q59 54 58 60 Q52 56 53 44",1,218,150,45,59);
      trace("M51 40 Q43 51 45 61",0,49,1.2);
      fill("M30 68 Q37 53 43 61 L45 67 Q56 56 67 68 Q56 83 43 77Z",1,99,185,59,76);
      for(let i=0;i<5;i++) {
        trace("M"+(30+i*1.79)+" 65 q1.4 3.3 4.7 4.8",0,72,1);
        trace("M"+(61-i*1.79)+" 67 q-1.5 3.4 -4.7 5",0,72,1);
      }
      pen.restore();
      trace(wing,1,179,1.07);
      trace("M1 "+left+" C12 "+(left+5)+" 11 "+(66+lift*.65)+" 34 75 Q45 80 56 79 C80 "+
        (79+lift*.55)+" 82 "+(right+7)+" 99 "+right,1,232,1.31);
      // Front-facing feeding lobes and wide mouth remain separate in silhouette.
      fill("M32 70 Q34 83 26 90 Q34 91 37 78 Q42 73 51 79 Q50 89 56 94 Q55 84 59 74 Q52 65 32 70Z",1,121,220,69,93);
      trace("M36 75 Q43 71 53 78",0,2,5);
      trace("M36 79 Q41 77 51 82",1,225,1.42);
      trace("M34 74 Q35 85 27 89 M56 76 Q52 88 56 94",1,232,1.3);
      spot(31,70,1.7,0,1);spot(59,74,1.67,0,1);
      spot(31,69,.68,1,237);spot(59,73,.66,1,237);
    });
  }

  function jelly({x,y,w,h}) {
    const beat=time*1.38, pulse=sin(beat);
    const r=w*(.464-.023*pulse), cap=Math.min(h*.37,r*.61)*(1+.05*pulse);
    const rim=y+cap;
    const tilt=-.097+.058*sin(time*.41);
    const lip=u=>rim+r*tilt*u+cap*.235*(1-u*u)+.46*cos(u*PI*9);
    // Each pulse pulls the oral arms inward, followed by the outer skirt.
    // Very fine filaments stay widely spaced even when the tide reverses.
    const count=clamp(round(r*.53),4,14);
    for(let i=-count;i<=count;i++) {
      const u=sin(1.38*i/count), length=(h-cap)*(.948-.39*u*u-.205*noise(i,5));
      const root=lip(u)-1;
      const curl=f=>r*(u*(1-.22*f)+f*(.092*sin(10*f-beat*.6+i*1.6)
        +.24*sin(beat*.46-4*f)+.055*sin(17*f+beat*.37+i))+.31*f);
      for(let j=0;j<length;j++) {
        const f=j/length, dx=curl(f), slope=dx-curl((j-1)/length);
        const bright=4.38-3.18*f+.61*cos(i*3)+.61*sin(f*14-beat);
        const ink=i%5===0?6:i%3===0?0:2;
        if(j%7===0 && i%4===0) put(x+dx,root+j,"o",ink,bright+1);
        else line(x+dx,root+j,slope,ink,bright);
        if(abs(slope)>1.25)put(x+dx-slope*.53,root+j-.49,"~",ink,bright-.7);
      }
    }
    // Folded, ruffled oral arms cross in front of the more distant threads.
    for(let k=-1;k<=1;k++) {
      const len=(h-cap)*(.75-.107*abs(k)+.082*sin(k*7));
      for(let j=1;j<len;j++) {
        const f=j/len,t=beat*.69-f*12+k*1.58;
        const px=x+r*(.19*k*(1-.35*f)+.089*sin(t*.57)+.19*f*sin(t*.36+k*.3)-.105*f);
        const py=lip(k*.18)+j-2;
        const span=(.084*r+.6)*(.28+.72*abs(cos(t)))*(1-f)**.56;
        for(let u=-floor(span);u<=span;u++) {
          const v=u/Math.max(1,span), side=cos(t+v*2), lace=sin(t*2.9+v*3);
          const mark=abs(v)>.69?(lace>.1?"o":"*"):side>.55?"}":side<-.55?"{":lace>.46?"+":":";
          put(px+u,py+.55*sin(t+v),mark,k%2===0&&side>.22?6:2,3.1+1.4*side+lace*.61-1.8*f);
        }
      }
    }
    // The bell is translucent between its meridians. Broken arcs of beads
    // follow the curved surface rather than a flat noise field.
    for(let i=-floor(r);i<=r;i++) {
      const u=i/r, breadth=sqrt(1-u*u);
      const edge=rim+tilt*i;
      const top=edge-cap*breadth, bottom=lip(u);
      const meridian=Math.asin(u)*4;
      for(let j=0;j<bottom-top;j++) {
        const v=j/(bottom-top), n=noise(i,j);
        const arch=cos(meridian*2+u*(v-1)*5);
        const net=cos(meridian*4+v*4)*sin(v*19+u*3);
        const glow=sin(PI*(v**.77))*(.65+.35*arch);
        const band=sin(v*PI*4+u*u*2);
        let tone=1.45+arch*.95+net*.7+1.22*(1-v)+glow-.48*u;
        let c=arch>.86?(abs(u)<.1?"|":u<0?"/":"\\"):n>.75?"+":net>.22?"*":n>.31?":":".";
        let hue=2;
        if(v>.78) {
          hue=band>0?6:2;
          c=arch>.5?"|":v>.9?"o":":";
          tone=1+arch+3*(v-.78);
        } else if(n>.9 && v<.55) { c=n>.976?"O":"o";tone=5; }
        else if(glow>.73 && band<-.5){hue=6;c=n>.55?"o":"*";tone=4;}
        put(x+i,top+j,c,hue,tone);
      }
      const scallop=cos(u*PI*9);
      ridge(x+i,top,2,5);
      if(breadth>.3) {
        put(x+i,top+1,nacre(i),2,4.5-.8*u);
        put(x+i,bottom-1.3,scallop>.25?"o":"=",6,3.8+scallop);
        put(x+i,bottom,scallop<-.35?"^":"~",2,5);
        if(scallop>.58)put(x+i,bottom+1,"*",6,4.5);
      }
    }
  }
  function nacre(i) {return i%4===0?"*":i%2===0?"+":".";}

  function school({x,y,w,h,fish}) {
    // A loose diagonal shoal peels away from the reef, with the smaller
    // silhouettes just behind the leading pair. Tail beats stay out of phase.
    const group=portrait?
      [[-.17,-.48,.95],[.014,-.125,1.03],[.191,-.52,.87],[.32,.09,1],[.545,.57,.95],[.83,.69,.96]]:
      [[-.51,-.04,.8],[-.415,.235,.84],[-.334,-.09,1.04],[-.226,.26,.89],[-.102,.06,.79],
       [.015,.199,.89],[.078,-.076,1.07],[.222,-.345,.84],[.249,.084,.87],[.385,-.225,1.02],[.51,-.51,.845]];
    group.forEach(([u,v,s],i)=>{
      const t=time*2.55+i*1.51;
      const size=Math.max(5.9,fish*s);
      const px=x+w*u+sin(t*.285)*.6;
      const py=y+h*v+.37*cos(t*.3)+h*.035*sin(t*.169+u*5);
      if(size<8.65 || (portrait && size<10.5)) {
        type(px-2.5,py,"><(o>",3,4+.68*cos(t*.33));
        type(px-1,py-.82,".-.",3,3);
        type(px-1,py+.92,"'-'",3,2);
      } else {
        const len=round(size), half=clamp(round(size*.11),1,2);
        for(let k=0;k<len;k++) {
          const f=k/len,tx=px+k-len*.5;
          if(f<.25) {
            const tail=half*(1-f*3.5);
            put(tx,py-tail+.58*sin(t),"\\",3,4);
            put(tx,py+tail+.58*sin(t),"/",3,3);
          } else {
            const amp=(half+.32)*sqrt(Math.max(0,1-((f-.618)/.38)**2));
            for(let j=-floor(amp);j<=amp;j++) {
              const stripe=cos(f*21);
              const mark=j===0&&f>.735&&f<=.735+1/len?"o":f>.9?">":stripe>.3?")":j<0?"+":":";
              put(tx,py+j,mark,3,mark==="o"?5:3.32-.85*j-stripe);
            }
            ridge(tx,py-amp-.38,3,4.6);
            ridge(tx,py+amp+.38,3,2.65);
          }
        }
      }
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
    const eye=a.x-a.w*.384;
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
        const edge=f+.35*u*u;
        if(edge>1+.045*sin(u*21))continue;
        const vein=cos(u*PI*7+.4*sin(j*.93));
        const web=sin(u*45+j*1.7)*cos(u*16-j*1.23);
        const tip=edge>.87;
        if(vein<-.45&&abs(web)<.38&&!tip)continue;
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
      const dx=sin(angle)*len*w/h*.3,dy=-cos(angle)*len;
      const steps=Math.ceil(Math.max(abs(dx),abs(dy)));
      for(let j=0;j<=steps;j++) {
        const f=j/steps, cx=px+dx*f**1.4,cy=py+dy*f;
        const thickness=Math.max(0,round(level*w*.009*(1-.55*f)));
        for(let k=-thickness;k<=thickness;k++)
          put(cx+k,cy,k<0?"(":k>0?")":level>1?"#":abs(angle)<.3?"|":angle>0?"/":"\\",3,3+noise(seed,j)-k);
      }
      if(!level) {
        put(px+dx,py+dy,"o",3,5);
        if(seed%2)put(px+dx+.85,py+dy-.54,"*",6,4);
        return;
      }
      for(const dir of [-1,1])grow(px+dx,py+dy,angle*.54+dir*(.31+noise(seed,dir)*.78),len*.72,level-1,seed*3+dir);
    }
    for(let k=-3;k<=3;k++) grow(x+k*w*.052,y,k*.365+.1*sin(k),h*(.39-.035*abs(k))*(k%2?.84:1),3,7+k);
  }
  function reef(a,index) {
    rock(a,index);
    const {x,y,w,h,ink}=a;
    const root=y-4;
    [fan,tubes,staghorn][index](x,root,Math.min(w,cols*.54),h);
    // Alternate spurs and little anemones grow out of the same rock.
    const spread=Math.min(w,cols*.54);
    for(const side of [-1,1]) {
      const px=x+spread*.392*side, py=root+1.35;
      fronds(px,py,h*.59,side*.52,index===0?4:1,index+side*11);
      if(index===2||(!portrait&&side<0))
        polyp(px+side*1.3,py,h*.33,index===2?6:3,index+37);
      if(index===1)fronds(px-side*.07*spread,py,h*.43,side*.55,2,side+27);
    }
    // Small polyps nestle in the cracks where the living colony meets the ledge.
    for(let i=0;i<w*.75;i++) {
      const u=noise(i,index+83)-.5;
      put(x+w*u*.9,root+1+u*u*6-noise(i,9)*2.5,"o:+*"[i%4],ink,2+noise(i,63)*3);
    }
  }

  function layout() {
    // Use the ray's disc as a measuring stick. Projection depends on the
    // distance of each swimmer from the viewer. School dimensions describe
    // the path through the water, not the length of an individual fish.
    const disc=Math.min(cols*(portrait?.737:.512),rows*(portrait?1.17:1.72));
    const span=(metres,depth)=>disc*(metres/3.5)/depth;
    const wTurtle=span(1.12,portrait?.75:.872);
    const wBell=span(.305,portrait?.336:.417);
    const flow=drift*.225;
    const manta=animals[0], moon=animals[1], green=animals[2], shoal=animals[3];
    Object.assign(manta,{
      x:cols*((portrait?.556:.447)+.021*sin(flow)),
      y:Math.max(5,rows*(portrait?.086:.067))+rows*.011*cos(flow*2),
      w:disc, h:Math.min(disc*.405,rows*(portrait?.206:.42))
    });
    Object.assign(moon,{
      x:cols*((portrait?.15:.096)+.012*cos(flow*1.2)),
      y:rows*((portrait?.245:.175)+(portrait?.011:.018)*sin(flow*1.38)),
      w:wBell, h:Math.min(rows*(portrait?.149:.265),wBell*1.08)
    });
    Object.assign(green,{
      x:cols*((portrait?.743:.855)+(portrait?.023:.019)*cos(flow*.82+.5)),
      y:rows*((portrait?.32:.207)+(portrait?.012:.036)*sin(flow*1.3-.54)),
      w:wTurtle, h:Math.min(wTurtle*.45,rows*(portrait?.116:.237))
    });
    Object.assign(shoal,{
      x:cols*((portrait?.40:.499)+(portrait?.015:.021)*cos(flow)),
      y:rows*(portrait?.389:.521),w:cols*(portrait?.4:.337),h:rows*(portrait?.105:.122),
      fish:span(.165,portrait?.49:.655)
    });
  }
  function anchors() {
    for(const [i,a] of reefs.entries()) {
      const label=a.button.firstElementChild;
      const w=Math.min(cols*.92,Math.max(label.offsetWidth/cw+9,cols*(portrait?.54:.25)));
      const x=clamp(cols*(portrait?[.285,.701,.31][i]:[.175,.50,.825][i]),w/2+.5,cols-w/2-.5);
      const y=round(rows*(portrait?[.567,.724,.876][i]:[.722,.815,.746][i]));
      const h=round(Math.min(rows*(portrait?.107:[.2,.133,.183][i]),w*.28));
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
  const radiance=inks.map((c,i)=>[1,3,5].map(start=>parseInt(c.slice(start,start+2),16)*(.017*(i%6)**1.55)));
  function typeset() {
    tileW=Math.ceil(cw*dpr*1.6);
    tileH=Math.ceil(ch*dpr*1.5);
    atlas.width=tileW*96;
    atlas.height=tileH*inks.length;
    const pen=atlas.getContext("2d");
    pen.fillStyle="#000000";
    pen.fillRect(0,0,atlas.width,atlas.height);
    pen.textAlign="center";
    pen.textBaseline="middle";
    inks.forEach((ink,j)=>{
      pen.font=(j%6>=4?"bold ":"")+round(ch*1.13*dpr)+"px 'Courier New',monospace";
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
    garden();
    reefs.forEach(reef);
    foreground();
    additions();
    const energy=emission;
    energy.fill(0);
    const pitch=buffer.width;
    pixels.fill(paper);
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
      // Scattered light comes from the moved letter so the gap stays dark.
      if(ink%6>1 && x>=0 && y>=0 && x<W && y<H) {
        const dest=(floor(y/ch)*cols+floor(x/cw))*4;
        const [r,g,b]=radiance[ink];
        energy[dest]=r;energy[dest+1]=g;energy[dest+2]=b;energy[dest+3]=255;
      }
      const dots=stamps[ink*128+(id&127)];
      const left=round(x*dpr-tileW/2),top=round(y*dpr-tileH/2);
      const base=top*pitch+left;
      if(left>=0 && left+tileW<=pitch) {
        for(let k=0;k<dots.length;k+=2)pixels[base+dots[k]]=dots[k+1];
      } else {
        for(let k=0;k<dots.length;k+=2) {
          const col=left+dots[k]%pitch;
          if(col>=0 && col<pitch)pixels[base+dots[k]]=dots[k+1];
        }
      }
    }
    ctx.putImageData(buffer,0,0);
    illuminate();
  }

  // Diffuse the reflected colour only at type resolution.
  function diffuse(src,dst,step) {
    const n=src.length;
    for(let i=2*step;i<n-2*step;i++) {
      dst[i]=(src[i-2*step]+src[i+2*step]+2*(src[i-step]+src[i+step])+3*src[i])/9;
    }
  }
  function illuminate() {
    diffuse(emission,scratch,4*cols);
    diffuse(scratch,emission,4);
    diffuse(emission,scratch,4);
    diffuse(scratch,emission,4*cols);
    const tint=lightImage.data;
    for(let i=0;i<wash.length;i++)tint[i]=wash[i]+emission[i];
    lamp.putImageData(lightImage,0,0);
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=.87;
    ctx.drawImage(lightMap,0,0,view.width,view.height);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="source-over";
  }
  function resize() {
    if(!ocean())return;
    const {width,height}=view.getBoundingClientRect();
    const ratio=Math.min(2,devicePixelRatio||1);
    if(width<100||height<180||(width===W&&height===H&&ratio===dpr))return;
    W=width; H=height; dpr=ratio;
    view.width=round(W*dpr);view.height=round(H*dpr);
    portrait=W<Math.max(710,H*1.02);
    cols=floor(W/(portrait?4.55:5.3));
    rows=floor(H/(portrait?7.9:8.9));
    cw=W/cols;ch=H/rows;
    wash=new Float32Array(cols*rows*4);
    emission=new Float32Array(wash.length);
    scratch=new Float32Array(wash.length);
    lightMap.width=cols;lightMap.height=rows;
    lightImage=lamp.createImageData(cols,rows);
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
