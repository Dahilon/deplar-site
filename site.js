(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const hero = $('#sentry')
  const ridge = $('#ridge')
  const small = matchMedia('(max-width: 760px)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const connection = navigator.connection
  const saveData = () => connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')
  const playable = !!ridge.canPlayType('video/mp4; codecs="avc1.4D401F"')
  const FILMS = ['ridge']
  let film = 0
  let active = false
  let visible = hero.getBoundingClientRect().bottom > 0
  const showPoster = () => ridge.classList.remove('playing')
  ridge.addEventListener('playing', () => { if (!ridge.paused) ridge.classList.add('playing') })
  ridge.addEventListener('error', showPoster)
  // when one film ends, fade to black and start the next
  ridge.addEventListener('ended', () => {
    ridge.parentElement.classList.add('swap')
    showPoster()
    setTimeout(() => { film = (film + 1) % FILMS.length; ridge.removeAttribute('src'); ridge.load(); syncHero() }, 600)
  })
  function syncHero() {
    // Leave src unset until motion is allowed. preload alone can't prevent autoplay downloads.
    if (!active || !visible || document.hidden || !playable) {
      ridge.pause()
      if (!active && ridge.hasAttribute('src')) {
        showPoster()
        ridge.removeAttribute('src')
        ridge.load()
      }
      return
    }
    if (!ridge.hasAttribute('src')) {
      ridge.muted = true
      ridge.loop = FILMS.length < 2
      ridge.src = 'media/ridge-' + (small.matches || saveData() ? 'mobile' : 'wide') + '.mp4'
    }
    if (ridge.paused) ridge.play().catch(error => { if (error.name !== 'AbortError') showPoster() })
  }
  function updateMotion() {
    active = !(reduced.matches || saveData())
    document.documentElement.classList.toggle('moving', active)
    syncHero()
  }
  reduced.addEventListener('change', updateMotion)
  connection?.addEventListener('change', updateMotion)
  document.addEventListener('visibilitychange', updateMotion)
  const bar = $('header')
  addEventListener('scroll', () => bar.classList.toggle('pinned', scrollY > 24), { passive: true })
  updateMotion()
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncHero() }).observe(hero)
  }
})()
