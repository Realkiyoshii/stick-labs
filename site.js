// Stick Labs website: point every Download button at the newest installer, and animate the LED stick gate.
;(function () {
  'use strict'

  // ---- Download link --------------------------------------------------------------------------
  // Installer names carry the version (Stick-Labs-setup-3.9.0.exe), so a fixed /latest/download/ URL can't
  // name the file. The buttons start on the Releases page (always works) and switch to the newest setup .exe
  // once GitHub's API answers. If the API is down or rate-limited, the Releases page link stays.
  var REPO = 'Realkiyoshii/stick-labs'
  var meta = document.getElementById('dl-meta')
  fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status) })
    .then(function (rel) {
      var setup = (rel.assets || []).filter(function (a) { return /^Stick-Labs-setup-.*\.exe$/i.test(a.name) })[0]
      if (!setup) return
      document.querySelectorAll('[data-download]').forEach(function (a) { a.href = setup.browser_download_url })
      if (meta) {
        var mb = Math.round(setup.size / 1048576)
        var ver = String(rel.tag_name || '').replace(/^v/, '')
        meta.textContent = 'Version ' + ver + ' · ' + mb + ' MB · Windows 10 and 11'
      }
    })
    .catch(function () { /* keep the Releases page link */ })

  // ---- LED stick gate ---------------------------------------------------------------------------
  var gate = document.getElementById('gate')
  var readout = document.getElementById('ro-value')
  if (!gate) return
  var N = 16
  var dots = []
  for (var i = 0; i < N; i++) {
    var a = (i / N) * Math.PI * 2 - Math.PI / 2
    var d = document.createElement('span')
    d.className = 'd'
    d.style.left = 50 + Math.cos(a) * 50 + '%'
    d.style.top = 50 + Math.sin(a) * 50 + '%'
    gate.appendChild(d)
    dots.push(d)
  }
  var center = document.createElement('span')
  center.className = 'center'
  gate.appendChild(center)
  var TRAIL = 6
  var trail = []
  for (var t = 0; t < TRAIL; t++) {
    var s = document.createElement('span')
    s.className = 'trail'
    s.style.opacity = String(0.35 * (1 - t / TRAIL))
    gate.appendChild(s)
    trail.push(s)
  }
  var stick = document.createElement('span')
  stick.className = 'stick'
  gate.appendChild(stick)

  // Resting pose: pushed up-right, like the Stick Labs "Gate" mark.
  var x = 0.5, y = -0.5
  var history = []
  function place(px, py) {
    var mag = Math.min(1, Math.hypot(px, py))
    stick.style.left = 50 + px * 50 + '%'
    stick.style.top = 50 + py * 50 + '%'
    history.unshift([px, py])
    history.length = Math.min(history.length, TRAIL * 3)
    for (var k = 0; k < TRAIL; k++) {
      var h = history[(k + 1) * 3] || history[history.length - 1]
      trail[k].style.left = 50 + h[0] * 50 + '%'
      trail[k].style.top = 50 + h[1] * 50 + '%'
    }
    var ang = Math.atan2(py, px) + Math.PI / 2
    var idx = Math.round(((ang / (Math.PI * 2)) * N + N) % N) % N
    for (var j = 0; j < N; j++) {
      var dist = Math.min(Math.abs(j - idx), N - Math.abs(j - idx))
      dots[j].classList.toggle('on', mag > 0.15 && dist <= (mag > 0.8 ? 1 : 0))
    }
    if (readout) readout.textContent = mag.toFixed(2)
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { place(x, y); return }

  // Smooth wandering: ease toward a target, pick a new target now and then.
  var tx = x, ty = y, next = 0
  function frame(now) {
    if (now > next) {
      var r = 0.35 + Math.random() * 0.65
      var th = Math.random() * Math.PI * 2
      tx = Math.cos(th) * r
      ty = Math.sin(th) * r
      next = now + 900 + Math.random() * 1400
    }
    x += (tx - x) * 0.06
    y += (ty - y) * 0.06
    place(x, y)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
})()
