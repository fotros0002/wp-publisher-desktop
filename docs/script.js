(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('languageToggle');
  const copy = document.getElementById('copyCommand');
  const command = 'git clone https://github.com/fotros0002/wp-publisher-desktop.git\ncd wp-publisher-desktop\nnpm install\nnpm.cmd run typecheck\nnpm.cmd run dev';
  function setLanguage(lang) {
    root.lang = lang;
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-fa][data-en]').forEach((element) => {
      element.textContent = element.getAttribute(lang === 'fa' ? 'data-fa' : 'data-en') || '';
    });
    document.body.lang = lang;
    document.body.dir = root.dir;
    toggle.textContent = lang === 'fa' ? 'EN' : 'فا';
    if (copy && !copy.dataset.copied) copy.textContent = lang === 'fa' ? 'کپی' : 'Copy';
    toggle.setAttribute('aria-label', lang === 'fa' ? 'Switch to English' : 'تغییر زبان به فارسی');
    document.title = lang === 'fa' ? 'WP Publisher Desktop — انتشار هوشمند وردپرس' : 'WP Publisher Desktop — Offline-first WordPress publishing';
    try { localStorage.setItem('wp-publisher-lang', lang); } catch {}
  }
  toggle.addEventListener('click', () => setLanguage(root.lang === 'fa' ? 'en' : 'fa'));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(command);
      copy.dataset.copied = 'true';
      copy.textContent = root.lang === 'fa' ? 'کپی شد ✓' : 'Copied ✓';
      window.setTimeout(() => { delete copy.dataset.copied; copy.textContent = root.lang === 'fa' ? 'کپی' : 'Copy'; }, 1600);
    } catch {
      delete copy.dataset.copied;
      copy.textContent = root.lang === 'fa' ? 'کپی انجام نشد' : 'Copy unavailable';
    }
  });
  let preferred = 'fa';
  try { const saved = localStorage.getItem('wp-publisher-lang'); if (saved === 'en' || saved === 'fa') preferred = saved; } catch {}
  setLanguage(preferred);
})();