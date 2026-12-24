'use strict'

// Five free kicks against a keeper who remembers where you put the last ones.
// The pitch, the keeper, the wall and the ball are pictures of the game itself, all shot by one camera: project() is that camera.
const F = 500 / Math.tan(9.8 * Math.PI / 180)
const TILT = Math.atan2(3.37, 28.6)
const [SIN, COS] = [Math.sin(TILT), Math.cos(TILT)]
const POST = 3.66, BAR = 2.44, SPOT = 20, WALL = 11, RADIUS = .11
const KICKS = 5
const FLIGHT = .92

// metres -> picture pixels (1600 x 1000), and how many pixels a metre is there
function project(x, y, z) {
  const dy = y - 2.35, dz = 28.6 - z
  const ahead = dz * COS - dy * SIN
  return [800 + F * x / ahead, 500 - F * (dy * COS + dz * SIN) / ahead, F / ahead]
}
// picture pixels -> the point on the goal line's plane under them
function unproject(sx, sy) {
  const up = (500 - sy) / F
  const far = 28.6 / (up * SIN + COS)
  return [(sx - 800) / F * far, 2.35 + far * (up * COS - SIN)]
}
const BALL_AT = project(0, RADIUS, SPOT)
const LINE_AT = project(0, 0, 0)[1]

function flight(shot, t) {
  const arc = 4 * t * (1 - t)
  return [shot.x * t + shot.bend * arc, RADIUS + (shot.y - RADIUS) * t + .5 * arc, SPOT * (1 - t)]
}
const sideOf = x => x < -1.1 ? -1 : x > 1.1 ? 1 : 0
const wallHalf = men => (men - 1) * .25 + .28

// Where he expects the next one: the side the wall leaves open, the sides you like, and what you did last time after a kick like this.
function guess(history, wallSide, level, random = Math.random) {
  const likes = { '-1':.45, 0:.2, 1:.45 }
  likes[-wallSide] += .35
  let weight = 1, high = .5, seen = 1
  for (let i = history.length - 1; i >= 0; i--) {
    likes[history[i].side] += weight
    high += history[i].high ? weight : 0
    seen += weight
    if (i < history.length - 1 && history[i].side === history.at(-1).side) likes[history[i + 1].side] += weight * 1.7
    weight *= .62
  }
  const sharp = 1.5 + .4 * level
  const odds = [-1, 0, 1].map(side => Math.exp(sharp * likes[side]))
  let pick = random() * (odds[0] + odds[1] + odds[2])
  const side = pick < odds[0] ? -1 : pick < odds[0] + odds[1] ? 0 : 1
  return { side, high: random() < Math.min(Math.max((high / seen - .5) * 1.5 + .5, .08), .92) }
}

function judge(shot, wall, keeper) {
  const [wx, wy] = flight(shot, 1 - WALL / SPOT)
  if (Math.abs(wx - wall.x) < wallHalf(wall.men) + .06 && wy < 1.9) return 'wall'
  const x = Math.abs(shot.x)
  if (x > POST + .13 || shot.y > BAR + .13) return x > POST + .13 ? 'wide' : 'over'
  if (x > POST - .1 || shot.y > BAR - .1) return 'post'
  const side = sideOf(shot.x)
  if (keeper.side !== side) return keeper.side === 0 && x < 1.6 ? 'saved' : 'goal'
  return side === 0 || keeper.high === shot.y > 1.2 || x < 2.85 ? 'saved' : 'goal'
}

if (typeof module !== 'undefined') module.exports = { project, unproject, flight, guess, judge, sideOf, wallHalf }

