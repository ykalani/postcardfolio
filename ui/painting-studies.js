import {paintBrushwork} from '../scenes/brush-painting.js'

async function loadImage(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

async function layers(scene, version) {
  const base = 'assets/' + scene + '/'
  const live = base + 'live-v' + version
  const [painting, atlas, metadata] = await Promise.all([
    loadImage(base + 'painting-v' + version + '.webp'),
    loadImage(live + '.webp'),
    fetch(live + '.json').then(response => response.json())
  ])
  return {painting, atlas, state:metadata.state}
}

const studies = {
  async brush(ctx) {
    // Paint offscreen so a new angle never shows a half-finished pass.
    const paper = document.createElement('canvas')
    const width = paper.width = 400, height = paper.height = 180
    const pen = paper.getContext('2d')
    const pixels = pen.createImageData(width, height).data
    for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
      const ridge = 42 + Math.abs(x-125)*.38 + Math.sin(x*.07)*6
      const color = y > 160-x*.17 ? [45,79,76] : y > ridge ? [194,121,75] : [159,193,210]
      pixels.set([...color,255], (y*width+x)*4)
    }
    return async angle => {
      let seed = 4567
      const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296
      const radians = angle*Math.PI/180
      await paintBrushwork({ctx:pen,width,height,pixels,random,angle:()=>radians,background:'#a0bccd'})
      ctx.drawImage(paper,0,0,800,360)
      ctx.save()
      ctx.translate(696,260)
      ctx.rotate(radians)
      ctx.fillStyle='#ffdc87'
      ctx.fillRect(-62,-3,124,6)
      ctx.restore()
      return angle+'°'
    }
  },
  async fall(ctx) {
    return percent => {
      const t=percent/100
      ctx.clearRect(0,0,800,360)
      ctx.font='24px monospace'
      ctx.textAlign='center'
      for (const [x,exponent,color] of [[215,1,'#f4c56e'],[585,1.65,'#86dce6']]) {
        ctx.fillStyle=color
        const distance=t**exponent
        for(let i=0;i<=10;i++) {
          const y=66+250*(i/10)**exponent
          ctx.fillRect(x-32,y,64,1)
        }
        ctx.fillRect(x-2,66,4,250*distance)
        ctx.beginPath()
        ctx.arc(x,66+250*distance,11,0,2*Math.PI)
        ctx.fill()
        ctx.fillText((exponent===1?'t':'t¹·⁶⁵')+'  '+(62*distance).toFixed(1)+' px',x,38)
      }
      return percent+'%'
    }
  },
  async heat(ctx) {
    const {painting,atlas,state}=await layers('hawaii-volcanoes',5)
    return v => {
      ctx.clearRect(0,0,800,500)
      ctx.globalAlpha=1-v/100
      ctx.drawImage(painting,0,0,800,500)
      ctx.globalAlpha=1
      ctx.drawImage(atlas,...state.heat.$sprite,0,0,800,500)
      return v+'%'
    }
  },
  async boats(ctx) {
    const {painting,atlas,state}=await layers('sleeping-bear',12)
    const boats=state.boats.sort((a,b)=>a.depth-b.depth)
    return v => {
      const t=v/10
      ctx.drawImage(painting,0,360,1600,600,0,0,800,300)
      for (const boat of boats) {
        const drift=(Math.sin(t*.6+boat.phase)-Math.sin(boat.phase))*boat.range*6
        ctx.drawImage(atlas,...boat.sprite.$sprite,(boat.x+drift)/2,(boat.y-360)/2,boat.w/2,boat.h/2)
      }
      return t.toFixed(1)+' s'
    }
  }
}

async function mount(figure) {
  const slider=figure.querySelector('input')
  const output=figure.querySelector('output')
  const draw=await studies[figure.dataset.study](figure.querySelector('canvas').getContext('2d'))
  let busy=false
  async function update() {
    if (busy) return
    busy=true
    let value
    do {
      value=slider.valueAsNumber
      output.value=await draw(value)
    } while (slider.valueAsNumber!==value)
    busy=false
  }
  await update()
  slider.oninput=update
  slider.disabled=false
}

const observer=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue
    observer.unobserve(target)
    mount(target).catch(()=>{target.querySelector('label').textContent='Study unavailable. Reload to try again.'})
  }
},{rootMargin:'300px'})
document.querySelectorAll('#branch [data-study]').forEach(figure=>observer.observe(figure))
