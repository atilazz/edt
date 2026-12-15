<?php
/**
 * نمونه فرم PHP متصل به ویرایشگر آزمون‌نگار v0.2.7
 */
$saved = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $bodyHtml = $_POST['body_html'] ?? '';
    $saved = true;
}
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>نمونه فرم PHP — آزمون‌نگار v0.2.7</title>
  <style>body{font-family:Tahoma,sans-serif;max-width:840px;margin:30px auto;padding:0 16px;background:#f6f7f9}</style>
</head>
<body>
  <h2>نمونه اتصال ویرایشگر آزمون‌نگار v0.2.7 به فرم PHP</h2>
  <?php if ($saved): ?>
    <div style="padding:12px;background:#ecfdf5;border:1px solid #10b981;border-radius:8px;margin-bottom:14px;">
      سوال با موفقیت دریافت شد!
    </div>
  <?php endif; ?>
  <form method="post">
    <div id="question-editor"></div>
    <textarea id="body_html" name="body_html" hidden></textarea>
    <button type="submit" style="margin-top:12px;padding:10px 20px;background:#2563eb;color:#fff;border:none;border-radius:8px;cursor:pointer;">ذخیره سوال</button>
  </form>
  <script src="azmoon-editor-v0.2.7.js"></script>
  <script>
    AzmoonEditor.mount('#question-editor', {
      syncTextarea: '#body_html',
      initialHtml: '<p dir="rtl">متن سوال را اینجا بنویسید...</p>'
    });
  </script>
</body>
</html>