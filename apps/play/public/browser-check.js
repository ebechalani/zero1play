// A browser that is too old cannot show the app. It gets a page that says so, instead of a
// ring that moves forever. This file has to run in old browsers, so it uses old JavaScript.
(function () {
  var css = window.CSS && CSS.supports;
  var modern =
    css &&
    CSS.supports('container-type', 'size') &&
    CSS.supports('selector(:has(a))') &&
    CSS.supports('color', 'color-mix(in srgb, red, blue)') &&
    'popover' in HTMLElement.prototype &&
    'toSorted' in Array.prototype;
  if (!modern) location.replace('update-needed.html');
})();
