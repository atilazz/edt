/* AzmoonNegar Word/OMML/MathType Converter + SVG Chart Engine v0.1.0 */
(function (global) {
  var SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-','⁼':'=','⁽':'(','⁾':')','ⁿ':'n'};
  var SUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','₊':'+','₋':'-'};
  var UNI = [
    [/±/g,'\\pm '],[/×/g,'\\times '],[/÷/g,'\\div '],[/≠/g,'\\neq '],
    [/≤/g,'\\le '],[/≥/g,'\\ge '],[/≈/g,'\\approx '],[/∞/g,'\\infty '],
    [/∑/g,'\\sum '],[/∫/g,'\\int '],[/°/g,'^\\circ '],[/∠/g,'\\angle '],
    [/△/g,'\\triangle '],[/⊥/g,'\\perp '],[/∥/g,'\\parallel '],[/→/g,'\\to '],
    [/⇌/g,'\\rightleftharpoons '],[/α/g,'\\alpha '],[/β/g,'\\beta '],[/γ/g,'\\gamma '],
    [/θ/g,'\\theta '],[/λ/g,'\\lambda '],[/π/g,'\\pi '],[/ρ/g,'\\rho '],
    [/ω/g,'\\omega '],[/Δ/g,'\\Delta '],[/Ω/g,'\\Omega '],[/−/g,'-']
  ];

  function parseOmml(xml) {
    try {
      var doc = new DOMParser().parseFromString(xml, 'text/xml');
      if (doc.querySelector('parsererror')) return xml;
      function walk(n) {
        if (n.nodeType === 3) return n.textContent || '';
        if (n.nodeType !== 1) return '';
        var tag = n.localName;
        var find = function (nm) {
          for (var i = 0; i < n.children.length; i++) if (n.children[i].localName === nm) return n.children[i];
          return null;
        };
        if (tag === 'f') return '\\frac{' + (find('num') ? walk(find('num')) : '') + '}{' + (find('den') ? walk(find('den')) : '') + '}';
        if (tag === 'rad') {
          var deg = find('deg') ? walk(find('deg')).trim() : '';
          var e = find('e') ? walk(find('e')) : '';
          return deg ? '\\sqrt[' + deg + ']{' + e + '}' : '\\sqrt{' + e + '}';
        }
        if (tag === 'sSup') return '{' + (find('e') ? walk(find('e')) : '') + '}^{' + (find('sup') ? walk(find('sup')) : '') + '}';
        if (tag === 'sSub') return '{' + (find('e') ? walk(find('e')) : '') + '}_{' + (find('sub') ? walk(find('sub')) : '') + '}';
        if (/Pr$/.test(tag)) return '';
        var out = '';
        for (var j = 0; j < n.childNodes.length; j++) out += walk(n.childNodes[j]);
        return out;
      }
      return walk(doc.documentElement).trim() || xml;
    } catch (e) { return xml; }
  }

  function convertFormula(raw, forceChem) {
    var s = (raw || '').trim();
    if (!s) return '';
    if (s.indexOf('<m:oMath') >= 0 || s.indexOf('<m:f>') >= 0) s = parseOmml(s);
    s = s.replace(/^%.*$/gm, '').replace(/^\s*(\$\$|\$|\\\[|\\\()\s*|\s*(\$\$|\$|\\\]|\\\))\s*$/g, '').trim();
    s = s.replace(/[▒⁡]/g, ' ').replace(/〖/g, '{').replace(/〗/g, '}');

    var isChem = forceChem || (s.indexOf('\\ce{') < 0 && s.indexOf('\\frac') < 0 && (
      /\b(H2O|CO2|H2SO4|NaCl|NaOH|HCl|NH3|CH4|Fe2O3|O2|N2|CaCO3)\b/.test(s) ||
      (/[₀-₉]/.test(s) && /(→|⇌|->|<=>|\+)/.test(s))
    ));
    if (isChem) {
      var c = s
        .replace(/[₀-₉₊₋]+/g, function (m) { return m.split('').map(function (ch) { return SUB[ch] || ch; }).join(''); })
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ]+/g, function (m) { return '^{' + m.split('').map(function (ch) { return SUP[ch] || ch; }).join('') + '}'; })
        .replace(/⇌/g, '<=>').replace(/→/g, '->').replace(/Δ/g, '\\Delta');
      return c.indexOf('\\ce{') === 0 ? c : '\\ce{' + c + '}';
    }
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ]+/g, function (m) { return '^{' + m.split('').map(function (ch) { return SUP[ch] || ch; }).join('') + '}'; });
    s = s.replace(/[₀-₉₊₋]+/g, function (m) { return '_{' + m.split('').map(function (ch) { return SUB[ch] || ch; }).join('') + '}'; });
    s = s.replace(/√\(([^)]+)\)/g, '\\sqrt{$1}').replace(/√([a-zA-Z0-9]+)/g, '\\sqrt{$1}');
    s = s.replace(/\bsqrt\(([^)]+)\)/gi, '\\sqrt{$1}');
    s = s.replace(/<=>/g, '\\rightleftharpoons ').replace(/->/g, '\\to ').replace(/<=/g, '\\le ').replace(/>=/g, '\\ge ').replace(/!=/g, '\\neq ').replace(/\+-/g, '\\pm ');
    UNI.forEach(function (pair) { s = s.replace(pair[0], pair[1]); });
    if (s.indexOf('\\frac') < 0) {
      s = s.replace(/\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g, '\\frac{$1}{$2}');
      s = s.replace(/\(([^()]+)\)\s*\/\s*([a-zA-Z0-9]+)/g, '\\frac{$1}{$2}');
    }
    return s.trim();
  }

  function evalExpr(expr, xVal) {
    try {
      var safe = expr.replace(/\s+/g, '').replace(/−/g, '-').toLowerCase()
        .replace(/(\d)(x|\(|sin|cos|tan|sqrt|abs|log|ln)/g, '$1*$2')
        .replace(/\^/g, '**')
        .replace(/\bsin\b/g, 'Math.sin').replace(/\bcos\b/g, 'Math.cos')
        .replace(/\btan\b/g, 'Math.tan').replace(/\bsqrt\b/g, 'Math.sqrt')
        .replace(/\babs\b/g, 'Math.abs').replace(/\bpi\b/g, 'Math.PI');
      if (/[^0-9x+\-*/().,MathsincoqrtabPI ]/.test(safe.replace(/Math\.[a-zA-Z]+/g, ''))) return NaN;
      var fn = new Function('x', 'return ' + safe + ';');
      var y = fn(xVal);
      return Number.isFinite(y) ? y : NaN;
    } catch (e) { return NaN; }
  }

  function buildChartSvg(cfg) {
    var w = 520, h = 290, pt = 38, pr = 24, pb = 42, pl = 48;
    var pw = w - pl - pr, ph = h - pt - pb;
    var esc = function (t) { return String(t || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
    var title = cfg.title ? '<text x="' + (w/2) + '" y="22" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-size="13" font-weight="700" fill="#0F172A">' + esc(cfg.title) + '</text>' : '';

    if (cfg.kind === 'function') {
      var xMin = Number(cfg.xMin) || -5, xMax = Number(cfg.xMax) || 5;
      var yMin = Number(cfg.yMin) || -5, yMax = Number(cfg.yMax) || 8;
      var sx = function (x) { return pl + ((x - xMin) / (xMax - xMin)) * pw; };
      var sy = function (y) { return pt + ((yMax - y) / (yMax - yMin)) * ph; };
      var grid = '';
      for (var gx = Math.ceil(xMin); gx <= xMax; gx++) {
        grid += '<line x1="' + sx(gx).toFixed(1) + '" y1="' + pt + '" x2="' + sx(gx).toFixed(1) + '" y2="' + (pt+ph) + '" stroke="#E2E8F0"/>';
      }
      for (var gy = Math.ceil(yMin); gy <= yMax; gy++) {
        grid += '<line x1="' + pl + '" y1="' + sy(gy).toFixed(1) + '" x2="' + (pl+pw) + '" y2="' + sy(gy).toFixed(1) + '" stroke="#E2E8F0"/>';
      }
      var zx = xMin <= 0 && xMax >= 0 ? sx(0) : pl;
      var zy = yMin <= 0 && yMax >= 0 ? sy(0) : pt + ph;
      var d = '', down = false;
      for (var i = 0; i <= 220; i++) {
        var x = xMin + (i / 220) * (xMax - xMin);
        var y = evalExpr(cfg.expression, x);
        if (!Number.isFinite(y) || y < yMin - 4 || y > yMax + 4) { down = false; continue; }
        d += (down ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(y).toFixed(1) + ' ';
        down = true;
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-width:520px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;display:block;margin:0 auto;">' +
        '<defs><clipPath id="cl"><rect x="' + pl + '" y="' + pt + '" width="' + pw + '" height="' + ph + '"/></clipPath></defs>' +
        title + '<rect x="' + pl + '" y="' + pt + '" width="' + pw + '" height="' + ph + '" fill="#F8FAFC" stroke="#CBD5E1"/>' + grid +
        '<line x1="' + pl + '" y1="' + zy.toFixed(1) + '" x2="' + (pl+pw) + '" y2="' + zy.toFixed(1) + '" stroke="#334155" stroke-width="1.5"/>' +
        '<line x1="' + zx.toFixed(1) + '" y1="' + pt + '" x2="' + zx.toFixed(1) + '" y2="' + (pt+ph) + '" stroke="#334155" stroke-width="1.5"/>' +
        '<path d="' + d + '" fill="none" stroke="' + (cfg.color || '#2563EB') + '" stroke-width="2.4" clip-path="url(#cl)"/>' +
        '<text x="' + (pl+8) + '" y="' + (h-10) + '" font-family="monospace" font-size="11" fill="' + (cfg.color || '#2563EB') + '">f(x) = ' + esc(cfg.expression) + '</text></svg>';
    }

    var data = cfg.data || [{label:'الف',value:20},{label:'ب',value:35},{label:'ج',value:28}];
    var maxV = Math.max.apply(null, data.map(function (it) { return it.value; }).concat([1])) * 1.15;
    var step = pw / data.length;
    var bars = '';
    data.forEach(function (it, idx) {
      var cx = pl + step * idx + step / 2;
      var bh = (Math.max(0, it.value) / maxV) * ph;
      var by = pt + ph - bh;
      bars += '<rect x="' + (cx - Math.min(40, step*0.5)/2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + Math.min(40, step*0.5).toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="4" fill="' + (cfg.color || '#2563EB') + '"/>';
      bars += '<text x="' + cx.toFixed(1) + '" y="' + (by - 5).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#0F172A">' + it.value + '</text>';
      bars += '<text x="' + cx.toFixed(1) + '" y="' + (pt + ph + 18) + '" text-anchor="middle" font-family="Vazirmatn,sans-serif" font-size="11" fill="#334155">' + esc(it.label) + '</text>';
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="max-width:520px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;display:block;margin:0 auto;">' +
      title + '<line x1="' + pl + '" y1="' + (pt+ph) + '" x2="' + (pl+pw) + '" y2="' + (pt+ph) + '" stroke="#334155" stroke-width="1.5"/>' +
      '<line x1="' + pl + '" y1="' + pt + '" x2="' + pl + '" y2="' + (pt+ph) + '" stroke="#334155" stroke-width="1.5"/>' + bars + '</svg>';
  }

  global.AzmoonTools = { convertFormula: convertFormula, buildChartSvg: buildChartSvg };
})(window);
