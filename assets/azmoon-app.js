/* AzmoonNegar Standalone App Engine v0.1.0 — Works offline (file://) & localhost (PHP/Node) */
(function () {
  var STORAGE_KEY = 'azmoon_local_v010_questions';
  var state = {
    questions: [],
    activeId: '',
    view: 'editor',
    tab: 'body',
    showAnswerKey: false,
    formulaCat: 'chemistry',
    formulaSearch: '',
    formulaPage: 1,
    shapeCat: 'all',
    shapeSearch: '',
    shapePage: 1,
    selectedShapeSrc: '',
    selectedShapeCaption: '',
    drawTool: 'smooth-pen',
    drawColor: '#0F172A',
    drawElements: [],
    drawingActive: null
  };

  var SUBJECTS = { math:'ریاضی', chemistry:'شیمی', physics:'فیزیک', science:'علوم', english:'زبان انگلیسی', literature:'ادبیات فارسی', general:'عمومی' };
  var TYPES = { descriptive:'تشریحی', multiple_choice:'چهارگزینه‌ای', fill_blank:'جای خالی', matching:'وصل‌کردنی', true_false:'صحیح / غلط', practical:'تشریحی / عملی' };

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) {
        state.questions = saved;
      } else {
        state.questions = JSON.parse(JSON.stringify(window.AZMOON_DATA.initialQuestions));
      }
    } catch (e) {
      state.questions = JSON.parse(JSON.stringify(window.AZMOON_DATA.initialQuestions));
    }
    state.activeId = state.questions[0].id;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.questions)); } catch (e) {}
  }

  function activeQ() {
    return state.questions.find(function (q) { return q.id === state.activeId; }) || state.questions[0];
  }

  function renderTex(latex, displayMode) {
    if (!latex) return '';
    if (window.katex) {
      try {
        return window.katex.renderToString(latex, { displayMode: !!displayMode, throwOnError: false, strict: false });
      } catch (e) { return latex; }
    }
    return latex;
  }

  function detectDir(text) {
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ch)) return 'rtl';
      if (/[A-Za-z]/.test(ch)) return 'ltr';
    }
    return null;
  }

  function hydrateForView(html, highlightCorrect) {
    var div = document.createElement('div');
    div.innerHTML = html || '';
    div.querySelectorAll('span[data-math-latex]').forEach(function (el) {
      var tex = el.getAttribute('data-math-latex') || el.textContent;
      var dm = el.getAttribute('data-display-mode') === 'true';
      var sp = document.createElement(dm ? 'div' : 'span');
      sp.className = 'katex-inline';
      if (dm) sp.style.cssText = 'text-align:center;margin:8px 0;display:block;';
      sp.innerHTML = renderTex(tex, dm);
      el.replaceWith(sp);
    });
    div.querySelectorAll('div[data-matching-block]').forEach(function (el) {
      try {
        var pairs = JSON.parse(el.getAttribute('data-pairs') || '[]');
        el.innerHTML = pairs.map(function (p) {
          return '<div style="display:grid;grid-template-columns:1fr auto 60px auto 1fr;align-items:center;gap:8px;padding:3px 0;"><span dir="auto">' + p.rightText + '</span><span>●</span><span></span><span>●</span><span dir="auto">' + p.leftText + '</span></div>';
        }).join('');
      } catch (e) {}
    });
    div.querySelectorAll('div[data-poetry-block]').forEach(function (el) {
      var h1 = el.getAttribute('data-h1') || '';
      var h2 = el.getAttribute('data-h2') || '';
      el.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;text-align:center;margin:8px 0;"><span>' + h1 + '</span><span>' + h2 + '</span></div>';
    });
    div.querySelectorAll('div[data-choices-block]').forEach(function (el) {
      try {
        var opts = JSON.parse(el.getAttribute('data-options') || '[]');
        var num = el.getAttribute('data-numbering') || 'persian-alpha';
        var labels = num === 'alpha' ? ['A)','B)','C)','D)'] : num === 'persian' ? ['۱)','۲)','۳)','۴)'] : ['الف)','ب)','ج)','د)'];
        el.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;margin:8px 0;';
        el.innerHTML = opts.map(function (o, i) {
          var st = highlightCorrect && o.isCorrect ? 'background:#ecfdf5;border:1px solid #10b981;border-radius:6px;padding:3px 7px;color:#065f46;font-weight:700;' : '';
          return '<div style="' + st + '"><strong>' + (labels[i] || (i+1)+')') + '</strong> <span dir="auto">' + o.text + (highlightCorrect && o.isCorrect ? ' ✓' : '') + '</span></div>';
        }).join('');
      } catch (e) {}
    });
    return div.innerHTML;
  }

  function renderSidebar() {
    var list = document.getElementById('q-list');
    var total = state.questions.reduce(function (s, q) { return s + (Number(q.score) || 0); }, 0);
    document.getElementById('total-score').textContent = total + ' نمره';
    list.innerHTML = state.questions.map(function (q, idx) {
      return '<div class="q-item ' + (q.id === state.activeId ? 'active' : '') + '" data-qid="' + q.id + '">' +
        '<div style="min-width:0;flex:1"><div class="q-title">' + (idx + 1) + '. ' + (q.title || 'بدون عنوان') + '</div>' +
        '<div class="q-meta">' + (SUBJECTS[q.subject] || 'عمومی') + ' · ' + q.score + ' نمره</div></div>' +
        (state.questions.length > 1 ? '<button class="btn btn-danger" style="padding:3px 7px" data-del="' + q.id + '">×</button>' : '') +
        '</div>';
    }).join('');
  }

  function loadActiveIntoEditor() {
    var q = activeQ();
    document.getElementById('q-title-input').value = q.title || '';
    document.getElementById('inp-subject').value = q.subject || 'general';
    document.getElementById('inp-type').value = q.type || 'descriptive';
    document.getElementById('inp-score').value = q.score;
    document.getElementById('inp-lines').value = q.answerLines;
    var ed = document.getElementById('editor-area');
    var raw = state.tab === 'body' ? q.bodyHtml : q.answerHtml;
    ed.innerHTML = hydrateForView(raw, true);
    document.getElementById('tab-body').classList.toggle('active', state.tab === 'body');
    document.getElementById('tab-answer').classList.toggle('active', state.tab === 'answer');
  }

  function syncEditorToState() {
    var q = activeQ();
    var html = document.getElementById('editor-area').innerHTML;
    if (state.tab === 'body') q.bodyHtml = html;
    else q.answerHtml = html;
    save();
  }

  function renderPreview() {
    var meta = window.AZMOON_DATA.meta;
    var total = state.questions.reduce(function (s, q) { return s + (Number(q.score) || 0); }, 0);
    var rows = state.questions.map(function (q, idx) {
      var lines = '';
      if (!state.showAnswerKey && q.answerLines > 0) {
        for (var i = 0; i < q.answerLines; i++) lines += '<div class="ans-line"></div>';
      }
      var ans = state.showAnswerKey && q.answerHtml
        ? '<div style="margin-top:10px;padding:8px 10px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;font-size:13px;"><strong>پاسخ: </strong>' + hydrateForView(q.answerHtml, true) + '</div>'
        : '';
      return '<tr><td style="text-align:center;font-weight:700;width:48px;">' + (idx + 1) + '</td><td class="sheet-render">' + hydrateForView(q.bodyHtml, state.showAnswerKey) + lines + ans + '</td><td style="text-align:center;font-weight:700;width:64px;">' + q.score + '</td></tr>';
    }).join('');
    document.getElementById('preview-sheet').innerHTML =
      '<div class="sheet-head"><div class="sheet-title">' + meta.examTitle + '</div><div class="sheet-meta"><div>نام و نام خانوادگی: ......................</div><div>درس: ' + meta.courseName + '</div><div>جمع بارم: ' + total + ' نمره</div></div></div>' +
      '<table class="sheet-table"><thead><tr><th>ردیف</th><th style="text-align:right">شرح سوال</th><th>بارم</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function switchView(v) {
    state.view = v;
    document.getElementById('view-editor').classList.toggle('hidden', v !== 'editor');
    document.getElementById('view-preview').classList.toggle('hidden', v !== 'preview');
    document.querySelectorAll('.nav button').forEach(function (b) { b.classList.toggle('active', b.dataset.view === v); });
    if (v === 'preview') renderPreview();
  }

  /* Formula Modal */
  function renderFormulaModal() {
    var cats = window.AZMOON_DATA.formulas;
    var tabsEl = document.getElementById('formula-tabs');
    tabsEl.innerHTML = cats.map(function (c) {
      return '<button class="btn ' + (state.formulaCat === c.id ? 'btn-primary' : '') + '" data-fcat="' + c.id + '">' + c.title + '</button>';
    }).join('') + '<button class="btn ' + (state.formulaCat === 'convert' ? 'btn-primary' : '') + '" data-fcat="convert">تبدیل از Word / MathType</button>';

    var bankWrap = document.getElementById('formula-bank-wrap');
    var convWrap = document.getElementById('formula-conv-wrap');
    if (state.formulaCat === 'convert') {
      bankWrap.classList.add('hidden');
      convWrap.classList.remove('hidden');
      return;
    }
    bankWrap.classList.remove('hidden');
    convWrap.classList.add('hidden');

    var q = state.formulaSearch.trim().toLowerCase();
    var all = cats.reduce(function (acc, c) { return acc.concat(c.items); }, []);
    var src = q ? all : (cats.find(function (c) { return c.id === state.formulaCat; }) || cats[0]).items;
    var filtered = q ? src.filter(function (it) { return (it.label + ' ' + it.tags + ' ' + it.latex).toLowerCase().indexOf(q) >= 0; }) : src;
    var perPage = 9;
    var totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (state.formulaPage > totalPages) state.formulaPage = totalPages;
    var pageItems = filtered.slice((state.formulaPage - 1) * perPage, state.formulaPage * perPage);

    document.getElementById('formula-grid').innerHTML = pageItems.map(function (it) {
      return '<button type="button" class="card-pick" data-latex="' + it.latex.replace(/"/g, '&quot;') + '">' +
        '<span class="katex-inline">' + renderTex(it.latex, false) + '</span>' +
        '<span style="font-size:11px;color:#64748b">' + it.label + '</span></button>';
    }).join('');
    document.getElementById('formula-pager').innerHTML =
      '<span>' + filtered.length + ' فرمول · صفحه ' + state.formulaPage + ' از ' + totalPages + '</span>' +
      '<div style="display:flex;gap:6px;"><button class="btn" id="f-prev" ' + (state.formulaPage <= 1 ? 'disabled' : '') + '>قبلی</button><button class="btn" id="f-next" ' + (state.formulaPage >= totalPages ? 'disabled' : '') + '>بعدی</button></div>';
  }

  /* Shapes Modal */
  function renderShapesModal() {
    var cats = window.AZMOON_DATA.shapeCategories;
    document.getElementById('shape-tabs').innerHTML = Object.keys(cats).map(function (k) {
      return '<button class="btn ' + (state.shapeCat === k ? 'btn-primary' : '') + '" data-scat="' + k + '">' + cats[k] + '</button>';
    }).join('');

    var q = state.shapeSearch.trim().toLowerCase();
    var filtered = window.AZMOON_DATA.shapes.filter(function (s) {
      if (state.shapeCat !== 'all' && s.category !== state.shapeCat) return false;
      if (!q) return true;
      return (s.name + ' ' + s.tags).toLowerCase().indexOf(q) >= 0;
    });
    var perPage = 9;
    var totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (state.shapePage > totalPages) state.shapePage = totalPages;
    var pageItems = filtered.slice((state.shapePage - 1) * perPage, state.shapePage * perPage);

    document.getElementById('shapes-grid').innerHTML = pageItems.map(function (s) {
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.svg);
      return '<button type="button" class="card-pick ' + (state.selectedShapeSrc === url ? 'selected' : '') + '" data-ssrc="' + url + '" data-sname="' + s.name.replace(/"/g, '&quot;') + '">' +
        '<img src="' + url + '" style="height:76px;max-width:100%;object-fit:contain;" />' +
        '<span style="font-size:11px;font-weight:600">' + s.name + '</span></button>';
    }).join('');
    document.getElementById('shapes-pager').innerHTML =
      '<span>' + filtered.length + ' شکل · صفحه ' + state.shapePage + ' از ' + totalPages + '</span>' +
      '<div style="display:flex;gap:6px;"><button class="btn" id="s-prev" ' + (state.shapePage <= 1 ? 'disabled' : '') + '>قبلی</button><button class="btn" id="s-next" ' + (state.shapePage >= totalPages ? 'disabled' : '') + '>بعدی</button></div>';
  }

  /* Smooth Drawing Modal */
  function smoothPath(pts) {
    if (pts.length < 2) return '';
    var d = 'M' + pts[0].x + ',' + pts[0].y;
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i+1].x)/2, my = (pts[i].y + pts[i+1].y)/2;
      d += ' Q' + pts[i].x + ',' + pts[i].y + ' ' + mx.toFixed(1) + ',' + my.toFixed(1);
    }
    var l = pts[pts.length-1];
    return d + ' L' + l.x + ',' + l.y;
  }

  function renderDrawEl(el) {
    if (el.tool === 'smooth-pen') return '<path d="' + smoothPath(el.pts || []) + '" fill="none" stroke="' + el.color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    var x1 = el.x1, y1 = el.y1, x2 = el.x2, y2 = el.y2;
    var minX = Math.min(x1,x2), maxX = Math.max(x1,x2), minY = Math.min(y1,y2), maxY = Math.max(y1,y2);
    var w = maxX - minX, h = maxY - minY;
    if (el.tool === 'line') return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+el.color+'" stroke-width="2.2"/>';
    if (el.tool === 'square') { var s = Math.max(w,h); return '<rect x="'+minX+'" y="'+minY+'" width="'+s+'" height="'+s+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>'; }
    if (el.tool === 'rect') return '<rect x="'+minX+'" y="'+minY+'" width="'+w+'" height="'+h+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>';
    if (el.tool === 'circle') { var r = Math.hypot(x2-x1, y2-y1); return '<circle cx="'+x1+'" cy="'+y1+'" r="'+r.toFixed(1)+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>'; }
    if (el.tool === 'tri-right') return '<polygon points="'+minX+','+minY+' '+minX+','+maxY+' '+maxX+','+maxY+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>';
    if (el.tool === 'tri-iso') return '<polygon points="'+((minX+maxX)/2)+','+minY+' '+minX+','+maxY+' '+maxX+','+maxY+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>';
    if (el.tool === 'rhombus') return '<polygon points="'+((minX+maxX)/2)+','+minY+' '+maxX+','+((minY+maxY)/2)+' '+((minX+maxX)/2)+','+maxY+' '+minX+','+((minY+maxY)/2)+'" fill="none" stroke="'+el.color+'" stroke-width="2.2"/>';
    return '';
  }

  function redrawCanvas() {
    var list = state.drawingActive ? state.drawElements.concat([state.drawingActive]) : state.drawElements;
    document.getElementById('draw-layer').innerHTML = list.map(renderDrawEl).join('');
  }

  function insertHtmlAtEditor(html) {
    var ed = document.getElementById('editor-area');
    ed.focus();
    document.execCommand('insertHTML', false, html);
    syncEditorToState();
  }

  function initEvents() {
    document.querySelectorAll('.nav button').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.view); });
    });

    document.getElementById('btn-new-q').addEventListener('click', function () {
      var q = {
        id: 'q-' + Date.now(),
        title: 'سوال ' + (state.questions.length + 1),
        subject: 'general', type: 'descriptive', score: 2, answerLines: 3,
        bodyHtml: '<p dir="rtl"></p>', answerHtml: '<p dir="rtl"></p>'
      };
      state.questions.push(q);
      state.activeId = q.id;
      state.tab = 'body';
      save(); renderSidebar(); loadActiveIntoEditor(); switchView('editor');
    });

    document.getElementById('q-list').addEventListener('click', function (e) {
      var delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        e.stopPropagation();
        var id = delBtn.dataset.del;
        state.questions = state.questions.filter(function (q) { return q.id !== id; });
        if (state.activeId === id) state.activeId = state.questions[0].id;
        save(); renderSidebar(); loadActiveIntoEditor();
        return;
      }
      var item = e.target.closest('[data-qid]');
      if (item) {
        state.activeId = item.dataset.qid;
        state.tab = 'body';
        renderSidebar(); loadActiveIntoEditor();
      }
    });

    document.getElementById('tab-body').addEventListener('click', function () { state.tab = 'body'; loadActiveIntoEditor(); });
    document.getElementById('tab-answer').addEventListener('click', function () { state.tab = 'answer'; loadActiveIntoEditor(); });

    document.getElementById('q-title-input').addEventListener('input', function (e) { activeQ().title = e.target.value; save(); renderSidebar(); });
    document.getElementById('inp-subject').addEventListener('change', function (e) { activeQ().subject = e.target.value; save(); renderSidebar(); });
    document.getElementById('inp-type').addEventListener('change', function (e) { activeQ().type = e.target.value; save(); });
    document.getElementById('inp-score').addEventListener('input', function (e) { activeQ().score = Number(e.target.value) || 0; save(); renderSidebar(); });
    document.getElementById('inp-lines').addEventListener('input', function (e) { activeQ().answerLines = Number(e.target.value) || 0; save(); });

    var ed = document.getElementById('editor-area');
    ed.addEventListener('input', function () {
      ed.querySelectorAll('p, div, li').forEach(function (el) {
        if (el.contentEditable === 'false' || el.dataset.manualDir === 'true') return;
        var d = detectDir(el.textContent || '');
        if (d) { el.setAttribute('dir', d); el.style.textAlign = d === 'ltr' ? 'left' : 'right'; }
      });
      syncEditorToState();
    });

    document.getElementById('toolbar').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var cmd = btn.dataset.cmd;
      var act = btn.dataset.act;
      if (cmd) { ed.focus(); document.execCommand(cmd, false, null); syncEditorToState(); }
      if (act === 'rtl' || act === 'ltr') {
        var sel = window.getSelection();
        if (sel && sel.anchorNode) {
          var el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
          while (el && el !== ed && !['P','DIV','LI','H1','H2','H3'].includes(el.tagName)) el = el.parentElement;
          if (el && el !== ed) { el.setAttribute('dir', act); el.dataset.manualDir = 'true'; el.style.textAlign = act === 'ltr' ? 'left' : 'right'; }
        }
        syncEditorToState();
      }
      if (act === 'formula') { document.getElementById('modal-formula').classList.add('open'); renderFormulaModal(); }
      if (act === 'shapes') { document.getElementById('modal-shapes').classList.add('open'); renderShapesModal(); }
      if (act === 'draw') { state.drawElements = []; redrawCanvas(); document.getElementById('modal-draw').classList.add('open'); }
      if (act === 'chart') { document.getElementById('modal-chart').classList.add('open'); updateChartPreview(); }
      if (act === 'blank') insertHtmlAtEditor('<span class="blank-span" contenteditable="false">&nbsp;</span>&nbsp;');
      if (act === 'table') {
        insertHtmlAtEditor('<table style="border-collapse:collapse;width:100%;border:1.5px solid #334155;"><tbody><tr><th style="border:1px solid #334155;padding:7px;">ستون ۱</th><th style="border:1px solid #334155;padding:7px;">ستون ۲</th><th style="border:1px solid #334155;padding:7px;">ستون ۳</th></tr><tr><td style="border:1px solid #334155;padding:7px;">&nbsp;</td><td style="border:1px solid #334155;padding:7px;">&nbsp;</td><td style="border:1px solid #334155;padding:7px;">&nbsp;</td></tr></tbody></table><p dir="rtl"></p>');
      }
      if (act === 'choices') {
        var gid = 'ch' + Date.now();
        insertHtmlAtEditor('<div class="block-box" contenteditable="false"><div class="block-head"><span>گزینه‌های تستی (الف تا د — برای انتخاب کلید روی دایره کلیک کنید)</span></div><div class="choice-grid">' +
          ['الف)','ب)','ج)','د)'].map(function (l, i) {
            return '<div class="choice-item"><input type="radio" name="'+gid+'"/><strong style="font-size:12px">'+l+'</strong><input type="text" dir="auto" placeholder="متن گزینه '+(i+1)+'"/></div>';
          }).join('') + '</div></div><p dir="rtl"></p>');
      }
      if (act === 'matching') {
        insertHtmlAtEditor('<div class="block-box" contenteditable="false"><div class="block-head"><span>سوال وصل‌کردنی (دو ستون)</span></div>' +
          [1,2,3].map(function (i) {
            return '<div class="match-row"><input dir="auto" placeholder="ستون الف - '+i+'"/><span style="font-size:11px">● ── ●</span><input dir="auto" placeholder="ستون ب - '+i+'"/><span></span></div>';
          }).join('') + '</div><p dir="rtl"></p>');
      }
      if (act === 'poetry') {
        insertHtmlAtEditor('<div class="block-box" contenteditable="false"><div class="block-head"><span>بیت شعر</span></div><div class="poetry-grid"><input dir="rtl" placeholder="مصراع اول..."/><input dir="rtl" placeholder="مصراع دوم..."/></div></div><p dir="rtl"></p>');
      }
    });

    // Formula modal interactions
    document.getElementById('formula-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fcat]');
      if (b) { state.formulaCat = b.dataset.fcat; state.formulaPage = 1; renderFormulaModal(); }
    });
    document.getElementById('formula-search').addEventListener('input', function (e) {
      state.formulaSearch = e.target.value; state.formulaPage = 1; renderFormulaModal();
    });
    document.getElementById('formula-grid').addEventListener('click', function (e) {
      var c = e.target.closest('[data-latex]');
      if (c) {
        var inp = document.getElementById('formula-input');
        inp.value = c.dataset.latex;
        document.getElementById('formula-preview').innerHTML = renderTex(inp.value, false);
      }
    });
    document.getElementById('formula-pager').addEventListener('click', function (e) {
      if (e.target.id === 'f-prev') { state.formulaPage--; renderFormulaModal(); }
      if (e.target.id === 'f-next') { state.formulaPage++; renderFormulaModal(); }
    });
    document.getElementById('formula-input').addEventListener('input', function (e) {
      document.getElementById('formula-preview').innerHTML = renderTex(e.target.value, false);
    });
    document.getElementById('formula-convert-in').addEventListener('input', function (e) {
      var res = window.AzmoonTools.convertFormula(e.target.value, document.getElementById('formula-force-chem').checked);
      document.getElementById('formula-input').value = res;
      document.getElementById('formula-preview').innerHTML = renderTex(res, false);
    });
    document.getElementById('btn-insert-formula').addEventListener('click', function () {
      var tex = document.getElementById('formula-input').value.trim();
      if (!tex) return;
      insertHtmlAtEditor('<span class="katex-inline" contenteditable="false" data-math-latex="' + tex.replace(/"/g, '&quot;') + '">' + renderTex(tex, false) + '</span>&nbsp;');
      document.getElementById('modal-formula').classList.remove('open');
    });

    // Shapes modal interactions
    document.getElementById('shape-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-scat]');
      if (b) { state.shapeCat = b.dataset.scat; state.shapePage = 1; renderShapesModal(); }
    });
    document.getElementById('shape-search').addEventListener('input', function (e) {
      state.shapeSearch = e.target.value; state.shapePage = 1; renderShapesModal();
    });
    document.getElementById('shapes-grid').addEventListener('click', function (e) {
      var c = e.target.closest('[data-ssrc]');
      if (c) { state.selectedShapeSrc = c.dataset.ssrc; state.selectedShapeCaption = c.dataset.sname; renderShapesModal(); }
    });
    document.getElementById('shapes-pager').addEventListener('click', function (e) {
      if (e.target.id === 's-prev') { state.shapePage--; renderShapesModal(); }
      if (e.target.id === 's-next') { state.shapePage++; renderShapesModal(); }
    });
    document.getElementById('shape-file').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { state.selectedShapeSrc = rd.result; state.selectedShapeCaption = ''; };
      rd.readAsDataURL(f);
    });
    document.getElementById('btn-insert-shape').addEventListener('click', function () {
      if (!state.selectedShapeSrc) return;
      insertHtmlAtEditor('<figure style="width:55%;max-width:100%;margin:12px auto;text-align:center;" contenteditable="false"><img src="' + state.selectedShapeSrc + '" style="max-width:100%;border-radius:6px;"/><figcaption style="font-size:12px;color:#475569;margin-top:4px;">' + state.selectedShapeCaption + '</figcaption></figure><p dir="rtl"></p>');
      document.getElementById('modal-shapes').classList.remove('open');
    });

    // Drawing modal interactions
    var svg = document.getElementById('draw-svg');
    function pt(e) {
      var r = svg.getBoundingClientRect();
      return { x: Math.round(((e.clientX - r.left)/r.width)*560), y: Math.round(((e.clientY - r.top)/r.height)*320) };
    }
    svg.addEventListener('pointerdown', function (e) {
      var p = pt(e); svg.setPointerCapture(e.pointerId);
      state.drawingActive = state.drawTool === 'smooth-pen'
        ? { tool: 'smooth-pen', color: state.drawColor, pts: [p] }
        : { tool: state.drawTool, color: state.drawColor, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
      redrawCanvas();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!state.drawingActive) return;
      var p = pt(e);
      if (state.drawingActive.tool === 'smooth-pen') state.drawingActive.pts.push(p);
      else { state.drawingActive.x2 = p.x; state.drawingActive.y2 = p.y; }
      redrawCanvas();
    });
    svg.addEventListener('pointerup', function () {
      if (!state.drawingActive) return;
      state.drawElements.push(state.drawingActive);
      state.drawingActive = null; redrawCanvas();
    });
    document.getElementById('draw-tools').addEventListener('click', function (e) {
      var b = e.target.closest('[data-dtool]');
      if (b) {
        state.drawTool = b.dataset.dtool;
        document.querySelectorAll('#draw-tools button').forEach(function (x) { x.classList.toggle('btn-primary', x.dataset.dtool === state.drawTool); });
      }
    });
    document.getElementById('btn-draw-undo').addEventListener('click', function () { state.drawElements.pop(); redrawCanvas(); });
    document.getElementById('btn-draw-clear').addEventListener('click', function () { state.drawElements = []; redrawCanvas(); });
    document.getElementById('btn-insert-draw').addEventListener('click', function () {
      var svgStr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 320" width="560" height="320" style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;">' + document.getElementById('draw-layer').innerHTML + '</svg>';
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
      insertHtmlAtEditor('<figure style="width:65%;max-width:100%;margin:12px auto;text-align:center;" contenteditable="false"><img src="' + url + '" style="max-width:100%;"/></figure><p dir="rtl"></p>');
      document.getElementById('modal-draw').classList.remove('open');
    });

    // Chart modal
    function updateChartPreview() {
      var svgStr = window.AzmoonTools.buildChartSvg({
        kind: document.getElementById('chart-kind').value,
        title: document.getElementById('chart-title').value,
        expression: document.getElementById('chart-expr').value,
        xMin: -5, xMax: 5, yMin: -5, yMax: 8, color: '#2563EB'
      });
      document.getElementById('chart-preview').innerHTML = svgStr;
      return svgStr;
    }
    ['chart-kind','chart-title','chart-expr'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', updateChartPreview);
    });
    document.getElementById('btn-insert-chart').addEventListener('click', function () {
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(updateChartPreview());
      insertHtmlAtEditor('<figure style="width:65%;max-width:100%;margin:12px auto;text-align:center;" contenteditable="false"><img src="' + url + '" style="max-width:100%;"/></figure><p dir="rtl"></p>');
      document.getElementById('modal-chart').classList.remove('open');
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { b.closest('.modal-backdrop').classList.remove('open'); });
    });

    document.getElementById('btn-toggle-key').addEventListener('click', function (e) {
      state.showAnswerKey = !state.showAnswerKey;
      e.target.textContent = state.showAnswerKey ? 'نمایش پاسخ‌نامه: روشن' : 'نمایش پاسخ‌نامه: خاموش';
      renderPreview();
    });
  }

  window.addEventListener('DOMContentLoaded', function () {
    load();
    renderSidebar();
    loadActiveIntoEditor();
    initEvents();
  });
})();
