// Extend the film's edge colors behind the typography without cropping the 16:9 frame.
;(() => {
  const canvas = document.querySelector('#ambient')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx || !window.ResizeObserver) return
  const poster = document.querySelector('.vista img')
  const video = document.querySelector('#ridge')
  const hero = document.querySelector('#sentry')
  const {width, height} = canvas
  let x, y, w, h, frameId
  function paint() {
    const source = video.classList.contains('playing') && video.readyState >= 2 ? video : poster
    const sw = source.videoWidth || source.naturalWidth
    const sh = source.videoHeight || source.naturalHeight
    if (!sw || !sh || !w || !h) return
    // Repeat the outer rows into the space above and below the actual frame.
    ctx.drawImage(source, 0, 0, sw, 2, x, 0, w, y)
    ctx.drawImage(source, 0, sh-2, sw, 2, x, y+h, w, height-y-h)
    ctx.drawImage(source, x, y, w, h)
    if (x > 0) ctx.drawImage(canvas, x, 0, 1, height, 0, 0, x, height)
  }
  const observer = new ResizeObserver(() => {
    const area = hero.getBoundingClientRect()
    const frame = video.getBoundingClientRect()
    x = Math.round((frame.left-area.left)*width/area.width)
    y = Math.round((frame.top-area.top)*height/area.height)
    w = width-x
    h = Math.round(frame.height*height/area.height)
    canvas.style.setProperty('--top', (frame.top-area.top)+'px')
    canvas.style.setProperty('--bottom', (frame.bottom-area.top)+'px')
    paint()
  })
  observer.observe(hero)
  observer.observe(video)
  poster.addEventListener('load', paint)
  for (const event of ['pause','error','emptied']) video.addEventListener(event,paint)
  // Follow cuts without a second decoder. Stop sampling when the movie pauses.
  if (video.requestVideoFrameCallback) {
    const next = () => {
      paint()
      if (!video.paused) frameId=video.requestVideoFrameCallback(next)
    }
    video.addEventListener('playing', () => {
      if (frameId) video.cancelVideoFrameCallback(frameId)
      frameId=video.requestVideoFrameCallback(next)
    })
  } else video.addEventListener('timeupdate',paint)
})()

