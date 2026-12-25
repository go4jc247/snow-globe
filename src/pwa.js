// Installing and offline use.
const button = document.getElementById('install');
const how = document.getElementById('how');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null;

if ('serviceWorker' in navigator) {
  // A new version was saved in the background: show it now, unless the gift is already open.
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!['opening', 'open'].includes(document.body.dataset.stage)) location.reload();
    }, { once: true });
  }
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.error));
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
