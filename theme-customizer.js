(function () {
  "use strict";

  const STORAGE_KEY = "sf-ui-preferences-v3";

  const THEMES = {
    "obsidian-gold": {
      label: "Obsidian Gold",
      bg: "#0b0c0e",
      surface: "#14161a",
      border: "rgba(212, 168, 67, 0.24)",
      text: "#f5f6f8",
      textMuted: "#a3aab8",
      defaultAccent: "#e5b84b"
    },
    "court-slate": {
      label: "Court Slate",
      bg: "#0d1522",
      surface: "#152236",
      border: "rgba(125, 178, 255, 0.24)",
      text: "#f1f5fb",
      textMuted: "#9fb0c9",
      defaultAccent: "#4ea1ff"
    },
    "arena-light": {
      label: "Arena Light",
      bg: "#f5f6f8",
      surface: "#ffffff",
      border: "rgba(20, 24, 31, 0.14)",
      text: "#12151c",
      textMuted: "#555e6e",
      defaultAccent: "#b88214"
    }
  };

  const FONTS = {
    system: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    geometric: "'Montserrat', 'Poppins', 'Segoe UI', sans-serif",
    editorial: "'Georgia', 'Merriweather', 'Times New Roman', serif",
    monospace: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace"
  };

  const SHAPES = {
    straight: { radius: "4px", pillRadius: "6px" },
    rounded: { radius: "12px", pillRadius: "14px" },
    soft: { radius: "20px", pillRadius: "999px" }
  };

  const DENSITIES = {
    compact: { cardPad: "10px", gridGap: "8px", scale: "0.96" },
    comfortable: { cardPad: "16px", gridGap: "14px", scale: "1" },
    spacious: { cardPad: "22px", gridGap: "20px", scale: "1.03" }
  };

  const DEFAULT_PREFS = {
    theme: "obsidian-gold",
    accent: "#e5b84b",
    font: "system",
    shape: "rounded",
    iconStyle: "outline",
    density: "comfortable"
  };

  function hexToRgba(hex, alpha) {
    const clean = (hex || "").replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return `rgba(229, 184, 75, ${alpha})`;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function sanitizePrefs(raw) {
    if (!raw || typeof raw !== "object") return { ...DEFAULT_PREFS };
    const theme = Object.prototype.hasOwnProperty.call(THEMES, raw.theme)
      ? raw.theme
      : DEFAULT_PREFS.theme;
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(raw.accent || ""))
      ? String(raw.accent)
      : THEMES[theme].defaultAccent;
    const font = Object.prototype.hasOwnProperty.call(FONTS, raw.font)
      ? raw.font
      : DEFAULT_PREFS.font;
    const shape = Object.prototype.hasOwnProperty.call(SHAPES, raw.shape)
      ? raw.shape
      : DEFAULT_PREFS.shape;
    const iconStyle = ["outline", "bold", "accent"].includes(raw.iconStyle)
      ? raw.iconStyle
      : DEFAULT_PREFS.iconStyle;
    const density = Object.prototype.hasOwnProperty.call(DENSITIES, raw.density)
      ? raw.density
      : DEFAULT_PREFS.density;

    return { theme, accent, font, shape, iconStyle, density };
  }

  function loadPrefs() {
    try {
      const rawStr = window.localStorage.getItem(STORAGE_KEY);
      if (!rawStr) return { ...DEFAULT_PREFS };
      return sanitizePrefs(JSON.parse(rawStr));
    } catch (_err) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefsToStorage(prefs) {
    const clean = sanitizePrefs(prefs);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function applyPrefsToDOM(prefs) {
    const clean = sanitizePrefs(prefs);
    const themeCfg = THEMES[clean.theme];
    const shapeCfg = SHAPES[clean.shape];
    const densityCfg = DENSITIES[clean.density];
    const root = document.documentElement;

    root.style.setProperty("--sf-bg", themeCfg.bg);
    root.style.setProperty("--sf-surface", themeCfg.surface);
    root.style.setProperty("--sf-border", themeCfg.border);
    root.style.setProperty("--sf-text", themeCfg.text);
    root.style.setProperty("--sf-text-muted", themeCfg.textMuted);
    root.style.setProperty("--sf-accent", clean.accent);
    root.style.setProperty("--sf-accent-soft", hexToRgba(clean.accent, 0.16));
    root.style.setProperty("--sf-font-family", FONTS[clean.font]);
    root.style.setProperty("--sf-radius", shapeCfg.radius);
    root.style.setProperty("--sf-pill-radius", shapeCfg.pillRadius);
    root.style.setProperty("--sf-card-pad", densityCfg.cardPad);
    root.style.setProperty("--sf-grid-gap", densityCfg.gridGap);
    root.style.setProperty("--sf-scale", densityCfg.scale);

    root.dataset.sfTheme = clean.theme;
    root.dataset.sfFont = clean.font;
    root.dataset.sfShape = clean.shape;
    root.dataset.sfIconStyle = clean.iconStyle;
    root.dataset.sfDensity = clean.density;

    window.SF_UI_PREFERENCES = clean;
  }

  function syncControls(container, prefs) {
    const themeSel = container.querySelector('[data-sf-pref="theme"]');
    const accentInp = container.querySelector('[data-sf-pref="accent"]');
    const fontSel = container.querySelector('[data-sf-pref="font"]');
    const shapeSel = container.querySelector('[data-sf-pref="shape"]');
    const iconSel = container.querySelector('[data-sf-pref="iconStyle"]');
    const densitySel = container.querySelector('[data-sf-pref="density"]');

    if (themeSel) themeSel.value = prefs.theme;
    if (accentInp) accentInp.value = prefs.accent;
    if (fontSel) fontSel.value = prefs.font;
    if (shapeSel) shapeSel.value = prefs.shape;
    if (iconSel) iconSel.value = prefs.iconStyle;
    if (densitySel) densitySel.value = prefs.density;
  }

  function readControls(container) {
    const theme = container.querySelector('[data-sf-pref="theme"]')?.value || DEFAULT_PREFS.theme;
    const accent = container.querySelector('[data-sf-pref="accent"]')?.value || DEFAULT_PREFS.accent;
    const font = container.querySelector('[data-sf-pref="font"]')?.value || DEFAULT_PREFS.font;
    const shape = container.querySelector('[data-sf-pref="shape"]')?.value || DEFAULT_PREFS.shape;
    const iconStyle = container.querySelector('[data-sf-pref="iconStyle"]')?.value || DEFAULT_PREFS.iconStyle;
    const density = container.querySelector('[data-sf-pref="density"]')?.value || DEFAULT_PREFS.density;
    return sanitizePrefs({ theme, accent, font, shape, iconStyle, density });
  }

  function mountCustomizer() {
    const settingsPage = document.getElementById("page-settings");
    if (!settingsPage) return;

    const host = settingsPage.querySelector(".settings-stack") || settingsPage;
    if (host.querySelector("#sfThemeCustomizerCard")) return;

    const currentPrefs = loadPrefs();
    applyPrefsToDOM(currentPrefs);

    const card = document.createElement("section");
    card.id = "sfThemeCustomizerCard";
    card.className = "card sf-customizer-card";
    card.innerHTML = `
      <div class="sf-customizer-head">
        <h3>Central de Personalização</h3>
        <p class="sf-customizer-sub">Ajuste tema, destaque, tipografia, formatos, ícones e densidade com pré-visualização imediata.</p>
      </div>
      <div class="sf-customizer-grid">
        <label class="sf-field">
          <span>Tema</span>
          <select data-sf-pref="theme">
            <option value="obsidian-gold">Obsidian Gold</option>
            <option value="court-slate">Court Slate</option>
            <option value="arena-light">Arena Light</option>
          </select>
        </label>
        <label class="sf-field">
          <span>Cor de destaque</span>
          <input type="color" data-sf-pref="accent" />
        </label>
        <label class="sf-field">
          <span>Tipografia</span>
          <select data-sf-pref="font">
            <option value="system">Sistema</option>
            <option value="geometric">Geométrica</option>
            <option value="editorial">Editorial</option>
            <option value="monospace">Monoespaçada</option>
          </select>
        </label>
        <label class="sf-field">
          <span>Formatos</span>
          <select data-sf-pref="shape">
            <option value="straight">Reto</option>
            <option value="rounded">Arredondado</option>
            <option value="soft">Suave</option>
          </select>
        </label>
        <label class="sf-field">
          <span>Ícones</span>
          <select data-sf-pref="iconStyle">
            <option value="outline">Contorno</option>
            <option value="bold">Traço reforçado</option>
            <option value="accent">Destaque colorido</option>
          </select>
        </label>
        <label class="sf-field">
          <span>Densidade</span>
          <select data-sf-pref="density">
            <option value="compact">Compacta</option>
            <option value="comfortable">Confortável</option>
            <option value="spacious">Espaçada</option>
          </select>
        </label>
      </div>
      <div class="sf-customizer-actions">
        <button type="button" class="btn-primary sf-save-prefs">Salvar</button>
        <button type="button" class="btn-secondary sf-reset-prefs">Restaurar padrão</button>
        <span class="sf-customizer-status" aria-live="polite"></span>
      </div>
    `;

    host.appendChild(card);
    syncControls(card, currentPrefs);

    const statusEl = card.querySelector(".sf-customizer-status");

    card.addEventListener("input", (event) => {
      const target = event.target;
      if (!target || !target.matches("[data-sf-pref]")) return;
      if (target.dataset.sfPref === "theme") {
        const nextTheme = target.value;
        const accentInput = card.querySelector('[data-sf-pref="accent"]');
        if (accentInput && THEMES[nextTheme]) {
          accentInput.value = THEMES[nextTheme].defaultAccent;
        }
      }
      const preview = readControls(card);
      applyPrefsToDOM(preview);
      if (statusEl) statusEl.textContent = "Pré-visualizando (não salvo)";
    });

    card.addEventListener("change", (event) => {
      const target = event.target;
      if (!target || !target.matches("[data-sf-pref]")) return;
      const preview = readControls(card);
      applyPrefsToDOM(preview);
    });

    const saveBtn = card.querySelector(".sf-save-prefs");
    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const saved = savePrefsToStorage(readControls(card));
        applyPrefsToDOM(saved);
        if (statusEl) statusEl.textContent = "Preferências salvas.";
      });
    }

    const resetBtn = card.querySelector(".sf-reset-prefs");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        const defaults = savePrefsToStorage(DEFAULT_PREFS);
        syncControls(card, defaults);
        applyPrefsToDOM(defaults);
        if (statusEl) statusEl.textContent = "Padrão restaurado.";
      });
    }
  }

  applyPrefsToDOM(loadPrefs());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountCustomizer, { once: true });
  } else {
    mountCustomizer();
  }
})();
