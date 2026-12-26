// Written into index.html as it stands, so it has to parse on Chrome 38.
;(function () {
  // A press fires at most this long after it was made. Nobody still waits for it after that.
  var LONGEST_MS = 10000
  var kept = localStorage.getItem('moonfin_home_preview')
  if (!kept) return
  var request = window.tizen && tizen.application.getCurrentApplication().getRequestedAppControl()
  if (request && request.appControl.data.some(function (d) { return d.key === 'PAYLOAD' })) return
  var part = kept.split(' ')
  if (part.length < 7) return
  var hours = part[0].split('-')
  var clock = new Date()
  var now = clock.getHours() * 60 + clock.getMinutes()
  var after = now >= hours[0]
  var before = now < hours[1]
  if (+hours[0] < +hours[1] ? !(after && before) : !(after || before)) return

  var row = part[2].split(',').map(Number)
  var first = row[0], step = row[1], top = row[2], width = row[3], height = row[4], all = row[5]
  if (row.length < 6 || row.some(isNaN)) return
  var ids = part[6].split(',')
  var sources = part[5].split(',').map(decodeURIComponent)
  var still = add(document.body, 0, 0, 1920, 1080)
  still.id = 'still'
  still.style.zIndex = 1
  picture(add(still, 0, 0, 1920, 1080), part[1])
  var strip = add(still, 0, top, 1920, height)
  strip.style.visibility = 'hidden'
  picture(strip, part[3])
  var lit = add(strip, 0, 0, width, height)
  picture(lit, part[4])

  function add(to, x, y, w, h) {
    var box = document.createElement('div')
    box.style.cssText = 'position:absolute;overflow:hidden;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px'
    return to.appendChild(box)
  }
  function picture(box, src) {
    var img = new Image()
    img.style.position = 'absolute'
    img.src = src
    box.appendChild(img)
  }

  var pictures = window.createImageBitmap ? sources.map(function (src) {
    return { src: src, bitmap: new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest()
      xhr.open('GET', src)
      xhr.responseType = 'blob'
      xhr.onload = function () { resolve(createImageBitmap(xhr.response, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none', imageOrientation: 'none' })) }
      xhr.onerror = reject
      xhr.send()
    }) }
  }) : []

  var card = 0
  var following = true
  var pressed = false
  var open = false
  var handing = false
  var keys = []
  function follow(code) {
    if (code !== 37 && code !== 39) return (following = false)
    var to = Math.max(0, card + ((code === 39) === step > 0 ? 1 : -1))
    if (to >= ids.length) return (following = to >= all)
    if (to === card) return
    card = to
    strip.style.visibility = 'visible'
    lit.style.left = first + card * step + 'px'
    lit.firstChild.style.left = -card * width + 'px'
    lit.animate([{ transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 100, easing: 'cubic-bezier(.2,0,0,1)' })
  }
  function hear(e) {
    if (handing) return
    if (e.type === 'keydown' && following) follow(e.keyCode)
    if (open) return following || afterDraw(end)
    pressed = true
    if (!following) keys.push(e)
    e.stopImmediatePropagation()
  }
  function afterDraw(then) {
    requestAnimationFrame(function () { setTimeout(then, 0) })
  }
  // The app takes a held arrow's repeat only once the move before it is drawn (utils/keys.js).
  function replay(then) {
    while (keys.length) {
      var e = keys.shift()
      handing = true
      e.target.dispatchEvent(e)
      handing = false
      if (keys.length && keys[0].repeat) return afterDraw(function () { replay(then) })
    }
    open = true
    if (following) then()
    else afterDraw(end)
  }
  function end() {
    keys = []
    window.removeEventListener('keydown', hear, true)
    window.removeEventListener('keyup', hear, true)
    if (still.parentNode) still.parentNode.removeChild(still)
  }
  window.addEventListener('keydown', hear, true)
  window.addEventListener('keyup', hear, true)
  setTimeout(end, LONGEST_MS)

  window.__moonfinStill = {
    pictures: pictures,
    row: part[6],
    // The presses go to the title that was lit, and to none when Home no longer has it.
    hand: function (light, then) {
      if (pressed && !light(ids[card])) keys = []
      replay(then)
    },
    end: end
  }
})()
