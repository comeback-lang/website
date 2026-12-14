// The theme of the page. On a first visit it follows the reader's system, light or dark;
// tokens.css does that without this script. A reader who flips the switch in the header
// gets that theme on every later visit, kept in the browser's local storage, with no
// cookie. The script runs in the head, before the page is drawn, so the page never shows
// in the other theme first; it is a file of its own, since the Content Security Policy
// allows no script written into the page.
(function () {
  var key = 'cb-theme';
  var root = document.documentElement;
  var dark = window.matchMedia('(prefers-color-scheme: dark)');

  try {
    var chosen = window.localStorage.getItem(key);
    if (chosen === 'light' || chosen === 'dark') root.setAttribute('data-theme', chosen);
  } catch (e) {
    // Storage is off: the page follows the system.
  }

  function current() {
    return root.getAttribute('data-theme') || (dark.matches ? 'dark' : 'light');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.getElementById('theme-switch');
    if (!button) return;
    function show() {
      var isDark = current() === 'dark';
      button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }
    button.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        window.localStorage.setItem(key, next);
      } catch (e) {
        // Storage is off: the choice lasts as long as the page.
      }
      show();
    });
    dark.addEventListener('change', show);
    show();
    button.hidden = false;
  });
})();
