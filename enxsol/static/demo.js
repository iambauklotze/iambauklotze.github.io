// Demonstração estática: navegar funciona; o que gravaria ou recalcularia no servidor avisa que está desligado.
(function () {
  var toast = document.querySelector('.demo-toast'), timer;
  function warn(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    toast.textContent = toast.dataset.msg;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(function () { toast.hidden = true; }, 2600);
  }
  var KEEP = '#vsm-zoom, [data-regime-toggle], [data-copy]';
  window.addEventListener('click', function (event) {
    var el = event.target.closest && event.target.closest('[data-demo-off], button, input[type=checkbox], input[type=radio], input[type=file]');
    if (el && !el.matches(KEEP) && !el.closest('summary')) warn(event);
  }, true);
  window.addEventListener('submit', warn, true);
  document.querySelectorAll('input, textarea').forEach(function (field) { field.readOnly = true; });
  document.querySelectorAll('select').forEach(function (field) {
    field.addEventListener('mousedown', warn);
    field.addEventListener('keydown', function (event) { if (event.key !== 'Tab') warn(event); });
  });
})();