const FRAMES = {"idle":[[0,0,60,135,-47,-191],[61,0,61,132,-45,-187],[123,0,60,132,-44,-187]],"hi":[[788,136,81,119,7,-170],[367,136,84,121,32,-174],[0,136,106,125,54,-179],[763,0,130,127,77,-189],[330,0,143,128,100,-204],[474,0,153,128,121,-220],[452,136,162,121,144,-235],[149,377,167,94,158,-229],[816,377,168,81,174,-208],[437,554,162,69,192,-177],[317,696,157,59,211,-135],[716,631,145,61,227,-121],[441,631,132,63,238,-103],[130,758,130,51,247,-68]],"lo":[[317,377,106,93,-28,-130],[574,377,113,88,-9,-126],[688,377,127,84,22,-119],[149,473,146,79,59,-112],[143,554,153,74,93,-107],[798,473,164,76,110,-129],[296,473,168,78,138,-149],[424,377,149,91,183,-159],[0,377,148,95,198,-152],[0,473,148,80,207,-135],[0,554,142,76,218,-114],[297,554,139,70,225,-97],[758,554,132,65,230,-90],[788,696,130,52,238,-67]],"mid":[[244,262,88,113,-37,-160],[0,262,98,114,-27,-163],[333,262,121,113,-12,-163],[99,262,144,114,6,-164],[455,262,155,108,23,-165],[611,262,160,97,38,-165],[465,473,164,78,52,-165],[0,631,166,64,67,-164],[0,696,166,61,83,-159],[475,696,158,59,99,-149],[167,696,149,61,116,-137],[167,631,141,64,128,-124],[309,631,131,64,137,-100],[0,758,129,52,145,-67]],"up":[[870,136,76,117,-42,-167],[705,136,82,120,-51,-171],[615,136,89,121,-53,-174],[259,136,107,124,-55,-178],[894,0,124,127,-60,-192],[628,0,134,128,-66,-214],[184,0,145,129,-75,-230],[107,136,151,125,-70,-239],[772,262,163,97,-63,-229],[630,473,167,78,-50,-201],[600,554,157,66,-34,-167],[634,696,153,56,-17,-135],[574,631,141,62,-3,-127],[891,554,130,65,6,-111]],"man":[[261,758,79,200,-50,-282]],"ball":[[341,758,72,72,0,0],[414,758,72,72,0,0],[487,758,72,72,0,0],[560,758,72,72,0,0],[633,758,72,72,0,0],[706,758,72,72,0,0],[779,758,72,72,0,0],[852,758,72,72,0,0]]}
// how far to his side each dive's gloves are when they meet the ball
const DIVES = { hi:3.68, up:1.26, mid:2.81, lo:3.68 }

