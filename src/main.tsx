import {createRoot} from 'react-dom/client';
import '@fontsource-variable/vazirmatn/wght.css';
import '@fontsource-variable/noto-sans-arabic/wght.css';
import App from './App.tsx';
import './index.css';

const canRegisterServiceWorker =
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.location.protocol !== 'file:' &&
  !('electronAPI' in window);

if (canRegisterServiceWorker) {
  import('virtual:pwa-register')
    .then(({registerSW}) => {
      registerSW({
        immediate: true,
        onOfflineReady() {
          window.dispatchEvent(new CustomEvent('omk:sw-offline-ready'));
        },
        onNeedRefresh() {
          window.dispatchEvent(new CustomEvent('omk:sw-need-refresh'));
        },
        onRegisteredSW(_swUrl, registration) {
          window.dispatchEvent(new CustomEvent('omk:sw-registered'));
          if (registration) {
            registration.update().catch(() => {});
          }
        },
      });
    })
    .catch(() => {
      // Skipped automatically in Electron desktop bundles where virtual:pwa-register is disabled
    });
}

createRoot(document.getElementById('root')!).render(<App />);
