// Animated ASCII mountains in metallic blue for the MarbleOS page: a moving terrain drawn in characters,
// with a few glowing nodes linked across it (the towers on one network). Canvas 2D, no libraries.
;(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches
  const RAMP = '..,:;-=+*#%@'
  const STEEL = ['#1d3450', '#24426a', '#2e5684', '#3a6a9c', '#4b80b3', '#6497c6', '#82afd6', '#a3c6e4', '#c6dcf0', '#eaf3fc']

  // smooth value noise
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
  const lerp = (a, b, t) => a + (b - a) * t
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
    return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v)
  }
  function fbm(x, y) { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * noise(x * f, y * f); a *= .5; f *= 2.03 } return s }
  // the land: rolling ground with ridges, and a big massif that rises in the distance
  // x across, z along the land (it scrolls), d how far from the viewer: big mountains only far away
  function height(x, z, d) {
    const far = Math.min(1, Math.max(0, (d - 10) / 14))
    const ridge = 1 - Math.abs(fbm(x * .22 + 3, z * .22) * 2 - 1)
    const range = Math.pow(ridge, 2.4) * 5.5 * far
    const peak = Math.exp(-((x - 3) ** 2) / 60 - (((z % 60) + 60) % 60 - 34) ** 2 / 60) * 9 * far
    return fbm(x * .5, z * .5) * .9 + range + peak
  }

  function start(canvas, opts = {}) {
    const ctx = canvas.getContext('2d')
    const cellW = opts.cell || 9, cellH = Math.round((opts.cell || 9) * 1.7)
    let cols = 0, rows = 0, w = 0, h = 0, dpr = 1
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1)
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / cellW); rows = Math.ceil(h / cellH)
      ctx.font = `${Math.round(cellH * .82)}px ui-monospace, "SF Mono", Menlo, monospace`
      ctx.textBaseline = 'top'
    }
    size(); addEventListener('resize', size)

    const NX = opts.nx || 150, NZ = opts.nz || 90
    const horizon = opts.horizon ?? .5, camY = opts.camY ?? 3, speed = opts.speed ?? .55
    const nodes = [[-1.6, 6], [.4, 9], [2.1, 5.5], [-.6, 13], [1.5, 16], [-2.4, 11]]

    function frame(t) {
      const off = t * speed
      const grid = new Float32Array(cols * rows).fill(-1)
      const f = h * .9, zMax = opts.zMax || 46
      // one ray per column of characters, near to far: each farther point that shows above what is
      // already drawn fills the cells between, so near ridges hide the land behind them
      for (let c = 0; c < cols; c++) {
        const dir = ((c + .5) * cellW - w / 2) / f
        let lowest = rows, prevY = null
        for (let z = 1, dz = .05; z < zMax; z += dz, dz *= 1.025) {
          const y = height(dir * z, z + off, z)
          const r = Math.floor((h * horizon - (y - camY) / z * f) / cellH)
          const contour = prevY !== null && Math.floor(y * 4) !== Math.floor(prevY * 4)
          const facing = prevY === null ? 0 : (y - prevY) / dz
          prevY = y
          if (r >= lowest) continue
          const fog = Math.pow(1 - z / zMax, .7)
          const top = Math.max(0, r)
          // contour lines across the slopes are bright, the ground between them a faint dot field
          const line = contour ? Math.min(1, .55 + facing * .25 + y * .05) : .16
          for (let rr = top; rr < lowest; rr++) grid[rr * cols + c] = (rr === top ? line : .1) * fog
          lowest = top
          if (lowest === 0) break
        }
        // the skyline itself: the top edge of the land, always drawn
        if (lowest < rows) grid[lowest * cols + c] = Math.max(grid[lowest * cols + c], .8)
      }
      ctx.clearRect(0, 0, w, h)
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const b = grid[r * cols + c]
        if (b <= 0) continue
        const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length))]
        if (ch === ' ') continue
        ctx.fillStyle = STEEL[Math.min(STEEL.length - 1, Math.floor(b * STEEL.length))]
        ctx.fillText(ch, c * cellW, r * cellH)
      }
      // the network: nodes riding on the land, joined by thin lines, each with a slow pulse
      if (opts.nodes !== false) {
        const pts = []
        for (const [nx, nz0] of nodes) {
          const nz = ((nz0 - off) % 18 + 18) % 18 + 2.2
          const ny = height(nx, nz + off, nz) + .18
          const sx = w / 2 + nx / nz * f, sy = h * horizon - (ny - camY) / nz * f
          if (sy < 0 || sy > h) continue
          pts.push([sx, sy, nz])
        }
        ctx.strokeStyle = 'rgba(190, 214, 236, .28)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5])
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
          if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) > w * .38) continue
          ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke()
        }
        ctx.setLineDash([])
        for (const [sx, sy, nz] of pts) {
          const k = 1 / nz * 6, pulse = (t * .6 + sx * .001) % 1
          ctx.strokeStyle = `rgba(200, 224, 246, ${.5 * (1 - pulse)})`
          ctx.beginPath(); ctx.arc(sx, sy, 3 + pulse * 22 * k, 0, Math.PI * 2); ctx.stroke()
          ctx.fillStyle = '#e8f1fa'; ctx.fillRect(sx - 2, sy - 2, 4, 4)
        }
      }
    }

    let on = true, last = 0, t0 = performance.now()
    function loop(now) {
      if (on && now - last > 1000 / 24) { last = now; frame((now - t0) / 1000) }
      requestAnimationFrame(loop)
    }
    if (REDUCE) { frame(4); return }
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { on = es[0].isIntersecting }).observe(canvas)
    requestAnimationFrame(loop)
  }

  document.querySelectorAll('canvas[data-ascii]').forEach(c => start(c, JSON.parse(c.dataset.ascii || '{}')))
})()
