// Runs in the page before the app's code: shows the picture of the last Home (ui/horizon/launchStill.js),
// moves its focus along the first row for the arrows, and keeps every key for the app. It is written into
// index.html as it stands, so it has to parse on Chrome 38.
;(function () {
  var kept = localStorage.getItem('moonfin_home_preview')
  if (!kept) return
  var request = window.tizen && tizen.application.getCurrentApplication().getRequestedAppControl()
  if (request && request.appControl.data.some(function (d) { return d.key === 'PAYLOAD' })) return
  var part = kept.split(' ')
  var hours = part[0].split('-')
  var clock = new Date()
  var now = clock.getHours() * 60 + clock.getMinutes()
  var after = now >= hours[0]
  var before = now < hours[1]
  if (+hours[0] < +hours[1] ? !(after && before) : !(after || before)) return

  var row = part[2].split(',').map(Number)
  var first = row[0], step = row[1], top = row[2], width = row[3], height = row[4], seen = row[5], all = row[6]
  var still = add(document.body, 0, 0, 1920, 1080)
  still.id = 'still'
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

  var pictures = window.createImageBitmap ? part[5].split(',').map(function (kept) {
    var straight = /!$/.test(kept)
    var src = decodeURIComponent(kept.replace('!', ''))
    return { src: src, premultiplyAlpha: !straight, bitmap: new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest()
      xhr.open('GET', src)
      xhr.responseType = 'blob'
      xhr.onload = function () { resolve(createImageBitmap(xhr.response, { premultiplyAlpha: straight ? 'none' : 'premultiply', colorSpaceConversion: 'none', imageOrientation: 'none' })) }
      xhr.onerror = reject
      xhr.send()
    }) }
  }) : []

  var card = 0
  var following = true
  var open = false
  var handing = false
  var keys = []
  function follow(code) {
    if (code !== 37 && code !== 39) return (following = false)
    var to = Math.max(0, card + ((code === 39) === step > 0 ? 1 : -1))
    if (to >= seen) return (following = to >= all)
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
    if (!open) {
      keys.push(e)
      e.stopImmediatePropagation()
    } else if (!following) afterDraw(end)
  }
  function afterDraw(then) {
    requestAnimationFrame(function () { setTimeout(then, 0) })
  }
  function end() {
    window.removeEventListener('keydown', hear, true)
    window.removeEventListener('keyup', hear, true)
    if (still.parentNode) still.parentNode.removeChild(still)
  }
  window.addEventListener('keydown', hear, true)
  window.addEventListener('keyup', hear, true)

  window.__moonfinStill = {
    pictures: pictures,
    // The app takes a held arrow's repeat only once the move before it is drawn (utils/keys.js).
    hand: function hand(then) {
      while (keys.length) {
        var e = keys.shift()
        handing = true
        e.target.dispatchEvent(e)
        handing = false
        if (keys.length && keys[0].repeat) return afterDraw(function () { hand(then) })
      }
      open = true
      if (following) then()
      else afterDraw(end)
    },
    end: end
  }
})()
