document.addEventListener('change', function (event) {
  var box = event.target;
  if (!box.matches || !box.matches('.kaizen-box') || !box.checked) return;
  document.querySelectorAll('.kaizen-box').forEach(function (other) {
    if (other !== box) other.checked = false;
  });
});

document.addEventListener('click', function (event) {
  var button = event.target.closest && event.target.closest('[data-regime-toggle]');
  if (!button) return;
  var panel = button.closest('.regime');
  var folded = panel.classList.toggle('folded');
  panel.querySelector(folded ? '.regime-brief [data-regime-toggle]' : '.regime-body [data-regime-toggle]').focus({ preventScroll: true });
});

var VSM_MIN_FIT_SCALE = 0.6;

function setVsmFit(wrap, fit) {
  var button = document.getElementById('vsm-zoom');
  wrap.classList.toggle('vsm-fit', fit);
  if (button) button.textContent = fit ? button.dataset.real : button.dataset.fit;
}

document.addEventListener('DOMContentLoaded', function () {
  var wrap = document.getElementById('vsm-wrap');
  var svg = wrap && wrap.querySelector('svg');
  if (!svg) return;
  var natural = parseFloat(svg.getAttribute('width'));
  setVsmFit(wrap, wrap.clientWidth / natural >= VSM_MIN_FIT_SCALE);
});

document.addEventListener('click', function (event) {
  var wrap = document.getElementById('vsm-wrap');
  if (!wrap || !event.target.closest || !event.target.closest('#vsm-zoom')) return;
  setVsmFit(wrap, !wrap.classList.contains('vsm-fit'));
});

(function () {
  function wrap() { return document.getElementById('vsm-wrap'); }
  function token() { var input = document.querySelector('#vsm-tools input[name=csrfmiddlewaretoken]'); return input ? input.value : ''; }
  function pair(text) { var v = (text || '0,0').split(','); return [parseFloat(v[0]) || 0, parseFloat(v[1]) || 0]; }
  function post(data) {
    var w = wrap(), body = new URLSearchParams(data);
    body.append('csrfmiddlewaretoken', token());
    return fetch(w.dataset.layoutUrl, { method: 'POST', body: body, credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.text(); })
      .then(function (svg) { w.innerHTML = svg; });
  }
  function point(svg, e) {
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  function place(el, x, y) {
    if (x || y) { el.setAttribute('transform', 'translate(' + x + ',' + y + ')'); } else { el.removeAttribute('transform'); }
  }

  document.addEventListener('click', function (e) {
    var edit = e.target.closest && e.target.closest('#vsm-edit');
    if (edit) {
      var on = wrap().classList.toggle('vsm-editing');
      edit.textContent = on ? edit.dataset.on : edit.dataset.off;
      edit.setAttribute('aria-pressed', on ? 'true' : 'false');
      document.getElementById('vsm-edit-hint').hidden = !on;
      return;
    }
    var reset = e.target.closest && e.target.closest('#vsm-reset');
    if (reset && window.confirm(reset.dataset.confirm)) { post({ action: 'reset' }); }
  });

  var drag = null;
  document.addEventListener('pointerdown', function (e) {
    var w = wrap();
    if (!w || !w.classList.contains('vsm-editing')) return;
    var el = e.target.closest && e.target.closest('[data-vsm-el]');
    if (!el || !w.contains(el)) return;
    e.preventDefault();
    drag = { el: el, svg: el.ownerSVGElement, start: point(el.ownerSVGElement, e), off: pair(el.dataset.off),
             t: pair(el.dataset.t), dx: 0, dy: 0, moved: false };
    el.classList.add('vsm-dragging');
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* nem todo elemento SVG aceita: tudo bem */ }
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return;
    e.preventDefault();
    var p = point(drag.svg, e);
    drag.dx = p.x - drag.start.x; drag.dy = p.y - drag.start.y;
    drag.moved = drag.moved || Math.abs(drag.dx) + Math.abs(drag.dy) > 2;
    place(drag.el, drag.t[0] + drag.dx, drag.t[1] + drag.dy);
  });
  function finish() {
    if (!drag) return;
    var d = drag; drag = null;
    d.el.classList.remove('vsm-dragging');
    if (!d.moved) { place(d.el, d.t[0], d.t[1]); return; }
    post({ action: 'move', element: d.el.dataset.vsmEl,
           dx: (d.off[0] + d.dx).toFixed(1), dy: (d.off[1] + d.dy).toFixed(1) })
      .catch(function () { place(d.el, d.t[0], d.t[1]); });
  }
  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
})();

(function () {
  var box = null, timer = null, current = null;

  function show(el) {
    if (!box) {
      box = document.createElement('div');
      box.className = 'calc-tip';
      box.setAttribute('role', 'tooltip');
      document.body.appendChild(box);
    }
    var lines = el.dataset.tip.split('\n'), formula = document.createElement('strong');
    formula.textContent = lines[0];
    box.replaceChildren(formula, document.createTextNode(lines.slice(1).join('\n')));
    box.classList.add('on');
    var r = (el.closest('.metric, .resultitem') || el).getBoundingClientRect(), b = box.getBoundingClientRect(), gap = 8;
    var left = Math.min(Math.max(gap, r.left + r.width / 2 - b.width / 2), window.innerWidth - b.width - gap);
    var top = r.bottom + gap;
    if (top + b.height > window.innerHeight - gap) top = Math.max(gap, r.top - b.height - gap);
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    current = el;
  }

  function hide() {
    clearTimeout(timer);
    if (box) box.classList.remove('on');
    current = null;
  }

  function tipOf(target) { return target && target.closest ? target.closest('[data-tip]') : null; }

  document.addEventListener('mouseover', function (event) {
    var el = tipOf(event.target);
    if (el === current) return;
    hide();
    if (el) timer = setTimeout(function () { show(el); }, 450);
  });
  document.addEventListener('focusin', function (event) {
    var el = tipOf(event.target);
    if (el && el === event.target) { hide(); show(el); }
  });
  document.addEventListener('focusout', function (event) { if (tipOf(event.target) === current) hide(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, true);
})();
