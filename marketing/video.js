// Page-side helpers the recorder (video.mjs) calls.
const stage = document.getElementById('stage');
window.V = {
  load: (url) => {
    document.getElementById('game').src = url;
  },
  open: () => document.getElementById('open').classList.add('out'),
  /** A jolt, for the moment the chest comes up. */
  hit: () => {
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
  },
  close: () => document.getElementById('close').classList.add('in'),
};
