// Loads the same Google Analytics 4 property and Google Tag Manager container as the live site.
// It only runs on the production domain, so previews (GitHub Pages, Vercel, local files) do not
// pollute the visitor statistics.
(function () {
  var hosts = ['www.duzon119.co.kr', 'duzon119.co.kr'];
  if (hosts.indexOf(location.hostname) === -1) return;
  var GA4 = 'G-SLFWLP9QKE';
  var GTM = 'GTM-WKPK45TW';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA4);
  window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
  var first = document.getElementsByTagName('script')[0];
  [
    'https://www.googletagmanager.com/gtag/js?id=' + GA4,
    'https://www.googletagmanager.com/gtm.js?id=' + GTM
  ].forEach(function (source) {
    var script = document.createElement('script');
    script.async = true;
    script.src = source;
    first.parentNode.insertBefore(script, first);
  });
})();
