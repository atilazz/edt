/*!
 * AzmoonNegar Exam Editor Widget v0.2.3
 * Drop-in Rich Exam Editor for PHP & Node.js Local Projects
 * Usage:
 *   <div id="question-editor"></div>
 *   <textarea name="body_html" id="body_html" hidden></textarea>
 *   <script src="azmoon-editor-v0.2.3.js"></script>
 *   <script>
 *     AzmoonEditor.mount('#question-editor', {
 *       syncTextarea: '#body_html',
 *       initialHtml: '<p dir="rtl">سوال خود را بنویسید...</p>',
 *       onChange: (html) => console.log(html)
 *     });
 *   </script>
 */
(function (global) {
  function detectDir(text) {
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (/[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ch)) return 'rtl';
      if (/[A-Za-z]/.test(ch)) return 'ltr';
    }
    return null;
  }

  function mount(selector, options) {
    options = options || {};
    var root = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!root) throw new Error('AzmoonEditor: target container not found: ' + selector);

    root.innerHTML =
      '<div style="border:1px solid #cbd5e1;border-radius:10px;background:#fff;overflow:hidden;font-family:Vazirmatn,Tahoma,sans-serif;" dir="rtl">' +
      '  <div class="az-tb" style="display:flex;flex-wrap:wrap;gap:5px;padding:8px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">' +
      '    <button type="button" data-cmd="bold">بولد</button>' +
      '    <button type="button" data-cmd="underline">زیرخط</button>' +
      '    <button type="button" data-cmd="subscript">X₂</button>' +
      '    <button type="button" data-cmd="superscript">X²</button>' +
      '    <button type="button" data-cmd="justifyRight">راست</button>' +
      '    <button type="button" data-cmd="justifyCenter">وسط</button>' +
      '    <button type="button" data-cmd="justifyLeft">چپ</button>' +
      '    <button type="button" data-cmd="insertOrderedList">شمارشی</button>' +
      '    <button type="button" data-action="blank">جای خالی</button>' +
      '    <button type="button" data-action="table">جدول</button>' +
      '    <button type="button" data-action="choices">تستی (الف-د)</button>' +
      '  </div>' +
      '  <div class="az-area" contenteditable="true" style="min-height:220px;padding:16px;outline:none;line-height:1.95;"></div>' +
      '</div>';

    var area = root.querySelector('.az-area');
    var tb = root.querySelector('.az-tb');
    area.innerHTML = options.initialHtml || '<p dir="rtl"></p>';

    tb.querySelectorAll('button').forEach(function (b) {
      b.style.cssText = 'border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;font-family:inherit;';
    });

    function emit() {
      var html = area.innerHTML;
      if (options.syncTextarea) {
        var ta = document.querySelector(options.syncTextarea);
        if (ta) ta.value = html;
      }
      if (typeof options.onChange === 'function') options.onChange(html);
    }

    area.addEventListener('input', function () {
      area.querySelectorAll('p, div, li').forEach(function (el) {
        if (el.contentEditable === 'false') return;
        var d = detectDir(el.textContent || '');
        if (d) {
          el.setAttribute('dir', d);
          el.style.textAlign = d === 'ltr' ? 'left' : 'right';
        }
      });
      emit();
    });

    tb.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      area.focus();
      var cmd = btn.getAttribute('data-cmd');
      var act = btn.getAttribute('data-action');
      if (cmd) document.execCommand(cmd, false, null);
      if (act === 'blank') {
        document.execCommand('insertHTML', false, '<span style="display:inline-block;width:100px;border-bottom:2px dotted #334155;margin:0 5px;">&nbsp;</span>');
      }
      if (act === 'table') {
        document.execCommand('insertHTML', false, '<table style="border-collapse:collapse;width:100%;border:1.5px solid #334155;margin:8px 0;"><tr><th style="border:1px solid #334155;padding:6px;">ستون ۱</th><th style="border:1px solid #334155;padding:6px;">ستون ۲</th></tr><tr><td style="border:1px solid #334155;padding:6px;">&nbsp;</td><td style="border:1px solid #334155;padding:6px;">&nbsp;</td></tr></table><p></p>');
      }
      if (act === 'choices') {
        document.execCommand('insertHTML', false, '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0;"><div><strong>الف)</strong> گزینه ۱</div><div><strong>ب)</strong> گزینه ۲</div><div><strong>ج)</strong> گزینه ۳</div><div><strong>د)</strong> گزینه ۴</div></div><p></p>');
      }
      emit();
    });

    return {
      version: '0.2.3',
      getHTML: function () { return area.innerHTML; },
      setHTML: function (html) { area.innerHTML = html; emit(); }
    };
  }

  global.AzmoonEditor = { version: '0.2.3', mount: mount };
})(window);
