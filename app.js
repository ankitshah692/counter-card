(function () {
  'use strict';

  const STORAGE_KEY = 'counter-card-v1-state';
  const QUIET_ZONE_MODULES = 4;
  const DEFAULT_SUBTITLE = 'Scan to pay. Thank you!';

  const PAGE_SPECS = {
    letter: {
      id: 'letter',
      label: 'US Letter',
      widthMm: 215.9,
      heightMm: 279.4,
      dpiWidth: 2550,
      dpiHeight: 3300,
      pageCss: '8.5in 11in',
      copies: 1
    },
    a4: {
      id: 'a4',
      label: 'A4',
      widthMm: 210,
      heightMm: 297,
      dpiWidth: 2480,
      dpiHeight: 3508,
      pageCss: '210mm 297mm',
      copies: 1
    },
    'half-letter': {
      id: 'half-letter',
      label: 'Half-letter (2 per page)',
      widthMm: 279.4,
      heightMm: 215.9,
      dpiWidth: 3300,
      dpiHeight: 2550,
      pageCss: '11in 8.5in',
      copies: 2
    }
  };

  const THEMES = {
    light: {
      bg: '#ffffff',
      ink: '#111827',
      muted: '#374151',
      footer: '#4b5563',
      border: '#d1d5db',
      accent: '#111827',
      tileBg: '#ffffff',
      headerBg: null,
      headerInk: '#111827',
      headerSub: '#374151',
      titleFont: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
      bodyFont: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
      frameBorder: false,
      boldBand: false
    },
    cream: {
      bg: '#fbf6ec',
      ink: '#1e1814',
      muted: '#3f342b',
      footer: '#4f4237',
      border: '#cbbca8',
      accent: '#6b4e3d',
      tileBg: '#fffdf9',
      headerBg: null,
      headerInk: '#1e1814',
      headerSub: '#3f342b',
      titleFont: 'Georgia, "Times New Roman", serif',
      bodyFont: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
      frameBorder: true,
      boldBand: false
    },
    bold: {
      bg: '#ffffff',
      ink: '#111827',
      muted: '#1f2937',
      footer: '#374151',
      border: '#cbd5d6',
      accent: '#0f3d3e',
      tileBg: '#ffffff',
      headerBg: '#0f3d3e',
      headerInk: '#ffffff',
      headerSub: '#e6f4f1',
      titleFont: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
      bodyFont: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
      frameBorder: false,
      boldBand: true
    }
  };

  function getDefaultState() {
    return {
      businessName: '',
      subtitle: DEFAULT_SUBTITLE,
      venmo: '',
      cashApp: '',
      paypal: '',
      zelle: '',
      zelleQrDataUrl: '',
      otherPaymentLabel: '',
      otherPaymentUrl: '',
      googleReviewUrl: '',
      wifiSsid: '',
      wifiPassword: '',
      wifiSecurity: 'WPA',
      wifiHidden: false,
      extraLink1Label: '',
      extraLink1Url: '',
      extraLink2Label: '',
      extraLink2Url: '',
      size: 'letter',
      theme: 'light',
      showFooter: true
    };
  }

  function normalizeUsername(raw) {
    return String(raw || '').replace(/\s+/g, '').replace(/^[@$]+/, '');
  }

  function isValidHttpsUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed.startsWith('https://')) {
      return false;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch (_) {
      return false;
    }
  }

  function escapeWifiField(raw) {
    return String(raw || '').replace(/([\\;,:"])/g, '\\$1');
  }

  function buildWifiPayload(wifi) {
    const allowedSecurity = ['WPA', 'WEP', 'nopass'];
    const security = allowedSecurity.includes(wifi.security) ? wifi.security : 'WPA';
    const ssid = escapeWifiField(wifi.ssid || '');
    const password = security === 'nopass' ? '' : escapeWifiField(wifi.password || '');
    const hidden = wifi.hidden ? 'true' : 'false';
    return 'WIFI:T:' + security + ';S:' + ssid + ';P:' + password + ';H:' + hidden + ';;';
  }

  function formatDisplayUrl(rawUrl) {
    const cleaned = String(rawUrl || '').trim().replace(/^https:\/\//i, '').replace(/\/+$/, '');
    if (cleaned.length <= 42) {
      return cleaned;
    }
    return cleaned.slice(0, 39) + '...';
  }

  function getGridLayout(tileCount, isHalf) {
    if (tileCount <= 1) {
      return { cols: 1, tier: 'xl', qrMm: isHalf ? 48 : 74 };
    }
    if (tileCount <= 4) {
      return { cols: 2, tier: 'lg', qrMm: isHalf ? 41 : 64 };
    }
    if (tileCount <= 6) {
      return { cols: 3, tier: 'md', qrMm: isHalf ? 34 : 54 };
    }
    return { cols: 3, tier: 'sm', qrMm: isHalf ? 30 : 48 };
  }

  function buildSignModel(rawState) {
    const state = Object.assign(getDefaultState(), rawState || {});
    const errors = {};
    const tiles = [];

    const businessName = String(state.businessName || '').trim();
    const subtitle = String(state.subtitle || '').trim();
    const size = PAGE_SPECS[state.size] ? state.size : 'letter';
    const theme = THEMES[state.theme] ? state.theme : 'light';
    const showFooter = Boolean(state.showFooter);

    if (!businessName) {
      errors.businessName = 'Please enter your business name.';
    }

    const venmoUser = normalizeUsername(state.venmo);
    if (venmoUser) {
      tiles.push({
        id: 'venmo',
        type: 'qr',
        label: 'Venmo',
        handleLines: ['@' + venmoUser],
        payload: 'https://venmo.com/u/' + venmoUser
      });
    }

    const cashTag = normalizeUsername(state.cashApp);
    if (cashTag) {
      tiles.push({
        id: 'cashApp',
        type: 'qr',
        label: 'Cash App',
        handleLines: ['$' + cashTag],
        payload: 'https://cash.app/$' + cashTag
      });
    }

    const paypalName = normalizeUsername(state.paypal);
    if (paypalName) {
      tiles.push({
        id: 'paypal',
        type: 'qr',
        label: 'PayPal',
        handleLines: ['paypal.me/' + paypalName],
        payload: 'https://paypal.me/' + paypalName
      });
    }

    const zelleText = String(state.zelle || '').trim();
    const zelleQrDataUrl = String(state.zelleQrDataUrl || '').trim();
    let zelleTextOnly = null;

    if (zelleQrDataUrl && zelleQrDataUrl.startsWith('data:image/')) {
      tiles.push({
        id: 'zelle',
        type: 'image',
        label: 'Zelle',
        handleLines: zelleText ? [zelleText] : ['Scan in your banking app'],
        imageDataUrl: zelleQrDataUrl
      });
    } else if (zelleText) {
      zelleTextOnly = {
        label: 'Zelle',
        handle: zelleText,
        note: 'Send via your banking app (no public QR link)'
      };
    }

    const otherUrl = String(state.otherPaymentUrl || '').trim();
    const otherLabel = String(state.otherPaymentLabel || '').trim();
    if (otherUrl) {
      if (isValidHttpsUrl(otherUrl)) {
        tiles.push({
          id: 'otherPayment',
          type: 'qr',
          label: otherLabel || 'Pay Online',
          handleLines: [formatDisplayUrl(otherUrl)],
          payload: otherUrl
        });
      } else {
        errors.otherPaymentUrl = 'URL must start with https://';
      }
    }

    const googleReviewUrl = String(state.googleReviewUrl || '').trim();
    if (googleReviewUrl) {
      if (isValidHttpsUrl(googleReviewUrl)) {
        tiles.push({
          id: 'googleReview',
          type: 'qr',
          label: 'Google Reviews',
          handleLines: ['Leave us a review', formatDisplayUrl(googleReviewUrl)],
          payload: googleReviewUrl
        });
      } else {
        errors.googleReviewUrl = 'URL must start with https://';
      }
    }

    const wifiSsid = String(state.wifiSsid || '').trim();
    const wifiPassword = String(state.wifiPassword || '');
    const wifiSecurity = ['WPA', 'WEP', 'nopass'].includes(state.wifiSecurity)
      ? state.wifiSecurity
      : 'WPA';
    const wifiHidden = Boolean(state.wifiHidden);

    if (wifiSsid) {
      const wifiLines = ['Network: ' + wifiSsid];
      if (wifiSecurity === 'nopass') {
        wifiLines.push('Open network');
      } else if (wifiPassword) {
        wifiLines.push('Pass: ' + wifiPassword);
      }
      tiles.push({
        id: 'wifi',
        type: 'qr',
        label: 'Wi-Fi',
        handleLines: wifiLines,
        payload: buildWifiPayload({
          ssid: wifiSsid,
          password: wifiPassword,
          security: wifiSecurity,
          hidden: wifiHidden
        })
      });
    }

    const extra1Url = String(state.extraLink1Url || '').trim();
    const extra1Label = String(state.extraLink1Label || '').trim();
    if (extra1Url) {
      if (isValidHttpsUrl(extra1Url)) {
        tiles.push({
          id: 'extraLink1',
          type: 'qr',
          label: extra1Label || 'Website',
          handleLines: [formatDisplayUrl(extra1Url)],
          payload: extra1Url
        });
      } else {
        errors.extraLink1Url = 'URL must start with https://';
      }
    }

    const extra2Url = String(state.extraLink2Url || '').trim();
    const extra2Label = String(state.extraLink2Label || '').trim();
    if (extra2Url) {
      if (isValidHttpsUrl(extra2Url)) {
        tiles.push({
          id: 'extraLink2',
          type: 'qr',
          label: extra2Label || 'Website',
          handleLines: [formatDisplayUrl(extra2Url)],
          payload: extra2Url
        });
      } else {
        errors.extraLink2Url = 'URL must start with https://';
      }
    }

    return {
      businessName,
      subtitle,
      size,
      theme,
      showFooter,
      tiles,
      zelleTextOnly,
      errors,
      isValid: Object.keys(errors).length === 0
    };
  }

  function createQrMatrix(payload, qrFactory) {
    const qrLib = qrFactory || (typeof qrcode !== 'undefined' ? qrcode : null);
    if (!qrLib) {
      throw new Error('QR code library is not loaded.');
    }
    if (qrLib.stringToBytesFuncs && qrLib.stringToBytesFuncs['UTF-8']) {
      qrLib.stringToBytes = qrLib.stringToBytesFuncs['UTF-8'];
    }
    const qr = qrLib(0, 'M');
    qr.addData(String(payload), 'Byte');
    qr.make();
    const moduleCount = qr.getModuleCount();
    return {
      moduleCount,
      quietZone: QUIET_ZONE_MODULES,
      isDark: function (row, col) {
        return qr.isDark(row, col);
      }
    };
  }

  function drawQrToCanvas(canvas, matrix) {
    const totalModules = matrix.moduleCount + matrix.quietZone * 2;
    const cellSize = Math.max(8, Math.floor(380 / totalModules));
    const pixelSize = totalModules * cellSize;
    canvas.width = pixelSize;
    canvas.height = pixelSize;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pixelSize, pixelSize);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < matrix.moduleCount; r++) {
      for (let c = 0; c < matrix.moduleCount; c++) {
        if (matrix.isDark(r, c)) {
          ctx.fillRect(
            (c + matrix.quietZone) * cellSize,
            (r + matrix.quietZone) * cellSize,
            cellSize,
            cellSize
          );
        }
      }
    }
  }

  function drawQrInRect(ctx, matrix, x, y, boxSize) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, boxSize, boxSize);

    const totalModules = matrix.moduleCount + matrix.quietZone * 2;
    const cellSize = Math.floor(boxSize / totalModules);
    const drawnSize = totalModules * cellSize;
    const offsetX = Math.round(x + (boxSize - drawnSize) / 2);
    const offsetY = Math.round(y + (boxSize - drawnSize) / 2);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < matrix.moduleCount; r++) {
      for (let c = 0; c < matrix.moduleCount; c++) {
        if (matrix.isDark(r, c)) {
          ctx.fillRect(
            offsetX + (c + matrix.quietZone) * cellSize,
            offsetY + (r + matrix.quietZone) * cellSize,
            cellSize,
            cellSize
          );
        }
      }
    }
    ctx.restore();
  }

  /* ========================================================================
     Browser Controller
     ======================================================================== */
  function initBrowserApp() {
    const form = document.getElementById('sign-form');
    if (!form) return;

    const signSheet = document.getElementById('sign-sheet');
    const previewStage = document.getElementById('preview-stage');
    const previewScaler = document.getElementById('preview-scaler');
    const previewMeta = document.getElementById('preview-meta');
    const saveStatus = document.getElementById('save-status');
    const actionFeedback = document.getElementById('action-feedback');
    const printPageStyle = document.getElementById('print-page-style');

    const zelleFileInput = document.getElementById('zelle-qr-file');
    const removeZelleImgBtn = document.getElementById('btn-remove-zelle-img');
    const zelleImgStatus = document.getElementById('zelle-img-status');
    const wifiSecuritySelect = document.getElementById('wifi-security');
    const wifiPasswordInput = document.getElementById('wifi-password');

    const btnPrint = document.getElementById('btn-print');
    const btnDownload = document.getElementById('btn-download');
    const btnClear = document.getElementById('btn-clear');

    const fieldMap = {
      businessName: document.getElementById('business-name'),
      subtitle: document.getElementById('subtitle'),
      venmo: document.getElementById('venmo'),
      cashApp: document.getElementById('cash-app'),
      paypal: document.getElementById('paypal'),
      zelle: document.getElementById('zelle'),
      otherPaymentLabel: document.getElementById('other-payment-label'),
      otherPaymentUrl: document.getElementById('other-payment-url'),
      googleReviewUrl: document.getElementById('google-review-url'),
      wifiSsid: document.getElementById('wifi-ssid'),
      wifiPassword: document.getElementById('wifi-password'),
      wifiSecurity: document.getElementById('wifi-security'),
      wifiHidden: document.getElementById('wifi-hidden'),
      extraLink1Label: document.getElementById('extra-link-1-label'),
      extraLink1Url: document.getElementById('extra-link-1-url'),
      extraLink2Label: document.getElementById('extra-link-2-label'),
      extraLink2Url: document.getElementById('extra-link-2-url'),
      size: document.getElementById('sign-size'),
      theme: document.getElementById('sign-theme'),
      showFooter: document.getElementById('show-footer')
    };

    const errorMap = {
      businessName: document.getElementById('business-name-error'),
      otherPaymentUrl: document.getElementById('other-payment-url-error'),
      googleReviewUrl: document.getElementById('google-review-url-error'),
      extraLink1Url: document.getElementById('extra-link-1-url-error'),
      extraLink2Url: document.getElementById('extra-link-2-url-error')
    };

    let state = loadState();
    let showBusinessNameError = false;

    function loadState() {
      const defaults = getDefaultState();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return Object.assign(defaults, parsed);
        }
      } catch (_) {
        // Storage unavailable or corrupted; fall back to defaults.
      }
      return defaults;
    }

    function saveState() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        saveStatus.textContent = 'Saved in this browser.';
      } catch (_) {
        // Retry without the uploaded Zelle QR image if storage quota was exceeded.
        try {
          const withoutImage = Object.assign({}, state, { zelleQrDataUrl: '' });
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutImage));
          saveStatus.textContent = 'Details saved (Zelle image too large to keep after reload).';
        } catch (__) {
          saveStatus.textContent = 'Browser storage unavailable.';
        }
      }
    }

    function applyStateToForm() {
      Object.keys(fieldMap).forEach(function (key) {
        const el = fieldMap[key];
        if (!el) return;
        if (el.type === 'checkbox') {
          el.checked = Boolean(state[key]);
        } else {
          el.value = state[key] != null ? String(state[key]) : '';
        }
      });
      syncWifiPasswordState();
      syncZelleImageControls();
    }

    function readStateFromForm() {
      Object.keys(fieldMap).forEach(function (key) {
        const el = fieldMap[key];
        if (!el) return;
        state[key] = el.type === 'checkbox' ? el.checked : el.value;
      });
    }

    function syncWifiPasswordState() {
      const isOpen = wifiSecuritySelect.value === 'nopass';
      wifiPasswordInput.disabled = isOpen;
      if (isOpen) {
        wifiPasswordInput.placeholder = 'No password for open network';
      } else {
        wifiPasswordInput.placeholder = 'Guest password';
      }
    }

    function syncZelleImageControls() {
      const hasImg = Boolean(state.zelleQrDataUrl);
      removeZelleImgBtn.hidden = !hasImg;
      zelleImgStatus.textContent = hasImg
        ? 'Zelle QR image loaded on this device. Never uploaded.'
        : 'Read on this device only. Never uploaded.';
    }

    function setFeedback(message, isOk) {
      actionFeedback.textContent = message || '';
      actionFeedback.classList.toggle('is-ok', Boolean(isOk));
    }

    function updateValidationUI(model) {
      Object.keys(errorMap).forEach(function (key) {
        const errEl = errorMap[key];
        const inputEl = fieldMap[key];
        if (!errEl || !inputEl) return;

        let msg = model.errors[key] || '';
        if (key === 'businessName' && !showBusinessNameError) {
          msg = '';
        }
        errEl.textContent = msg;
        if (msg) {
          inputEl.setAttribute('aria-invalid', 'true');
        } else {
          inputEl.removeAttribute('aria-invalid');
        }
      });
    }

    function buildCardElement(model, isHalf) {
      const card = document.createElement('div');
      card.className = 'sign-card';

      // Header
      const header = document.createElement('div');
      header.className = 'sign-header';

      const title = document.createElement('h3');
      title.className = 'sign-title';
      title.textContent = model.businessName || 'Your Business Name';
      header.appendChild(title);

      if (model.subtitle) {
        const sub = document.createElement('p');
        sub.className = 'sign-subtitle';
        sub.textContent = model.subtitle;
        header.appendChild(sub);
      }
      card.appendChild(header);

      // Body
      const body = document.createElement('div');
      body.className = 'sign-body';

      const hasTiles = model.tiles.length > 0;
      const hasZelleBanner = Boolean(model.zelleTextOnly);

      if (!hasTiles && !hasZelleBanner) {
        const empty = document.createElement('div');
        empty.className = 'sign-empty';
        empty.textContent = 'Add your Venmo, Cash App, PayPal, Zelle, Google review link, Wi-Fi, or shop links to populate your sign.';
        body.appendChild(empty);
      } else {
        if (hasTiles) {
          const layout = getGridLayout(model.tiles.length, isHalf);
          const grid = document.createElement('div');
          grid.className = 'sign-grid';
          grid.dataset.cols = String(layout.cols);
          grid.dataset.qrTier = layout.tier;

          model.tiles.forEach(function (tile) {
            const tileEl = document.createElement('div');
            tileEl.className = 'sign-tile';

            const frame = document.createElement('div');
            frame.className = 'tile-qr-frame';

            if (tile.type === 'qr') {
              const canvas = document.createElement('canvas');
              canvas.className = 'tile-qr-canvas';
              canvas.setAttribute('aria-label', tile.label + ' QR code');
              const matrix = createQrMatrix(tile.payload);
              drawQrToCanvas(canvas, matrix);
              frame.appendChild(canvas);
            } else if (tile.type === 'image') {
              const img = document.createElement('img');
              img.className = 'tile-qr-img';
              img.src = tile.imageDataUrl;
              img.alt = 'Zelle QR code from bank app';
              frame.appendChild(img);
            }

            tileEl.appendChild(frame);

            const labelEl = document.createElement('p');
            labelEl.className = 'tile-label';
            labelEl.textContent = tile.label;
            tileEl.appendChild(labelEl);

            tile.handleLines.forEach(function (line) {
              const handleEl = document.createElement('p');
              handleEl.className = 'tile-handle';
              handleEl.textContent = line;
              tileEl.appendChild(handleEl);
            });

            grid.appendChild(tileEl);
          });

          body.appendChild(grid);
        }

        if (hasZelleBanner) {
          const zelleBox = document.createElement('div');
          zelleBox.className = 'sign-zelle-banner';

          const zTitle = document.createElement('p');
          zTitle.className = 'zelle-banner-title';
          zTitle.textContent = model.zelleTextOnly.label;
          zelleBox.appendChild(zTitle);

          const zHandle = document.createElement('p');
          zHandle.className = 'zelle-banner-handle';
          zHandle.textContent = model.zelleTextOnly.handle;
          zelleBox.appendChild(zHandle);

          const zNote = document.createElement('p');
          zNote.className = 'zelle-banner-note';
          zNote.textContent = model.zelleTextOnly.note;
          zelleBox.appendChild(zNote);

          body.appendChild(zelleBox);
        }
      }

      card.appendChild(body);

      // Footer
      if (model.showFooter) {
        const footer = document.createElement('div');
        footer.className = 'sign-footer';
        footer.textContent = 'Made free with Counter Card';
        card.appendChild(footer);
      } else if (model.theme === 'bold') {
        const band = document.createElement('div');
        band.className = 'sign-footer is-hidden-band';
        band.setAttribute('aria-hidden', 'true');
        card.appendChild(band);
      }

      return card;
    }

    function updatePreviewScale() {
      const stageStyles = window.getComputedStyle(previewStage);
      const padLeft = parseFloat(stageStyles.paddingLeft) || 0;
      const padRight = parseFloat(stageStyles.paddingRight) || 0;
      const availableWidth = Math.max(200, previewStage.clientWidth - padLeft - padRight);

      // Measure unscaled natural pixel dimensions of the sign sheet
      const naturalWidth = signSheet.offsetWidth;
      const naturalHeight = signSheet.offsetHeight;
      if (!naturalWidth || !naturalHeight) return;

      const scale = Math.min(1, availableWidth / naturalWidth);
      signSheet.style.transform = 'scale(' + scale + ')';
      previewScaler.style.width = Math.round(naturalWidth * scale) + 'px';
      previewScaler.style.height = Math.round(naturalHeight * scale) + 'px';
    }

    function render() {
      const model = buildSignModel(state);
      const spec = PAGE_SPECS[model.size];
      const isHalf = model.size === 'half-letter';

      updateValidationUI(model);

      // Keep @page CSS synchronized with selected paper size
      if (printPageStyle) {
        printPageStyle.textContent = '@page { size: ' + spec.pageCss + '; margin: 0.75in; }';
      }

      previewMeta.textContent = spec.label + ' \u2022 1 page';

      signSheet.className = 'sign-sheet size-' + model.size + ' theme-' + model.theme;
      signSheet.innerHTML = '';

      for (let i = 0; i < spec.copies; i++) {
        signSheet.appendChild(buildCardElement(model, isHalf));
      }

      updatePreviewScale();
      return model;
    }

    function validateBeforeAction() {
      showBusinessNameError = true;
      const model = render();
      if (!model.isValid) {
        const firstInvalidKey = Object.keys(model.errors)[0];
        if (firstInvalidKey && fieldMap[firstInvalidKey]) {
          fieldMap[firstInvalidKey].focus();
        }
        setFeedback('Please fix the highlighted field before continuing.', false);
        return null;
      }
      setFeedback('', false);
      return model;
    }

    function loadImageFromDataUrl(dataUrl) {
      return new Promise(function (resolve, reject) {
        const img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('Could not read Zelle QR image.')); };
        img.src = dataUrl;
      });
    }

    function wrapCanvasLines(ctx, text, maxWidth, maxLines) {
      const words = String(text || '').split(/\s+/).filter(Boolean);
      if (words.length === 0) return [];
      const lines = [];
      let current = '';

      function pushBrokenWord(word) {
        let chunk = '';
        for (let i = 0; i < word.length; i++) {
          const test = chunk + word[i];
          if (ctx.measureText(test).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = word[i];
          } else {
            chunk = test;
          }
        }
        return chunk;
      }

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const candidate = current ? current + ' ' + word : word;
        if (ctx.measureText(candidate).width <= maxWidth) {
          current = candidate;
        } else {
          if (current) {
            lines.push(current);
          }
          if (ctx.measureText(word).width > maxWidth) {
            current = pushBrokenWord(word);
          } else {
            current = word;
          }
        }
      }
      if (current) {
        lines.push(current);
      }

      if (maxLines && lines.length > maxLines) {
        const trimmed = lines.slice(0, maxLines);
        let last = trimmed[maxLines - 1];
        while (last.length > 3 && ctx.measureText(last + '...').width > maxWidth) {
          last = last.slice(0, -1);
        }
        trimmed[maxLines - 1] = last + '...';
        return trimmed;
      }
      return lines;
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    async function renderSignCardToCanvas(ctx, model, originX, originY, cardW, cardH, pxPerMm, isHalf, zelleImage) {
      const theme = THEMES[model.theme];
      const mm = function (val) { return val * pxPerMm; };

      ctx.save();
      ctx.beginPath();
      ctx.rect(originX, originY, cardW, cardH);
      ctx.clip();

      // Card background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(originX, originY, cardW, cardH);

      if (theme.frameBorder) {
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = mm(0.5);
        ctx.strokeRect(originX + mm(0.5), originY + mm(0.5), cardW - mm(1), cardH - mm(1));
      }

      const padX = isHalf ? mm(6.5) : mm(9);
      const padTop = isHalf ? mm(6) : mm(9);
      const padBottom = isHalf ? mm(5) : mm(7);

      // Header measurement & draw
      const titleFontPx = Math.round(mm(isHalf ? 6.4 : 9.2));
      const subFontPx = Math.round(mm(isHalf ? 3.2 : 4.4));
      const headerTextW = cardW - padX * 2;

      ctx.font = '800 ' + titleFontPx + 'px ' + theme.titleFont;
      const titleLines = wrapCanvasLines(ctx, model.businessName, headerTextW, 2);

      ctx.font = '500 ' + subFontPx + 'px ' + theme.bodyFont;
      const subLines = model.subtitle ? wrapCanvasLines(ctx, model.subtitle, headerTextW, 2) : [];

      const titleLineH = titleFontPx * 1.14;
      const subLineH = subFontPx * 1.25;
      const headerTopPad = theme.boldBand ? mm(isHalf ? 5.5 : 8) : padTop;
      const headerBottomPad = theme.boldBand ? mm(isHalf ? 5 : 7) : mm(isHalf ? 3 : 4.5);
      const titleSubGap = subLines.length > 0 ? mm(isHalf ? 1.2 : 2) : 0;

      const headerContentH = titleLines.length * titleLineH + titleSubGap + subLines.length * subLineH;
      const headerEndY = originY + headerTopPad + headerContentH + headerBottomPad;

      if (theme.boldBand) {
        ctx.fillStyle = theme.headerBg;
        ctx.fillRect(originX, originY, cardW, headerEndY - originY);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      let curY = originY + headerTopPad;
      ctx.fillStyle = theme.headerInk;
      ctx.font = '800 ' + titleFontPx + 'px ' + theme.titleFont;
      titleLines.forEach(function (line) {
        ctx.fillText(line, originX + cardW / 2, curY);
        curY += titleLineH;
      });

      if (subLines.length > 0) {
        curY += titleSubGap;
        ctx.fillStyle = theme.headerSub;
        ctx.font = '500 ' + subFontPx + 'px ' + theme.bodyFont;
        subLines.forEach(function (line) {
          ctx.fillText(line, originX + cardW / 2, curY);
          curY += subLineH;
        });
      }

      if (!theme.boldBand) {
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = mm(0.55);
        ctx.beginPath();
        ctx.moveTo(originX + padX, headerEndY);
        ctx.lineTo(originX + cardW - padX, headerEndY);
        ctx.stroke();
      }

      // Footer
      let footerTopY = originY + cardH - padBottom;
      if (model.showFooter) {
        const footerFontPx = Math.round(mm(isHalf ? 2.2 : 2.8));
        if (theme.boldBand) {
          const bandH = mm(isHalf ? 2 : 3);
          const footerAreaH = bandH + mm(isHalf ? 5 : 7);
          footerTopY = originY + cardH - footerAreaH;
          ctx.fillStyle = theme.accent;
          ctx.fillRect(originX, footerTopY, cardW, bandH);
          ctx.fillStyle = theme.footer;
          ctx.font = '500 ' + footerFontPx + 'px ' + theme.bodyFont;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Made free with Counter Card', originX + cardW / 2, footerTopY + bandH + (footerAreaH - bandH) / 2);
        } else {
          const footerH = mm(isHalf ? 5 : 7);
          footerTopY = originY + cardH - padBottom - footerH;
          ctx.fillStyle = theme.footer;
          ctx.font = '500 ' + footerFontPx + 'px ' + theme.bodyFont;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText('Made free with Counter Card', originX + cardW / 2, originY + cardH - padBottom);
        }
      } else if (theme.boldBand) {
        const bandH = mm(isHalf ? 3 : 4);
        footerTopY = originY + cardH - bandH;
        ctx.fillStyle = theme.accent;
        ctx.fillRect(originX, footerTopY, cardW, bandH);
      }

      // Body area
      const bodyTop = headerEndY + mm(isHalf ? 3 : 4.5);
      const bodyBottom = footerTopY - mm(isHalf ? 2.5 : 3.5);
      const bodyAvailH = Math.max(mm(20), bodyBottom - bodyTop);
      const contentW = cardW - padX * 2;

      const hasTiles = model.tiles.length > 0;
      const hasZelleBanner = Boolean(model.zelleTextOnly);

      if (!hasTiles && !hasZelleBanner) {
        ctx.fillStyle = theme.muted;
        ctx.font = '500 ' + Math.round(mm(isHalf ? 3.2 : 4.2)) + 'px ' + theme.bodyFont;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Add payment or link details to generate QR codes', originX + cardW / 2, bodyTop + bodyAvailH / 2);
        ctx.restore();
        return;
      }

      const zelleBannerH = hasZelleBanner ? mm(isHalf ? 12.5 : 17.5) : 0;
      const zelleGap = hasTiles && hasZelleBanner ? mm(isHalf ? 3 : 4.5) : 0;

      // Pre-compute grid dimensions so body is vertically centered
      let gridTotalH = 0;
      let layout = null;
      let tileW = 0;
      let tileH = 0;
      let gapMm = isHalf ? 2.6 : 4;
      let gapPx = mm(gapMm);
      let qrSizePx = 0;
      let labelFontPx = 0;
      let handleFontPx = 0;
      let rows = [];

      if (hasTiles) {
        layout = getGridLayout(model.tiles.length, isHalf);
        const cols = layout.cols;
        qrSizePx = mm(layout.qrMm);

        if (cols === 1) {
          tileW = Math.min(contentW, mm(isHalf ? 72 : 104));
        } else {
          tileW = (contentW - gapPx * (cols - 1)) / cols;
        }

        const isSm = layout.tier === 'sm';
        labelFontPx = Math.round(mm(isHalf ? (isSm ? 2.6 : 2.9) : (isSm ? 3.7 : 4.1)));
        handleFontPx = Math.round(mm(isHalf ? (isSm ? 2.05 : 2.25) : (isSm ? 2.75 : 3.1)));

        const tilePadY = mm(isHalf ? 2 : (cols === 1 ? 5 : 3));
        const maxHandleLines = 2;
        const textBlockH = mm(isHalf ? 1.3 : 2) + labelFontPx * 1.2 + mm(isHalf ? 0.6 : 1) + handleFontPx * 1.28 * maxHandleLines;
        tileH = tilePadY * 2 + qrSizePx + textBlockH;

        // Partition into rows
        for (let i = 0; i < model.tiles.length; i += cols) {
          rows.push(model.tiles.slice(i, i + cols));
        }

        gridTotalH = rows.length * tileH + (rows.length - 1) * gapPx;

        // Shrink tile vertical padding slightly if needed to keep inside bodyAvailH
        const maxGridH = bodyAvailH - zelleBannerH - zelleGap;
        if (gridTotalH > maxGridH && rows.length > 0) {
          const scaleFactor = maxGridH / gridTotalH;
          tileH = tileH * scaleFactor;
          qrSizePx = Math.min(qrSizePx, tileH - textBlockH - mm(isHalf ? 2 : 3));
          gridTotalH = rows.length * tileH + (rows.length - 1) * gapPx;
        }
      }

      const combinedH = gridTotalH + zelleGap + zelleBannerH;
      let drawY = bodyTop + Math.max(0, (bodyAvailH - combinedH) / 2);

      // Draw QR tiles
      if (hasTiles) {
        const tileRadius = mm(isHalf ? 2 : 2.5);
        const tilePadX = mm(isHalf ? 1.8 : 2.5);
        const tilePadY = mm(isHalf ? 2 : (layout.cols === 1 ? 5 : 2.8));

        rows.forEach(function (rowTiles) {
          const rowW = rowTiles.length * tileW + (rowTiles.length - 1) * gapPx;
          let drawX = originX + padX + (contentW - rowW) / 2;

          rowTiles.forEach(function (tile) {
            // Tile box
            drawRoundedRect(ctx, drawX, drawY, tileW, tileH, tileRadius);
            ctx.fillStyle = theme.tileBg;
            ctx.fill();
            ctx.strokeStyle = theme.border;
            ctx.lineWidth = mm(0.35);
            ctx.stroke();

            // QR square centered horizontally
            const qrX = drawX + (tileW - qrSizePx) / 2;
            const qrY = drawY + tilePadY;

            if (tile.type === 'qr') {
              const matrix = createQrMatrix(tile.payload);
              drawQrInRect(ctx, matrix, qrX, qrY, qrSizePx);
            } else if (tile.type === 'image' && zelleImage) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(qrX, qrY, qrSizePx, qrSizePx);
              const imgPad = mm(isHalf ? 2 : 3);
              const inner = qrSizePx - imgPad * 2;
              const ratio = Math.min(inner / zelleImage.width, inner / zelleImage.height);
              const drawW = zelleImage.width * ratio;
              const drawH = zelleImage.height * ratio;
              ctx.drawImage(
                zelleImage,
                qrX + (qrSizePx - drawW) / 2,
                qrY + (qrSizePx - drawH) / 2,
                drawW,
                drawH
              );
            }

            if (theme.frameBorder) {
              ctx.strokeStyle = '#d9cebc';
              ctx.lineWidth = mm(0.28);
              ctx.strokeRect(qrX, qrY, qrSizePx, qrSizePx);
            }

            // Label
            let textY = qrY + qrSizePx + mm(isHalf ? 1.3 : 1.8);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle = model.theme === 'light' ? theme.ink : theme.accent;
            ctx.font = '800 ' + labelFontPx + 'px ' + theme.bodyFont;
            ctx.fillText(tile.label, drawX + tileW / 2, textY, tileW - tilePadX * 2);
            textY += labelFontPx * 1.22;

            // Handle lines
            ctx.fillStyle = theme.muted;
            ctx.font = '500 ' + handleFontPx + 'px ' + theme.bodyFont;
            tile.handleLines.slice(0, 2).forEach(function (line) {
              const wrapped = wrapCanvasLines(ctx, line, tileW - tilePadX * 2, 1);
              if (wrapped[0]) {
                ctx.fillText(wrapped[0], drawX + tileW / 2, textY);
                textY += handleFontPx * 1.26;
              }
            });

            drawX += tileW + gapPx;
          });

          drawY += tileH + gapPx;
        });

        drawY = drawY - gapPx + zelleGap;
      }

      // Draw text-only Zelle banner
      if (hasZelleBanner) {
        const zRadius = mm(isHalf ? 2 : 2.5);
        drawRoundedRect(ctx, originX + padX, drawY, contentW, zelleBannerH, zRadius);
        ctx.fillStyle = theme.tileBg;
        ctx.fill();
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = mm(0.45);
        ctx.stroke();

        const zTitlePx = Math.round(mm(isHalf ? 2.7 : 3.7));
        const zHandlePx = Math.round(mm(isHalf ? 2.9 : 4.1));
        const zNotePx = Math.round(mm(isHalf ? 2.1 : 2.8));

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        let zy = drawY + mm(isHalf ? 1.7 : 2.6);
        ctx.fillStyle = model.theme === 'light' ? theme.ink : theme.accent;
        ctx.font = '800 ' + zTitlePx + 'px ' + theme.bodyFont;
        ctx.fillText(model.zelleTextOnly.label, originX + cardW / 2, zy);
        zy += zTitlePx * 1.18;

        ctx.fillStyle = theme.ink;
        ctx.font = '700 ' + zHandlePx + 'px ' + theme.bodyFont;
        ctx.fillText(model.zelleTextOnly.handle, originX + cardW / 2, zy, contentW - mm(6));
        zy += zHandlePx * 1.18;

        ctx.fillStyle = theme.muted;
        ctx.font = '500 ' + zNotePx + 'px ' + theme.bodyFont;
        ctx.fillText(model.zelleTextOnly.note, originX + cardW / 2, zy, contentW - mm(6));
      }

      ctx.restore();
    }

    async function exportPng300Dpi(model) {
      const spec = PAGE_SPECS[model.size];
      const canvas = document.createElement('canvas');
      canvas.width = spec.dpiWidth;
      canvas.height = spec.dpiHeight;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let zelleImage = null;
      const imageTile = model.tiles.find(function (t) { return t.type === 'image'; });
      if (imageTile && imageTile.imageDataUrl) {
        zelleImage = await loadImageFromDataUrl(imageTile.imageDataUrl);
      }

      const pxPerMm = spec.dpiWidth / spec.widthMm;
      const isHalf = model.size === 'half-letter';

      if (isHalf) {
        const halfW = Math.floor(canvas.width / 2);
        await renderSignCardToCanvas(ctx, model, 0, 0, halfW, canvas.height, pxPerMm, true, zelleImage);
        await renderSignCardToCanvas(ctx, model, halfW, 0, canvas.width - halfW, canvas.height, pxPerMm, true, zelleImage);

        // Dashed center cut line
        ctx.save();
        ctx.strokeStyle = '#6b7280';
        ctx.lineWidth = Math.round(pxPerMm * 0.5);
        ctx.setLineDash([Math.round(pxPerMm * 3), Math.round(pxPerMm * 2.5)]);
        ctx.beginPath();
        ctx.moveTo(halfW, 0);
        ctx.lineTo(halfW, canvas.height);
        ctx.stroke();
        ctx.restore();
      } else {
        await renderSignCardToCanvas(ctx, model, 0, 0, canvas.width, canvas.height, pxPerMm, false, zelleImage);
      }

      const slug = model.businessName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'counter-card';
      const filename = slug + '-counter-card-' + model.size + '-300dpi.png';

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            resolve(filename);
            return;
          }
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.setTimeout(function () {
            URL.revokeObjectURL(objectUrl);
          }, 2000);
          resolve(filename);
        }, 'image/png');
      });
    }

    // Form listeners
    function handleFormChange() {
      readStateFromForm();
      syncWifiPasswordState();
      if (state.businessName.trim()) {
        showBusinessNameError = false;
      }
      setFeedback('', false);
      saveState();
      render();
    }

    form.addEventListener('input', handleFormChange);
    form.addEventListener('change', handleFormChange);

    zelleFileInput.addEventListener('change', function () {
      const file = zelleFileInput.files && zelleFileInput.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        setFeedback('Please choose an image file for the Zelle QR code.', false);
        zelleFileInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
          state.zelleQrDataUrl = reader.result;
          syncZelleImageControls();
          saveState();
          render();
          setFeedback('', false);
        }
      };
      reader.onerror = function () {
        setFeedback('Could not read that image file.', false);
      };
      reader.readAsDataURL(file);
    });

    removeZelleImgBtn.addEventListener('click', function () {
      state.zelleQrDataUrl = '';
      zelleFileInput.value = '';
      syncZelleImageControls();
      saveState();
      render();
    });

    btnPrint.addEventListener('click', function () {
      const model = validateBeforeAction();
      if (!model) return;
      window.print();
    });

    btnDownload.addEventListener('click', async function () {
      const model = validateBeforeAction();
      if (!model) return;
      btnDownload.disabled = true;
      setFeedback('Building 300 dpi PNG...', true);
      try {
        const filename = await exportPng300Dpi(model);
        setFeedback('Downloaded ' + filename, true);
      } catch (err) {
        setFeedback('Could not create PNG: ' + (err && err.message ? err.message : 'unknown error'), false);
      } finally {
        btnDownload.disabled = false;
      }
    });

    btnClear.addEventListener('click', function () {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        // Ignore storage errors.
      }
      state = getDefaultState();
      showBusinessNameError = false;
      zelleFileInput.value = '';
      applyStateToForm();
      render();
      setFeedback('Cleared all saved details from this browser.', true);
      saveStatus.textContent = 'Details cleared.';
    });

    // Responsive preview scaling
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(function () {
        updatePreviewScale();
      });
      ro.observe(previewStage);
    }
    window.addEventListener('resize', updatePreviewScale);

    // Register service worker for offline support (skip on file://)
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    ) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {
          // Offline caching unavailable in this context.
        });
      });
    }

    // Initial render
    applyStateToForm();
    render();
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserApp);
    } else {
      initBrowserApp();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      STORAGE_KEY,
      QUIET_ZONE_MODULES,
      PAGE_SPECS,
      THEMES,
      getDefaultState,
      normalizeUsername,
      isValidHttpsUrl,
      escapeWifiField,
      buildWifiPayload,
      formatDisplayUrl,
      getGridLayout,
      buildSignModel,
      createQrMatrix
    };
  }
})();