// An invented landscape for the closing section. No site data or WebGL needed.
;(() => {
  const field = document.querySelector('#horizon')
  if (!field) return
  const ctx = field.getContext('2d')
  if (!ctx || !window.ResizeObserver || navigator.connection?.saveData) return
  // data-live: the field moves and takes the metallic blue (Company page). Without it, a still picture.
  const tint = field.dataset.live !== undefined
  const live = tint && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const hash = (a, b) => { const n = Math.sin(a*127.1 + b*311.7)*43758.5453; return n - Math.floor(n) }
  let back, geo, frame, seen = true, last = 0
  function ridges() {
    const {width:w, height} = field.getBoundingClientRect()
    if (!w || !height) return
    const scale = Math.min(2, devicePixelRatio || 1, Math.sqrt(4500000 / (w*height)))
    field.width = Math.round(w*scale)
    field.height = Math.round(height*scale)
    const h = height/.38
    ctx.setTransform(scale,0,0,scale,0,(height-h)*scale)
    const compact = w <= 760
    let seed = 3319
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const points = Array.from({length:512},rand)
    const noise = x => {
      const i = Math.floor(x), f = x - i, t = f*f*(3-2*f)
      return points[i&511]*(1-t) + points[(i+1)&511]*t
    }
    const base = compact ? .81 : .737
    const amplitude = compact ? .096 : .144
    // Distant, broken ridgelines. The closer field resolves into a matrix of points.
    for(let band=0; band<4; band++){
      const offset = band*52
      const yAt = u => {
        const n = offset+u*5
        const ridge = noise(n)*.68 + noise(n*3)*.26 + noise(n*7)*.14 +
          noise(n*16)*.065 + noise(n*37)*.036 + noise(n*82)*.021
        return h*(base+band*.047-amplitude*ridge-(compact?0:.058)*Math.cos(6*u+band*.9))
      }
      const path = new Path2D()
      path.moveTo(0,h)
      for(let x=0; x<=w+1; x++) path.lineTo(x,yAt(x/w))
      path.lineTo(w,h)
      path.closePath()
      ctx.fillStyle=(tint?['#141d28a6','#0f1721c9','#0b1118','#070a0f']:['#181c22a6','#12171cc9','#0e1115','#090b0e'])[band]
      ctx.fill(path)
      ctx.fillStyle=(tint?['#6489ab','#82afd6','#a3c6e4','#c6dcf0']:['#a2acb8','#b7bcc2','#dadde0','#cfd6df'])[band]
      for(let x=0;x<w;x+=2.6){
        const y = yAt(x/w)
        for(let j=0;j<24;j++){
          const a=rand()
          ctx.globalAlpha = (.06+rand()*.45)*(1-a)*.58
          ctx.fillRect(x+rand()*2,y+Math.pow(a,2)*h*.115,1,1)
        }
      }
    }
    geo = {w, h, height, scale, compact, base}
    if (live) {
      back = back || document.createElement('canvas')
      back.width = field.width; back.height = field.height
      back.getContext('2d').drawImage(field, 0, 0)
    }
    dots(0)
  }
  // The near ground: a matrix of points. With data-live the waves roll, a band of light crosses, and a few lights travel over it.
  function dots(t) {
    const {w, h, compact, base} = geo
    const spacing = Math.max(live ? 5 : 4, w/360)
    const focus = compact ? .53 : .705
    const depth = compact ? .11 : .177
    const sweep = (t*.05) % 1.6 - .3
    const at = (u, v) => {
      const d = Math.min(1,Math.abs(u-focus)*4)
      const crest = Math.sin(8*u+4*v+t*.32)*.22 + Math.cos(16*u-3*v-t*.21)*.14 +
        Math.sin(u*23 + 9*v + t*.45)*.09 + .38
      return h*(base+.062+v*v*.36 - depth*crest*(.12+.88*d)*(1-v))
    }
    ctx.fillStyle = tint ? '#8fbbe6' : '#c9d4db'
    // one path per brightness step: a few fills a frame instead of thousands
    const steps = Array.from({length:10}, () => new Path2D())
    for(let j=0;j<92;j++){
      const v=j/91
      for(let i=-2;i<w/spacing+2;i++){
        const u=i*spacing/w
        const x = i*spacing+(u-focus)*v*22
        const y = at(u, v)
        if (y>h) continue
        const r = hash(i, j), r2 = hash(j+7.3, i+1.9)
        const band = live ? Math.exp(-Math.pow((u-sweep+v*.18)/.09, 2))*.55 : 0
        const light = (.65+.35*Math.sin(19*u+5*v+t*.6))*(1-v*.64) + band
        const s = .68 + v*1.12
        const alpha = Math.min(1, (.22+r*.59)*light*(live ? .86+.14*Math.sin(t*1.4+r2*40) : 1))
        const p = steps[Math.min(9, Math.floor(alpha*10))]
        if (r2>.989) {
          p.rect(x-1.8,y,4.6,.8)
          p.rect(x,y-1.8,.8,4.6)
        } else p.rect(x,y,s,s)
      }
    }
    steps.forEach((p, k) => { ctx.globalAlpha = (k+.5)/10; ctx.fill(p) })
    if (live) {
      ctx.fillStyle = '#eaf3fc'
      for (let k=0;k<6;k++){
        const v = .12 + hash(k, 3)*.7, dir = k%2 ? 1 : -1
        const u0 = ((hash(k, 9) + t*(.012+hash(k, 5)*.02)*dir) % 1.2 + 1.2) % 1.2 - .1
        for (let m=0;m<14;m++){
          const u = u0 - dir*m*.004
          ctx.globalAlpha = (1-m/14)*(m ? .5 : 1)
          const z = m ? 1.2+v : 2.4+v*1.6
          ctx.fillRect(u*w+(u-focus)*v*22-z/2, at(u, v)-z/2, z, z)
        }
      }
    }
    ctx.globalAlpha = 1
  }
  function tick(now) {
    frame = requestAnimationFrame(tick)
    if (!seen || !geo || now - last < 40) return
    last = now
    const {height, h, scale} = geo
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,field.width,field.height)
    ctx.drawImage(back,0,0)
    ctx.setTransform(scale,0,0,scale,0,(height-h)*scale)
    dots(now/1000)
  }
  if (live) {
    if (window.IntersectionObserver) new IntersectionObserver(e => { seen = e[0].isIntersecting }).observe(field)
    document.addEventListener('visibilitychange', () => { seen = !document.hidden })
    frame = requestAnimationFrame(tick)
  }
  new ResizeObserver(ridges).observe(field)
})()