function createKick({ canvas, grip, tally, say, asset, still }) {
  const ink = canvas.getContext('2d')
  const history = []  // he keeps this between rounds
  let level = 0, shots, state = 'idle', shot, wall, keeper, began = 0, loose, drag, ring, ready = false, loading = false
  let banner = '', shown = false, onscreen = false, frame = 0, kicked = false, trail = [], keyAim = null, timer = 0
  const pitch = new Image(), sheet = new Image()

  function load() {
    if (loading) return
    if (document.readyState !== 'complete') return addEventListener('load', () => { if (onscreen && shown) load() }, { once:true })  // the first screen first
    loading = true
    pitch.src = asset(innerWidth <= 700 ? 'img/pitch-900.webp' : 'img/pitch.webp')
    sheet.src = asset('img/kick.webp')
    Promise.all([pitch.decode(), sheet.decode()]).then(() => { ready = true; canvas.classList.add('ready'); wake() }, () => { loading = false })
  }
  function newWall() {
    const side = shots.length ? (Math.random() < .7 ? -Math.sign(wall.x) : Math.sign(wall.x)) : Math.random() < .5 ? -1 : 1
    wall = { x:side * 1.35, men:level ? 4 : 3 }
  }
  function start() {
    clearTimeout(timer)
    shots = []
    newWall()
    state = 'aim'
    shot = keeper = loose = ring = keyAim = null
    trail = []
    mark()
    say('ready', { round:level })
    wake()
  }
  function mark() {
    tally.replaceChildren(...Array.from({ length:KICKS }, (_, i) => {
      const dot = document.createElement('i')
      if (shots[i]) dot.className = shots[i].result === 'goal' ? 'in' : 'out'
      else if (i === shots.length && state === 'aim') dot.className = 'now'
      return dot
    }))
  }

  // --- aiming
  function place(event) {
    const box = canvas.getBoundingClientRect()
    const scale = 1000 / box.height
    return [(event.clientX - box.left - box.width / 2) * scale + 800, (event.clientY - box.top) * scale]
  }
  function aimAt(px, py) {
    if (py > LINE_AT - 12) {  // let go early: along the ground, the way the finger was going
      const run = (LINE_AT - BALL_AT[1]) / Math.min(py - BALL_AT[1], -1)
      return { x:unproject(800 + (px - 800) * run, LINE_AT)[0], y:.3 }
    }
    const [x, y] = unproject(px, py)
    return { x, y:Math.max(y, .15) }
  }
  function follow(event) {
    const [px, py] = place(event)
    // A finger hides what is under it, so its ring runs ahead of it.
    const gain = event.pointerType === 'touch' ? 1.5 : 1
    const at = [BALL_AT[0] + (px - drag.from[0]) * gain, BALL_AT[1] + (py - drag.from[1]) * gain]
    drag.path.push(at)
    const [dx, dy] = [at[0] - BALL_AT[0], at[1] - BALL_AT[1]]
    const length = Math.hypot(dx, dy)
    if (length < 90 || dy > -40) return ring = null
    let bow = 0
    for (const [x, y] of drag.path) {
      const off = ((x - BALL_AT[0]) * dy - (y - BALL_AT[1]) * dx) / length
      if (Math.abs(off) > Math.abs(bow)) bow = off
    }
    // up the picture dy < 0, so a drag that bows right has off < 0
    const bend = Math.abs(bow) < length * .035 ? 0 : Math.min(Math.max(-bow / 155 * 2.2, -2.8), 2.8)
    const spot = aimAt(...at)
    ring = { x:Math.min(Math.max(spot.x, -5.4), 5.4), y:Math.min(spot.y, 3.5), bend }
    wake()
  }
  grip.addEventListener('pointerdown', event => {
    if (event.button || !ready) return
    if (state === 'done' || state === 'flight') return
    if (state === 'after') next()
    if (state !== 'aim') return
    keyAim = null
    drag = { id:event.pointerId, from:place(event), path:[] }
    grip.setPointerCapture(event.pointerId)
  })
  grip.addEventListener('pointermove', event => { if (drag?.id === event.pointerId) follow(event) })
  grip.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return
    drag = null
    if (ring) shoot(ring)
  })
  grip.addEventListener('pointercancel', () => { drag = ring = null; wake() })
  grip.addEventListener('keydown', event => {
    const step = { ArrowLeft:['x',-.35], ArrowRight:['x',.35], ArrowUp:['y',.3], ArrowDown:['y',-.3], a:['bend',-.4], d:['bend',.4] }[event.key]
    if (!step && event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (state === 'after') next()
    if (state !== 'aim' || !ready) return
    keyAim ||= { x:0, y:1.2, bend:0 }
    if (step) {
      const limit = { x:[-4,4], y:[.15,2.8], bend:[-2.8,2.8] }[step[0]]
      keyAim[step[0]] = Math.min(Math.max(keyAim[step[0]] + step[1], limit[0]), limit[1])
      ring = keyAim
      wake()
    } else if (ring) shoot(ring)
  })

  // --- a kick
  function shoot(aim) {
    const wobble = () => (Math.random() + Math.random() + Math.random() - 1.5) * .22
    shot = { x:aim.x + wobble(), y:Math.max(aim.y + wobble(), .13), bend:aim.bend }
    keeper = guess(history, Math.sign(wall.x), level)
    shot.result = judge(shot, wall, keeper)
    plan()
    ring = null
    loose = null
    trail = []
    kicked = true
    state = 'flight'
    began = performance.now()
    navigator.vibrate?.(12)
    wake()
  }
  // the dive: to the ball if he gets it, to where he expected it if not
  function plan() {
    const saved = shot.result === 'saved'
    const x = saved ? shot.x : keeper.side * 2.9
    const y = saved ? shot.y : keeper.high ? 1.95 : .35
    keeper.flip = x < 0
    keeper.reach = Math.abs(x)
    keeper.clip = keeper.reach < .75 ? null : y > 1.5 ? (keeper.reach < 2.4 ? 'up' : 'hi') : y < .75 ? 'lo' : 'mid'
    keeper.x = x
  }
  function land() {
    const { result, x, y } = shot
    const [px, py, pz] = flight(shot, result === 'wall' ? 1 - WALL / SPOT : 1)
    const away = Math.sign(x) || 1
    loose = {
      goal:{ v:[x * .3, -.4, -7], stop:-1.7 }, saved:{ v:[away * 2.8, 1.2, 4.5] }, post:{ v:[-away * 1.6, .8, 7] },
      wall:{ v:[away * 1.5, 2.4, 5] }, wide:{ v:[x * .9, .3, -14], stop:-7 }, over:{ v:[x * .5, 3, -14], stop:-7 }
    }[result]
    loose.p = [px, py, pz]
    loose.t = performance.now()
    shot.read = keeper.side === sideOf(x)
    history.push({ side:sideOf(x), high:y > 1.2 })
    if (history.length > 12) history.shift()
    shots.push(shot)
    state = 'after'
    mark()
    if (result !== 'wide' && result !== 'over') navigator.vibrate?.(result === 'goal' ? [18, 50, 30] : 25)
    const past = shots.filter(s => sideOf(s.x) === sideOf(x)).length
    banner = say(result, { keeper:keeper.side, side:sideOf(x), same:past, of:shots.length, read:shot.read })
    timer = setTimeout(next, shots.length === KICKS ? 1700 : 2100)
  }
  function next() {
    if (state !== 'after') return
    clearTimeout(timer)
    shot = keeper = loose = null
    trail = []
    if (shots.length < KICKS) {
      state = 'aim'
      newWall()
    } else {
      state = 'done'
      const goals = shots.filter(s => s.result === 'goal').length
      const wasLevel = level
      if (goals >= 3) level = Math.min(level + 1, 3)
      say('done', { goals, read:shots.filter(s => s.read).length, level:wasLevel })
    }
    mark()
    wake()
  }

  // --- the picture
  function sprite([sx, sy, w, h, ox, oy], x, y, scale, flip) {
    ink.save()
    ink.translate(x, y)
    ink.scale(flip ? -scale : scale, scale)
    ink.drawImage(sheet, sx, sy, w, h, ox, oy, w / .7, h / .7)
    ink.restore()
  }
  function shade(x, z, width, strength) {
    const [sx, sy, m] = project(x, 0, z)
    ink.fillStyle = 'rgb(4 22 20 / ' + strength + ')'
    ink.beginPath()
    ink.ellipse(sx, sy, width * m, width * m * .12, 0, 0, 7)
    ink.fill()
  }
  function drawKeeper(now, since) {
    const [hx, hy] = project(0, 0, .35)
    const into = since - (FLIGHT - .42)  // the frames start this long before the touch
    if (!keeper?.clip || into < 0) {
      const lean = keeper && keeper.reach < .75 ? keeper.x * Math.min(Math.max(into * 3, 0), 1) : 0
      const beat = still() ? 0 : Math.floor(now / 210) % 4
      shade(lean, .3, .55, .45)
      return sprite(FRAMES.idle[beat === 3 ? 1 : beat], hx + lean * 102, hy, 1, false)
    }
    const frames = FRAMES[keeper.clip]
    const k = Math.min(into, .46) / .46
    const shift = (keeper.reach - DIVES[keeper.clip]) * k * k * (3 - 2 * k) * (keeper.flip ? -1 : 1)
    shade(keeper.x * Math.min(k, 1) * .8, .3, .75, .35)
    sprite(frames[Math.min(Math.floor(into * 15), frames.length - 1)], hx + shift * 102, hy, 1, keeper.flip)
  }
  // once the ball is past the wall it goes faint: the save behind it is the part worth seeing
  function drawWall(past) {
    ink.globalAlpha = 1 - .72 * Math.min(Math.max(past, 0), 1)
    for (let i = 0; i < wall.men; i++) {
      const x = wall.x + (i - (wall.men - 1) / 2) * .5
      shade(x - .15, WALL, .42, .35)
    }
    for (let i = 0; i < wall.men; i++) {
      const [sx, sy] = project(wall.x + (i - (wall.men - 1) / 2) * .5, 0, WALL)
      sprite(FRAMES.man[0], sx, sy, 1, wall.x < 0)
    }
    ink.globalAlpha = 1
  }
  function drawBall([x, y, z], spin) {
    const [sx, sy, m] = project(x, y, z)
    shade(x, z, .17, Math.max(.5 - y * .16, .12))
    const size = Math.max(RADIUS * 2.3 * m, 17)
    const [bx, by, w, h] = FRAMES.ball[((Math.floor(spin) % 8) + 8) % 8]
    ink.drawImage(sheet, bx, by, w, h, sx - size / 2, sy - size / 2, size, size)
  }
  function drawTrail() {
    ink.lineCap = 'round'
    for (let i = 1; i < trail.length; i++) {
      const [a, b] = [project(...trail[i - 1]), project(...trail[i])]
      ink.strokeStyle = 'rgb(255 207 69 / ' + (.75 * i / trail.length) + ')'
      ink.lineWidth = Math.max(.12 * b[2], 5)
      ink.beginPath()
      ink.moveTo(a[0], a[1])
      ink.lineTo(b[0], b[1])
      ink.stroke()
    }
  }
  // a goal gets the stand on its feet
  function drawCrowd(now, since) {
    const lift = Math.min(since * 5, 1, Math.max(2.1 - since, 0)) * 11
    const left = 800 - pitch.naturalWidth / 2
    for (let i = 0; i * 52 < pitch.naturalWidth; i++) {
      const up = lift * Math.abs(Math.sin(now / 95 + i * 1.9))
      ink.drawImage(pitch, i * 52, 34, 52, 82, left + i * 52, 34 - up, 52, 82 + up)
    }
  }
  function drawAim(aim, alpha = 1, shownTo = 1) {
    const [wx, wy] = flight(aim, 1 - WALL / SPOT)
    const blocked = Math.abs(wx - wall.x) < wallHalf(wall.men) + .06 && wy < 1.9
    ink.globalAlpha = alpha
    ink.fillStyle = '#ffcf45'
    ink.strokeStyle = '#080f20a0'
    ink.lineWidth = 3
    for (let t = .05; t < Math.min(blocked ? 1 - WALL / SPOT : .97, shownTo); t += .045) {
      const [x, y, m] = project(...flight(aim, t))
      ink.beginPath()
      ink.arc(x, y, Math.max(.045 * m, 4.5), 0, 7)
      ink.stroke()
      ink.fill()
    }
    if (shownTo < 1) return ink.globalAlpha = 1
    const [rx, ry] = project(aim.x, aim.y, 0)
    ink.beginPath()
    ink.arc(rx, ry, 27, 0, 7)
    ink.moveTo(rx + 5, ry)
    ink.arc(rx, ry, 5, 0, 7)
    for (const [width, colour] of [[15, '#080f20b0'], [7, blocked ? '#f7f9ff' : '#ffcf45']]) {
      ink.lineWidth = width
      ink.strokeStyle = colour
      ink.stroke()
    }
    ink.globalAlpha = 1
  }
  function drawMap() {
    ink.fillStyle = '#060d1c8c'
    ink.fillRect(0, 0, 1600, 1000)
    ink.font = 'italic 800 34px Barlow, sans-serif'
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    shots.forEach((s, i) => {
      const [x, y] = project(Math.min(Math.max(s.x, -4), 4), Math.min(s.y, 3), 0)
      const goal = s.result === 'goal'
      ink.beginPath()
      ink.arc(x, y, 29, 0, 7)
      ink.fillStyle = goal ? '#ffcf45' : '#0e192e'
      ink.fill()
      ink.lineWidth = 5
      ink.strokeStyle = goal ? '#ffcf45' : '#f7f9ff'
      ink.stroke()
      ink.fillStyle = goal ? '#080f20' : '#f7f9ff'
      ink.fillText(i + 1, x - 2, y + 2)
    })
  }

  // the call, large on the grass: on a small phone the words under the pitch are off the screen
  function drawBanner(since, bright) {
    const pop = still() ? 1 : 1 + .5 * Math.max(1 - since * 7, 0)
    ink.save()
    ink.globalAlpha = Math.min(since * 9, 1)
    ink.translate(800, 655)
    ink.scale(pop, pop)
    ink.font = 'italic 800 132px Barlow, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.lineJoin = 'round'
    ink.lineWidth = 22
    ink.strokeStyle = '#080f20'
    ink.fillStyle = bright ? '#ffcf45' : '#f7f9ff'
    const text = banner.toUpperCase()
    ink.strokeText(text, 0, 0, 820)
    ink.fillText(text, 0, 0, 820)
    ink.restore()
  }

  function draw(now) {
    const box = canvas.getBoundingClientRect()
    if (!box.width) return false
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const [w, h] = [Math.round(box.width * dpr), Math.round(box.height * dpr)]
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    const scale = h / 1000
    ink.setTransform(scale, 0, 0, scale, w / 2 - 800 * scale, 0)
    ink.imageSmoothingQuality = 'high'
    const wide = pitch.naturalWidth
    ink.drawImage(pitch, 800 - wide / 2, 0)
    if (state === 'done') { drawKeeper(now, 0); drawMap(); return false }

    const since = shot ? (now - began) / 1000 : 0
    let ball = [0, RADIUS, SPOT], spin = 0
    if (state === 'flight') {
      const end = shot.result === 'wall' ? 1 - WALL / SPOT : 1
      const t = Math.min(since / FLIGHT, end)
      ball = flight(shot, t)
      spin = since * 26
      trail.push(ball)
      if (trail.length > 26) trail.shift()
      if (t >= end) land()
    }
    if (state === 'after' && loose) {
      const dt = Math.min((now - loose.t) / 1000, .04)
      loose.t = now
      loose.v[1] -= 9.8 * dt
      loose.p = loose.p.map((p, i) => p + loose.v[i] * dt)
      if (loose.p[1] < RADIUS) { loose.p[1] = RADIUS; loose.v[1] *= -.45; loose.v[0] *= .7; loose.v[2] *= .7 }
      if (loose.stop && loose.p[2] < loose.stop) { loose.p[2] = loose.stop; loose.v[0] = 0; loose.v[2] = 0 }  // the net, or the boards
      ball = loose.p
      spin = since * 14
      if (trail.length) trail.shift()
    }
    if (state === 'after' && shot.result === 'goal') drawCrowd(now, since - FLIGHT)
    const layers = [[.35, () => drawKeeper(now, since)], [WALL, () => drawWall(shot && shot.result !== 'wall' ? (since / FLIGHT - .55) * 5 : 0)], [ball[2] + (state === 'flight' && ball[2] < .5 ? .5 : 0), () => { drawTrail(); drawBall(ball, spin) }]]
    layers.sort((a, b) => a[0] - b[0]).forEach(l => l[1]())
    if (state === 'after') drawBanner(since - FLIGHT * (shot.result === 'wall' ? 1 - WALL / SPOT : 1), shot.result === 'goal')
    if (state === 'aim') {
      if (ring) drawAim(ring)
      else if (!kicked) {  // until the first kick: how it is done
        const t = still() ? .7 : (now / 2600) % 1
        const side = Math.sign(wall.x)
        drawAim({ x:side * 2.75, y:1.75, bend:side * 2 }, Math.min((1 - t) * 5, .9), t / .55)
      }
    }
    return true
  }
  function tick(now) {
    frame = 0
    if (!ready || !shown || !onscreen || document.hidden) return
    if (!draw(now) || (still() && state === 'aim' && !drag)) return
    if (state === 'aim' && !ring) setTimeout(wake, 45)  // only standing there: 20 pictures a second will do
    else wake()
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick) }

  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting
    if (onscreen && shown) { load(); wake() }
  }, { rootMargin:'300px' }).observe(canvas)
  new ResizeObserver(wake).observe(canvas)
  document.addEventListener('visibilitychange', () => {
    if (state === 'after') next()
    wake()
  })

  return {
    show(on) {
      shown = on
      if (on && !shots) start()
      if (on && onscreen) load()
      if (on) wake()
    },
    start,
    get state() { return state },
    get goals() { return shots.filter(s => s.result === 'goal').length }
  }
}
