// Installing and offline use.
// Ask the phone to keep the saved files even when it runs low on space.
navigator.storage?.persist?.().catch(() => {});

const button = document.getElementById('install');
const how = document.getElementById('how');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null;

// Updates happen on their own. The app looks for a new version when it opens, when someone comes back to it
// and every half hour. The new files are saved in the background, then the page reloads at a quiet moment:
// while the gift is still wrapped, or as soon as the app is left. It never cuts off an open globe.
if ('serviceWorker' in navigator) {
  const worker = navigator.serviceWorker;
  let hadVersion = Boolean(worker.controller);
  let waiting = false;
  const quiet = () => document.hidden || !['opening', 'open'].includes(document.body.dataset.stage);
  const reloadIfQuiet = () => {
    if (!waiting || !quiet()) return;
    waiting = false;
    location.reload();
  };
  worker.addEventListener('controllerchange', () => {
    if (hadVersion) waiting = true; // the very first save is not an update
    hadVersion = true;
    reloadIfQuiet();
  });
  new MutationObserver(reloadIfQuiet).observe(document.body, { attributeFilter: ['data-stage'] });
  addEventListener('load', async () => {
    try {
      const registration = await worker.register('sw.js', { updateViaCache: 'none' });
      const check = () => { if (navigator.onLine) registration.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => {
        reloadIfQuiet();
        if (!document.hidden) check();
      });
      setInterval(check, 30 * 60 * 1000);
    } catch (error) {
      console.error(error);
    }
  });
}

// iPhones have no install prompt, so the button explains the steps there.
if (!installed && isApple) button.hidden = false;
addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  prompt = event;
  button.hidden = false;
});
addEventListener('appinstalled', () => { button.hidden = true; });

button.addEventListener('click', async () => {
  if (!prompt) { how.showModal(); return; }
  prompt.prompt();
  const { outcome } = await prompt.userChoice;
  prompt = null;
  button.hidden = outcome === 'accepted';
});
how.querySelector('button').addEventListener('click', () => how.close());
