(() => {
  const root = document.documentElement;
  const key = 'plombir-vision';
  const allowed = {
    size: ['normal', 'medium', 'large'],
    contrast: ['light', 'dark', 'blue'],
    spacing: ['normal', 'wide'],
  };
  const schemeLabels = {
    light: 'Чёрный текст на белом фоне',
    dark: 'Белый текст на чёрном фоне',
    blue: 'Тёмно-синий текст на голубом фоне',
  };
  let settings = { enabled: false, size: 'normal', contrast: 'light', spacing: 'normal', images: true };

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      for (const [name, values] of Object.entries(allowed)) {
        if (values.includes(saved[name])) settings[name] = saved[name];
      }
      settings.enabled = saved.enabled === true;
      settings.images = saved.images !== false;
    }
  } catch {
    // Controls remain usable without storage.
  }

  function applyTheme() {
    if (settings.enabled) {
      root.dataset.vision = settings.contrast;
      root.dataset.visionSize = settings.size;
      root.dataset.visionSpacing = settings.spacing;
      root.dataset.visionImages = settings.images ? 'show' : 'hide';
    } else {
      for (const name of ['vision', 'visionSize', 'visionSpacing', 'visionImages']) delete root.dataset[name];
    }
  }

  // Apply the stored contrast before the styles load to avoid a flash of the ordinary theme.
  applyTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.vision-toggle');
    const panel = document.querySelector('#vision-panel');
    const fields = panel.elements;

    function syncPanel() {
      for (const name of Object.keys(allowed)) fields[name].value = settings[name];
      fields.images.checked = settings.images;
      panel.querySelector('#vision-scheme').textContent = schemeLabels[settings.contrast];
      panel.hidden = !settings.enabled;
      toggle.setAttribute('aria-expanded', String(settings.enabled));
    }

    function save(next) {
      settings = { ...settings, ...next };
      applyTheme();
      syncPanel();
      try {
        localStorage.setItem(key, JSON.stringify(settings));
      } catch {
        // Changing modes still works on the current page.
      }
    }

    syncPanel();
    toggle.addEventListener('click', () => save({ enabled: !settings.enabled }));
    panel.addEventListener('change', () => {
      save({
        size: fields.size.value,
        contrast: fields.contrast.value,
        spacing: fields.spacing.value,
        images: fields.images.checked,
      });
    });
    panel.querySelector('[data-vision-off]').addEventListener('click', () => {
      save({ enabled: false });
      toggle.focus();
    });
  });
})();
