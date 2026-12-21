(function () {
  'use strict';

  var lbs = typeof LB_COSTS !== 'undefined' ? LB_COSTS : [];
  var UMLAUTS = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[äöüß]/g, function (c) { return UMLAUTS[c]; }).trim();
  }

  function fmt(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function maxLevel(lb) {
    return (lb && lb.Cost) ? lb.Cost.length : 1;
  }

  // Populate selects
  function fillSelect(sel) {
    sel.replaceChildren();
    for (var i = 1; i < lbs.length; i++) {
      if (!lbs[i].Name) continue;
      var opt = document.createElement('option');
      opt.value = i;
      opt.textContent = lbs[i].Name;
      sel.appendChild(opt);
    }
  }

  var selCalc = document.getElementById('lb-select');
  var selSnipe = document.getElementById('snipe-lb');
  fillSelect(selCalc);
  fillSelect(selSnipe);

  // LB search filter (Rechner tab)
  var searchInput = document.getElementById('lb-search');
  searchInput.addEventListener('input', function () {
    var q = norm(this.value);
    for (var i = 0; i < selCalc.options.length; i++) {
      var o = selCalc.options[i];
      var n = norm(o.textContent);
      o.hidden = q && n.indexOf(q) === -1;
    }
    for (var i = 0; i < selCalc.options.length; i++) {
      if (!selCalc.options[i].hidden) { selCalc.value = selCalc.options[i].value; break; }
    }
    calcFoerder();
  });
  searchInput.addEventListener('blur', function () {
    for (var i = 0; i < selCalc.options.length; i++) selCalc.options[i].hidden = false;
    this.value = '';
  });

  // Tabs
  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
      document.getElementById('panel-' + t.dataset.tab).classList.add('active');
    });
  });

  // Factor chips
  var factor = 1.9;
  var chips = document.querySelectorAll('.chip[data-factor]');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('active'); });
      c.classList.add('active');
      factor = parseFloat(c.dataset.factor);
      calcFoerder();
    });
  });

  // Level stepper
  var levelInput = document.getElementById('lb-level');
  document.getElementById('level-up').addEventListener('click', function () {
    var lb = lbs[selCalc.value];
    var max = maxLevel(lb);
    if (parseInt(levelInput.value) < max) { levelInput.value = parseInt(levelInput.value) + 1; calcFoerder(); }
  });
  document.getElementById('level-down').addEventListener('click', function () {
    if (parseInt(levelInput.value) > 1) { levelInput.value = parseInt(levelInput.value) - 1; calcFoerder(); }
  });

  // Förder-Rechner
  function calcFoerder() {
    var lb = lbs[selCalc.value];
    if (!lb) return;
    var stufe = Math.max(1, Math.min(parseInt(levelInput.value) || 1, maxLevel(lb)));
    levelInput.value = stufe;
    levelInput.max = maxLevel(lb);
    var arc = parseFloat(document.getElementById('arc-bonus').value) || 0;
    var result = FoeCalc.foerder(lb, stufe, factor, arc);
    if (!result) { document.getElementById('result-card').style.display = 'none'; return; }

    document.getElementById('result-card').style.display = '';
    document.getElementById('total-fp').textContent = fmt(result.total);
    document.getElementById('own-fp').textContent = fmt(result.own);

    var tbody = document.getElementById('place-rows');
    tbody.replaceChildren();
    result.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var cls = r.profit > 0 ? 'profit-pos' : r.profit < 0 ? 'profit-neg' : 'profit-zero';
      addCells(tr, [
        ['P' + r.place, 'place-label'],
        [fmt(r.base)],
        [fmt(r.cost)],
        [fmt(r.secure)],
        [(r.profit >= 0 ? '+' : '') + fmt(r.profit), 'col-reward ' + cls]
      ]);
      tr.style.cursor = 'pointer';
      tr.title = 'Klick zum Kopieren';
      tr.addEventListener('click', function () {
        var text = lb.Name + ' ' + stufe + ' P' + r.place + ': ' + r.cost + ' FP (Sichern: ' + r.secure + ')';
        navigator.clipboard.writeText(text).then(function () { showToast(); });
      });
      tbody.appendChild(tr);
    });

    saveState();
  }

  // Snipe-Check
  function calcSnipe() {
    var lb = lbs[selSnipe.value];
    if (!lb) return;
    var stufe = Math.max(1, Math.min(parseInt(document.getElementById('snipe-level').value) || 1, maxLevel(lb)));
    document.getElementById('snipe-level').value = stufe;
    var paid = parseInt(document.getElementById('snipe-paid').value) || 0;
    var arc = parseFloat(document.getElementById('snipe-arc').value) || 0;

    var holderEls = document.querySelectorAll('#holder-inputs input');
    var holders = [];
    holderEls.forEach(function (el) { holders.push(parseInt(el.value) || 0); });

    var result = FoeCalc.snipe(lb, stufe, paid, holders, arc);
    if (!result) { document.getElementById('snipe-result').style.display = 'none'; return; }

    document.getElementById('snipe-result').style.display = '';
    document.getElementById('snipe-total').textContent = fmt(result.total);
    document.getElementById('snipe-rest').textContent = fmt(result.rest);

    var tbody = document.getElementById('snipe-rows');
    tbody.replaceChildren();
    result.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var cls = r.status === 'gewinn' ? 'profit-pos' : r.status === 'verlust' ? 'profit-neg' : 'profit-zero';
      var statusCls = 'status-' + r.status;
      var statusText = r.status === 'gewinn' ? 'Gewinn' : r.status === 'verlust' ? 'Verlust' : 'Nicht möglich';
      addCells(tr, [
        ['P' + r.place, 'place-label'],
        [fmt(r.base)],
        [r.possible ? fmt(r.needed) : '–'],
        [r.possible ? (r.profit >= 0 ? '+' : '') + fmt(r.profit) : '–', 'col-reward ' + cls],
        [statusText, statusCls]
      ]);
      tbody.appendChild(tr);
    });
  }

  // Safe table cells (textContent, no innerHTML)
  function addCells(tr, cells) {
    cells.forEach(function (c) {
      var td = document.createElement('td');
      td.textContent = c[0];
      if (c[1]) td.className = c[1];
      tr.appendChild(td);
    });
  }

  // Toast
  function showToast() {
    var t = document.getElementById('toast');
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 1200);
  }

  // Persistence
  function saveState() {
    try {
      localStorage.setItem('foepro_ext', JSON.stringify({
        lb: selCalc.value, level: levelInput.value, factor: factor,
        arc: document.getElementById('arc-bonus').value
      }));
    } catch (e) {}
  }

  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem('foepro_ext'));
      if (!s) return;
      if (s.lb && lbs[s.lb]) selCalc.value = s.lb;
      if (s.level) levelInput.value = s.level;
      if (s.factor) {
        factor = parseFloat(s.factor);
        chips.forEach(function (c) {
          c.classList.toggle('active', parseFloat(c.dataset.factor) === factor);
        });
      }
      if (s.arc) document.getElementById('arc-bonus').value = s.arc;
    } catch (e) {}
  }

  // Update holder input count when LB changes in snipe
  function updateHolderInputs() {
    var lb = lbs[selSnipe.value];
    if (!lb) return;
    var stufe = parseInt(document.getElementById('snipe-level').value) || 1;
    var places = FoeCalc.placeCount(stufe, lb.Cost.length);
    var wrap = document.getElementById('holder-inputs');
    var current = wrap.querySelectorAll('input').length;
    if (current === places) return;
    wrap.replaceChildren();
    for (var i = 1; i <= places; i++) {
      var inp = document.createElement('input');
      inp.type = 'number'; inp.className = 'input input-sm';
      inp.dataset.place = i; inp.placeholder = 'P' + i; inp.min = '0';
      inp.addEventListener('input', calcSnipe);
      wrap.appendChild(inp);
    }
  }

  // Bind events
  selCalc.addEventListener('change', calcFoerder);
  levelInput.addEventListener('input', calcFoerder);
  document.getElementById('arc-bonus').addEventListener('input', calcFoerder);

  selSnipe.addEventListener('change', function () { updateHolderInputs(); calcSnipe(); });
  document.getElementById('snipe-level').addEventListener('input', function () { updateHolderInputs(); calcSnipe(); });
  document.getElementById('snipe-paid').addEventListener('input', calcSnipe);
  document.getElementById('snipe-arc').addEventListener('input', calcSnipe);
  document.querySelectorAll('#holder-inputs input').forEach(function (el) {
    el.addEventListener('input', calcSnipe);
  });

  // Init
  loadState();
  calcFoerder();
})();
