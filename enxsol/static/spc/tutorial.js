document.addEventListener('click', function (event) {
  var button = event.target.closest('[data-copy]');
  if (!button) return;
  var source = document.getElementById(button.dataset.copy);
  var label = button.textContent;
  var done = function () {
    button.textContent = button.dataset.done;
    setTimeout(function () { button.textContent = label; }, 2000);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(source.value).then(done);
    return;
  }
  var details = source.closest('details');
  if (details) details.open = true;
  source.focus();
  source.select();
  if (document.execCommand('copy')) done();
});
