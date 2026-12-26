// Written into the Samsung page by vite.config.js, to show the kept picture before the app has loaded.
(function () {
  var kept = localStorage.getItem('moonfin_home_preview')
  if (!kept) return
  var request = window.tizen && window.tizen.application.getCurrentApplication().getRequestedAppControl()
  if (request && request.appControl.data.some(function (d) { return d.key === 'PAYLOAD' })) return
  var hours = kept.slice(0, kept.indexOf(',')).split('-')
  var clock = new Date()
  var now = clock.getHours() * 60 + clock.getMinutes()
  var after = now >= hours[0]
  var before = now < hours[1]
  if (+hours[0] < +hours[1] ? !(after && before) : !(after || before)) return
  var still = new Image()
  still.id = 'still'
  still.style.cssText = 'position:fixed;top:0;left:0;z-index:1'
  still.src = kept.slice(kept.indexOf(',') + 1)
  document.body.appendChild(still)
})()
