/* Aura OS Portal — the only file you edit. Both values are public (not secrets). */
window.AURA_PORTAL = {
  // Apps Script > Deploy > Manage deployments > Web app URL (ends with /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycbygxkwwy3nih-OsvV3T59MMqlxWS_w4a3yO8r45497Z6pfMokvGoCLzUNAMBuAXtdTB/exec',
  // Google Cloud > Google Auth Platform > Clients > your Web client ID (ends with .apps.googleusercontent.com)
  GOOGLE_CLIENT_ID: '331814811350-sbqekhj44l85bolfie44uo33f426ivk3.apps.googleusercontent.com'
};

/* GitHub now and then fails to send one file, and its pages would then be missing. Load again by itself, three times in two minutes at most. */
window.auraRetry = function () {
  try {
    var now = Date.now(), l = JSON.parse(sessionStorage.getItem('aura_r') || '[]').filter(function (x) { return now - x < 120000; });
    if (l.length >= 3) return; l.push(now); sessionStorage.setItem('aura_r', JSON.stringify(l));
    setTimeout(function () { location.reload(); }, 700 * l.length);
  } catch (e) {}
};
window.addEventListener('error', function (e) {
  var x = e.target, u = x && (x.tagName === 'SCRIPT' ? x.src : x.tagName === 'LINK' && x.rel === 'stylesheet' ? x.href : '');
  if (u && u.indexOf(location.origin + '/') === 0) window.auraRetry();
}, true);
