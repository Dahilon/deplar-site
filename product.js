// Product pages built like the Sentry Tower page, without the 3D model: a framed screen behind the
// story cards that moves side to side and changes picture per chapter, cards that fade in, hero
// buttons that fade on scroll, and the pinned use-case list. No libraries.
;(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches

  // hero buttons fade out over the first part of the scroll
  const heroCta = document.querySelector('.hero-cta')
  function heroCtaFade() {
    if (!heroCta) return
    const t = Math.min(1, Math.max(0, scrollY / (innerHeight * .28)))
    const cta = heroCta.firstElementChild
    cta.style.opacity = String(1 - t)
    cta.style.transform = REDUCE ? '' : `translateY(${t * 16}px)`
    heroCta.classList.toggle('gone', t > .9)
  }
  addEventListener('scroll', heroCtaFade, { passive: true })
  heroCtaFade()

  // the screen behind the story: the chapter nearest the middle of the view decides side and picture
  const backdrop = document.querySelector('.backdrop')
  const shots = backdrop ? [...backdrop.querySelectorAll('img')] : []
  const chapters = [...document.querySelectorAll('[data-pos]')].filter(el => el !== backdrop)
  let cur = null
  function place() {
    if (!backdrop) return
    let best = null, dist = Infinity
    for (const c of chapters) {
      const r = c.getBoundingClientRect()
      const d = Math.abs(r.top + r.height / 2 - innerHeight / 2)
      if (d < dist) { dist = d; best = c }
    }
    if (!best || best === cur) return
    cur = best
    backdrop.dataset.pos = best.dataset.pos
    const shot = best.dataset.shot || 'overview'
    shots.forEach(img => img.classList.toggle('on', img.dataset.shot === shot))
  }
  // the screen leaves with the story, so the use cases sit on plain black
  const story = document.getElementById('story')
  function backdropFade() {
    if (!backdrop || !story) return
    const end = story.getBoundingClientRect().bottom
    backdrop.style.opacity = String(Math.min(1, Math.max(0, (end - innerHeight * .2) / (innerHeight * .6))))
  }

  // the real screen running behind the hero fades out as the story starts
  const heroVideo = document.querySelector('.hero-video')
  function videoFade() {
    if (!heroVideo) return
    const t = Math.min(1, Math.max(0, scrollY / (innerHeight * .9)))
    heroVideo.style.opacity = String(.5 * (1 - t))
    if (t >= 1 && !heroVideo.paused) heroVideo.pause()
    else if (t < 1 && heroVideo.paused && !REDUCE) heroVideo.play().catch(() => {})
  }

  // story cards fade in
  const cards = document.querySelectorAll('.card')
  if (REDUCE || !('IntersectionObserver' in window)) cards.forEach(c => c.classList.add('in'))
  else {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.35, rootMargin: innerWidth > 760 ? '-18% 0px -18% 0px' : '0px' })
    cards.forEach(c => io.observe(c))
  }

  // use cases: the section pins and opens one row per slice of scrolling
  const usesEl = document.querySelector('.uses')
  const useItems = usesEl ? [...usesEl.querySelectorAll('.use')] : []
  const PIN = matchMedia('(min-height: 520px)')
  let useCur = 0
  function openUse(i) {
    useCur = i
    useItems.forEach((li, k) => { li.classList.toggle('open', k === i); li.querySelector('.use-head').setAttribute('aria-expanded', String(k === i)) })
  }
  const usesSpan = () => usesEl.offsetHeight - innerHeight
  function usesScroll() {
    if (!usesEl || !PIN.matches) return
    const p = Math.min(.999, Math.max(0, -usesEl.getBoundingClientRect().top / usesSpan()))
    const i = Math.floor(p * useItems.length)
    if (i !== useCur) openUse(i)
  }
  function usesMode() { if (!usesEl) return; usesEl.classList.toggle('pinned', PIN.matches); usesEl.style.setProperty('--n', useItems.length); usesScroll() }
  useItems.forEach((li, i) => li.querySelector('.use-head').addEventListener('click', () => {
    if (PIN.matches) {
      const top = usesEl.getBoundingClientRect().top + scrollY + (i + .5) / useItems.length * usesSpan()
      scrollTo({ top, behavior: REDUCE ? 'auto' : 'smooth' })
    } else openUse(li.classList.contains('open') ? -1 : i)
  }))
  PIN.addEventListener('change', usesMode)
  usesMode()

  let queued = false
  // How MarbleOS works: one pinned screen; scrolling walks through the five steps and their live scenes
  const how = document.querySelector('.mos-how')
  const howSteps = how ? [...how.querySelectorAll('.how-steps li')] : []
  const scenes = how ? [...how.querySelectorAll('.scene')] : []
  const howBar = how && how.querySelector('.how-bar span')
  const sceneName = how && how.querySelector('.c-scene')
  const clock = how && how.querySelector('.c-clock')
  // where the person (0) and the animal (1) are in the drone clips, every 0.1 s, as fractions of the picture
  const TRACK = [[0.496,0.347,0.133,0.722],[0.496,0.344,0.135,0.72],[0.496,0.343,0.137,0.718],[0.496,0.341,0.14,0.716],[0.496,0.339,0.142,0.715],[0.496,0.336,0.144,0.713],[0.496,0.334,0.146,0.711],[0.496,0.334,0.149,0.709],[0.496,0.334,0.151,0.707],[0.495,0.335,0.153,0.705],[0.495,0.335,0.155,0.703],[0.495,0.335,0.158,0.701],[0.495,0.335,0.16,0.699],[0.495,0.335,0.162,0.697],[0.495,0.335,0.164,0.695],[0.495,0.335,0.167,0.693],[0.495,0.336,0.169,0.691],[0.495,0.337,0.171,0.69],[0.494,0.338,0.173,0.688],[0.494,0.338,0.176,0.686],[0.494,0.339,0.178,0.684],[0.494,0.342,0.18,0.682],[0.494,0.344,0.182,0.68],[0.494,0.347,0.185,0.678],[0.493,0.348,0.187,0.676],[0.493,0.351,0.189,0.674],[0.492,0.353,0.192,0.672],[0.492,0.357,0.194,0.67],[0.491,0.361,0.196,0.668],[0.491,0.363,0.198,0.666],[0.491,0.366,0.201,0.664],[0.491,0.371,0.203,0.662],[0.491,0.373,0.205,0.661],[0.49,0.376,0.207,0.659],[0.49,0.381,0.21,0.657],[0.491,0.384,0.212,0.655],[0.491,0.388,0.214,0.653],[0.494,0.391,0.216,0.651],[0.499,0.394,0.219,0.649],[0.502,0.398,0.221,0.647],[0.505,0.402,0.223,0.645],[0.508,0.405,0.225,0.643],[0.51,0.411,0.228,0.641],[0.511,0.414,0.23,0.639],[0.513,0.418,0.232,0.637],[0.514,0.424,0.234,0.635],[0.514,0.429,0.237,0.634],[0.513,0.433,0.239,0.632],[0.513,0.438,0.241,0.63],[0.512,0.443,0.243,0.628],[0.512,0.449,0.246,0.626],[0.512,0.455,0.248,0.624],[0.512,0.461,0.25,0.622],[0.511,0.467,0.253,0.62],[0.511,0.471,0.255,0.618],[0.511,0.478,0.257,0.616],[0.511,0.484,0.259,0.614],[0.511,0.491,0.262,0.612],[0.511,0.498,0.264,0.611],[0.511,0.504,0.266,0.609],[0.511,0.51,0.268,0.607],[0.511,0.516,0.271,0.605],[0.511,0.523,0.273,0.603],[0.511,0.531,0.275,0.601],[0.511,0.538,0.277,0.599],[0.511,0.545,0.28,0.597],[0.51,0.553,0.282,0.595],[0.51,0.56,0.284,0.593],[0.51,0.568,0.286,0.591],[0.51,0.576,0.289,0.589],[0.51,0.583,0.291,0.587],[0.507,0.59,0.293,0.585],[0.506,0.597,0.295,0.584],[0.506,0.605,0.298,0.582],[0.506,0.614,0.3,0.58],[0.506,0.624,0.302,0.578],[0.506,0.632,0.304,0.576],[0.506,0.64,0.307,0.574],[0.506,0.648,0.309,0.572],[0.505,0.658,0.311,0.57],[0.505,0.667,0.313,0.568],[0.505,0.675,0.316,0.566],[0.504,0.684,0.318,0.564],[0.503,0.693,0.32,0.562],[0.503,0.703,0.323,0.56],[0.503,0.713,0.325,0.558],[0.503,0.723,0.327,0.556]]
  let howOn = -1
  function howScroll() {
    if (!how) return
    const r = how.getBoundingClientRect()
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
    if (howBar) howBar.style.width = (p * 100).toFixed(1) + '%'
    const i = Math.min(scenes.length - 1, Math.floor(p * scenes.length * .999))
    const near = r.top < innerHeight && r.bottom > 0
    scenes.forEach((sc, k) => {
      const v = sc.querySelector('video')
      if (!v) return
      if (k === i && near && !REDUCE) { if (v.paused) v.play().catch(() => {}) } else if (!v.paused) v.pause()
    })
    if (i === howOn) return
    howOn = i
    howSteps.forEach((li, k) => li.classList.toggle('on', k === i))
    scenes.forEach((sc, k) => sc.classList.toggle('on', k === i))
    if (sceneName) sceneName.textContent = scenes[i].dataset.name
  }
  function trackAt(t) {
    const f = t * 10, k = Math.min(TRACK.length - 2, Math.floor(f)), u = f - k, a = TRACK[k], b = TRACK[k + 1]
    return a.map((v, j) => v + (b[j] - v) * u)
  }
  function howTick() {
    if (!how || howOn < 0) return
    const sc = scenes[howOn], v = sc.querySelector('video')
    if (clock) { const d = new Date(Date.UTC(2026, 0, 1, 2, 13, 58) + (performance.now() | 0)); clock.textContent = d.toISOString().slice(11, 19) }
    if (!v || !sc.querySelector('[data-track]')) return
    const t = v.currentTime % 8.7, at = trackAt(t)
    sc.querySelectorAll('[data-track]').forEach(el => {
      const j = +el.dataset.track * 2
      el.style.left = (at[j] * 100).toFixed(2) + '%'
      el.style.top = (at[j + 1] * 100).toFixed(2) + '%'
    })
    const verdict = sc.querySelector('.verdict')
    if (verdict) { const ok = t > 2.2; verdict.textContent = ok ? 'Confirmed' : 'Checking…'; verdict.classList.toggle('ok', ok) }
    const line = sc.querySelector('.trail polyline')
    if (line) {
      const pts = []
      for (let s = 0; s <= t; s += .3) { const q = trackAt(s); pts.push((q[0] * 160).toFixed(1) + ',' + (q[1] * 90).toFixed(1)) }
      line.setAttribute('points', pts.join(' '))
    }
  }
  const tickLoop = () => { howTick(); requestAnimationFrame(tickLoop) }
  if (how) requestAnimationFrame(tickLoop)
  const frame = () => { queued = false; place(); backdropFade(); videoFade(); usesScroll(); howScroll() }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  frame()
})()
