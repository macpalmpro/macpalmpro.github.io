// Only fixed labels leave the page. No URL, referrer, keystroke or client identifier.
;(() => {
  const studio = 'https://tikistudios.io'
  const main = 'https://macpalmpro.github.io'
  if (![studio, main].includes(location.origin) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return
  const query = new URLSearchParams(location.search)
  const qa = query.get('mp_qa') === '1'
  if (navigator.webdriver && !qa) return
  const lang = document.documentElement.lang
  function channel() {
    const name = (query.get('utm_source') || '').toLowerCase()
    if (['reddit','github','search','macpip','directory','press','social','polar'].includes(name)) return name
    if (!document.referrer) return 'direct'
    const ref = new URL(document.referrer)
    if ([studio,main].includes(ref.origin)) return 'internal'
    const host = ref.hostname
    const is = site => host === site || host.endsWith('.'+site)
    if (is('reddit.com') || is('redd.it')) return 'reddit'
    if (is('github.com')) return 'github'
    if (is('polar.sh')) return 'polar'
    if (is('macpip.com')) return 'macpip'
    if (['alternativeto.net','macupdate.com','uneed.best','macappsdaily.com','indiemacapps.com','favtray.com'].some(is)) return 'directory'
    if (['macsparky.com','macstories.net','9to5mac.com','macrumors.com','appaddict.app'].some(is)) return 'press'
    if (['x.com','t.co','twitter.com','linkedin.com','threads.com','bsky.app'].some(is)) return 'social'
    if (/(^|\.)google\.[a-z.]+$/.test(host) || ['bing.com','duckduckgo.com','brave.com','yandex.com'].some(is)) return 'search'
    return 'other'
  }
  const source = channel()
  const seen = new Set()
  function count(event) {
    if (seen.has(event)) return
    seen.add(event)
    // Never delay navigation or the DMG download, including at checkout.
    fetch(studio+'/macpalmpro/metrics.php', {
      method:'POST', body:JSON.stringify({event,lang,source,qa}), credentials:'omit',
      keepalive:true, referrerPolicy:'no-referrer', redirect:'error'
    }).catch(()=>{})
  }
  const page = {home:'home', guide:'guide_page', calibration:'article', done:'return'}[document.body.className]
  if (!page) return
  function visit() {
    if (document.visibilityState !== 'visible') return
    count(page)
    document.removeEventListener('visibilitychange', visit)
  }
  document.addEventListener('visibilitychange', visit)
  visit()
  window.mpCount = count
  function follow(e) {
    if (!e.isTrusted || e.defaultPrevented || e.button > 1) return
    const a = e.target.closest('a[data-measure]')
    if (a) count(a.dataset.measure)
  }
  document.addEventListener('click', follow)
  document.addEventListener('auxclick', follow)
})()
