var GOATCOUNTER_CODE = ""; // To switch on visit counts: put the GoatCounter site code between the quotes. Empty means nothing is loaded or sent.

if (GOATCOUNTER_CODE) {
  document.querySelectorAll('a[href^="https://payhip.com/b/"]:not([data-goatcounter-click])').forEach(function (a) { a.setAttribute("data-goatcounter-click", "buy-" + a.href.split("/").pop()); }); // counts clicks on buy buttons
  window.goatcounter = { endpoint: "https://" + GOATCOUNTER_CODE + ".goatcounter.com/count" };
  var counter = document.createElement("script");
  counter.src = "/assets/count.js"; // our own copy of GoatCounter's script (ISC license), so no outside script runs here
  document.head.appendChild(counter);
}
