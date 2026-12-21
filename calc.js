var FoeCalc = (function () {
  'use strict';

  var SHARES = [[9, 25], [39, 30], [69, 40], [100, 25], [200, 15], [300, 10], [400, 7], [Infinity, 5]];

  function shareFor(stufe) {
    for (var i = 0; i < SHARES.length; i++) {
      if (stufe <= SHARES[i][0]) return SHARES[i][1];
    }
    return 5;
  }

  function placeCount(stufe, maxLevel) {
    return (maxLevel > 200 && stufe - 1 >= 101) ? 7 : 5;
  }

  function rewards(cost, stufe, places) {
    var weights = [], w = 1, sum = 0, out = [];
    for (var n = places; n >= 1; n--) { weights[n - 1] = w; w *= n; }
    for (var i = 0; i < places; i++) sum += weights[i];
    for (var i = 0; i < places; i++) {
      var r = Math.round(cost * shareFor(stufe) / 100 * (weights[i] / sum));
      out.push(r === 1 || r === 3 ? r + 1 : r);
    }
    return out;
  }

  function levelData(lb, stufe) {
    var costs = lb.Cost || [];
    var max = costs.length;
    if (stufe < 1 || stufe > max) return null;
    var cost = costs[stufe - 1];
    var places = placeCount(stufe, max);
    return [cost].concat(rewards(cost, stufe, places));
  }

  function foerder(lb, stufe, factor, arcBonus) {
    var ld = levelData(lb, stufe);
    if (!ld) return null;
    var total = ld[0];
    var rest = total;
    var own = 0;
    var rows = [];
    var places = ld.length - 1;

    for (var p = 1; p <= places; p++) {
      var base = ld[p];
      var cost = Math.round(base * factor);
      var secure = Math.max(0, rest - 2 * cost);
      var reward = Math.round(base * (1 + (arcBonus || 0) / 100));
      var profit = reward - cost;
      own += secure;
      rest -= secure + cost;
      rows.push({ place: p, base: base, cost: cost, secure: secure, reward: reward, profit: profit });
    }
    own += Math.max(0, rest);

    return { total: total, own: own, places: places, rows: rows };
  }

  function snipe(lb, stufe, paid, holders, arcBonus) {
    var ld = levelData(lb, stufe);
    if (!ld) return null;
    var total = ld[0];
    paid = Math.min(total, Math.max(0, paid || 0));
    var rest = total - paid;
    var arc = Math.max(0, arcBonus || 0);
    var rows = [];
    var best = 0, bestProfit = -Infinity;

    for (var p = 1; p < ld.length; p++) {
      var base = ld[p];
      var holder = Math.max(0, (holders && holders[p - 1]) || 0);
      var needed = Math.max(holder + 1, Math.ceil((rest + holder) / 2));
      var possible = needed <= rest;
      var reward = Math.round(base * (1 + arc / 100));
      var profit = reward - needed;
      var status = !possible ? 'unmoeglich' : profit > 0 ? 'gewinn' : 'verlust';

      if (possible && profit > bestProfit) { bestProfit = profit; best = p; }

      rows.push({
        place: p, base: base, holder: holder, needed: needed,
        possible: possible, reward: reward, profit: profit, status: status
      });
    }

    return { total: total, paid: paid, rest: rest, rows: rows, best: best };
  }

  return { levelData: levelData, foerder: foerder, snipe: snipe, placeCount: placeCount };
})();
