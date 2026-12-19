(function (window, document) {
  var propertyId = "6b26a5d0697d0e43b53a4f6d";
  var widgetId = "1ka7ffe8m";
  var scriptUrl = "https://embed.tawk.to/" + propertyId + "/" + widgetId;

  if (window.__liberationWarArchiveTawkLoaded) return;

  if (document.querySelector('script[src="' + scriptUrl + '"]')) {
    window.__liberationWarArchiveTawkLoaded = true;
    return;
  }

  window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = window.Tawk_LoadStart || new Date();

  var script = document.createElement("script");
  script.async = true;
  script.src = scriptUrl;
  script.charset = "UTF-8";
  script.setAttribute("crossorigin", "*");
  script.addEventListener("error", function () {
    window.__liberationWarArchiveTawkLoaded = false;
    console.error("Tawk.to could not be loaded. Check the network connection and Content Security Policy.");
  });

  var firstScript = document.getElementsByTagName("script")[0];
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    (document.head || document.body).appendChild(script);
  }

  window.__liberationWarArchiveTawkLoaded = true;
})(window, document);
