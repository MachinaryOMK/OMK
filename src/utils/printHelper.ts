import { PrintSettings } from '../types/print';

export type PrintScope = 'page' | 'modal';

const DYNAMIC_STYLE_ID = 'omk-dynamic-print-style';

export function applyDynamicPrintPageCSS(settings: PrintSettings): void {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(DYNAMIC_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const fontStack =
    settings.fontFamily === 'yekan'
      ? "'Noto Sans Arabic', 'Vazirmatn', Tahoma, sans-serif"
      : "'Vazirmatn', Tahoma, -apple-system, BlinkMacSystemFont, sans-serif";

  styleEl.textContent = `
@media print {
  @page {
    size: ${settings.paperSize} ${settings.orientation};
    margin: ${settings.marginMm}mm;
  }
  #omk-print-root,
  #omk-print-root * {
    font-family: ${fontStack};
  }
  #omk-print-root {
    font-size: ${settings.fontSizePt}pt !important;
  }
}
`;
}

export function buildStandalonePrintHTML(
  title: string,
  bodyHtml: string,
  settings: PrintSettings
): string {
  const fontStack =
    settings.fontFamily === 'yekan'
      ? "'Noto Sans Arabic', 'Vazirmatn', Tahoma, sans-serif"
      : "'Vazirmatn', Tahoma, -apple-system, BlinkMacSystemFont, sans-serif";

  const bwStyle = settings.highContrastBW
    ? `
    .print-sheet * {
      color: #000 !important;
      background-color: transparent !important;
    }
    .print-sheet table th {
      background-color: #e2e8f0 !important;
    }
  `
    : '';

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title.replace(/</g, '&lt;')}</title>
  <style>
    @page {
      size: ${settings.paperSize} ${settings.orientation};
      margin: ${settings.marginMm}mm;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: ${fontStack};
      font-size: ${settings.fontSizePt}pt;
      direction: rtl;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-sheet {
      width: 100%;
      color: #0f172a;
      background: #ffffff;
      padding: 4mm;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0;
      page-break-inside: auto;
    }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; break-inside: avoid; }
    th, td {
      border: 1px solid #94a3b8;
      padding: 5px 8px;
      text-align: right;
      vertical-align: middle;
    }
    th {
      background-color: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }
    .font-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      direction: ltr;
      unicode-bidi: embed;
    }
    .grid { display: grid; gap: 8px; }
    .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .items-center { align-items: center; }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .font-bold, .font-black { font-weight: 700; }
    .border-b-2 { border-bottom: 2px solid #0f172a; }
    .border-t-2 { border-top: 2px solid #0f172a; }
    .rounded, .rounded-lg, .rounded-xl { border-radius: 6px; }
    .p-2 { padding: 6px; }
    .p-3 { padding: 10px; }
    .p-4 { padding: 14px; }
    .mb-1 { margin-bottom: 4px; }
    .mb-2 { margin-bottom: 8px; }
    .mb-3 { margin-bottom: 12px; }
    .mt-2 { margin-top: 8px; }
    .mt-4 { margin-top: 14px; }
    .pb-2 { padding-bottom: 8px; }
    .pb-3 { padding-bottom: 12px; }
    .pt-4 { padding-top: 14px; }
    .pt-6 { padding-top: 20px; }
    .space-y-3 > * + * { margin-top: 10px; }
    .space-y-4 > * + * { margin-top: 14px; }
    .bg-slate-50 { background: #f8fafc; }
    .bg-slate-100 { background: #f1f5f9; }
    .bg-slate-200 { background: #e2e8f0; }
    .border { border: 1px solid #cbd5e1; }
    .border-dashed { border-style: dashed; }
    .text-slate-500, .text-slate-600 { color: #475569; }
    .print-hidden, .print\\:hidden { display: none !important; }
    ${bwStyle}
  </style>
</head>
<body>
  <div class="print-sheet">
    ${bodyHtml}
  </div>
</body>
</html>`;
}

export function printViaHiddenIframe(fullHtml: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(false);
      return;
    }

    const existing = document.getElementById('omk-hidden-print-iframe');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'omk-hidden-print-iframe';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.border = '0';
    iframe.style.pointerEvents = 'none';

    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      resolve(false);
      return;
    }

    doc.open();
    doc.write(fullHtml);
    doc.close();

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      setTimeout(() => {
        iframe.remove();
      }, 1500);
      resolve(ok);
    };

    setTimeout(() => {
      try {
        const win = iframe.contentWindow;
        if (!win) {
          finish(false);
          return;
        }
        win.focus();
        win.print();
        finish(true);
      } catch {
        finish(false);
      }
    }, 180);
  });
}

export const triggerPrint = (scope: PrintScope = 'page'): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const cleanup = () => {
    document.body.classList.remove('printing-modal');
    document.body.classList.remove('printing-portal');
    window.removeEventListener('afterprint', cleanup);
  };

  if (scope === 'modal') {
    document.body.classList.add('printing-modal');
    window.addEventListener('afterprint', cleanup);
  } else {
    document.body.classList.remove('printing-modal');
  }

  requestAnimationFrame(() => {
    setTimeout(() => {
      try {
        window.print();
      } catch {
        // Ignore restricted iframe errors
      }
      if (scope === 'modal') {
        setTimeout(cleanup, 1500);
      }
    }, 60);
  });
};
