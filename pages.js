// Scroll effects for the MarbleOS and Company pages: a screen that stands up, words that light up,
// steps that pin and change one by one, and blocks that fade up as they arrive. No libraries.
;(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  // 0 when a tall section's top reaches the top of the screen, 1 when its bottom reaches the bottom
  const progress = el => {
    const r = el.getBoundingClientRect(), span = r.height - innerHeight
    return span > 0 ? clamp(-r.top / span, 0, 1) : (r.top < innerHeight / 2 ? 1 : 0)
  }

  // the MarbleOS screen: lies back under the title, stands up and fills the view
  const stage = document.querySelector('.screen-stage')
  const screen = stage && stage.querySelector('.screen')
  const heroText = document.querySelectorAll('.p-hero .giant, .p-hero .corner, .p-hero .line, .p-hero .scroll')
  function screenFrame() {
    if (!stage) return
    const p = REDUCE ? 1 : progress(stage)
    const t = clamp(p / .8, 0, 1), e = t * t * (3 - 2 * t)
    screen.style.transform = `translateY(${(1 - e) * 58}vh) rotateX(${(1 - e) * 64}deg) scale(${.66 + .34 * e})`
    screen.style.setProperty('--fade', String(1 - e))
    screen.style.setProperty('--tags', String(clamp((p - .7) / .2, 0, 1)))
    heroText.forEach(el => { el.style.opacity = String(clamp(1 - p * 3, 0, 1)) })
  }

  // statements: split into words, light them in order as the section scrolls past
  const statements = [...document.querySelectorAll('.statement-stage')].map(box => {
    const el = box.querySelector('.statement')
    const words = el.textContent.trim().split(/\s+/)
    el.textContent = ''
    const spans = words.map(w => { const s = document.createElement('span'); s.textContent = w + ' '; el.append(s); return s })
    return { box, spans }
  })
  function statementFrame() {
    for (const { box, spans } of statements) {
      const p = REDUCE ? 1 : clamp(progress(box) / .8, 0, 1)
      const lit = Math.round(p * spans.length)
      spans.forEach((s, i) => s.classList.toggle('on', i < lit))
    }
  }

  // steps: each slice of scrolling shows the next one
  const steps = [...document.querySelectorAll('.steps')].map(box => {
    const items = [...box.querySelectorAll('.beat')]
    const pics = [...box.querySelectorAll('.steps-pics img')]
    const ticks = [...box.querySelectorAll('.ticks i')]
    box.style.height = `calc(${items.length} * 75vh + 100vh)`
    return { box, items, pics, ticks, cur: -1 }
  })
  function stepsFrame() {
    for (const s of steps) {
      const i = Math.min(s.items.length - 1, Math.floor(progress(s.box) * s.items.length))
      if (i === s.cur) continue
      s.cur = i
      s.items.forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-hidden', String(k !== i)) })
      s.pics.forEach((x, k) => x.classList.toggle('on', k === i))
      s.ticks.forEach((x, k) => x.classList.toggle('on', k <= i))
    }
  }

  let queued = false
  function frame() { queued = false; screenFrame(); statementFrame(); stepsFrame() }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  frame()

  // fade-up on arrival
  const ups = document.querySelectorAll('.up')
  if (REDUCE || !('IntersectionObserver' in window)) ups.forEach(el => el.classList.add('in'))
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
    ups.forEach(el => io.observe(el))
  }
})()
