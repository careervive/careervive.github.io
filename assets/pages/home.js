/*
 * The home page's own scenes.
 *   1. The opening: every point of light starts inside the "Job title" box, then the box opens and they settle
 *      into Aneal's portrait. It runs once. With less movement asked for, or scripts off, the photo is simply there.
 *   2. "The shift": the job-title box opens into the six things the future market hires you for, then the line
 *      from the old market to the future one is drawn.
 */
document.addEventListener('DOMContentLoaded', () => {
  const CV = window.CV; if (!CV) return;
  const { $, $$, clamp } = CV;

  const jbox = $('#jbox'), open = () => { if (jbox) jbox.classList.add('open'); };
  CV.opening({ box: $('#cutw'), img: $('#me0'), canvas: $('#hc'), from: jbox, inside: true, hold: 650, start: open, done: open });

  const shift = $('#shift'), frame = $('#shiftv');
  if (CV.FX && shift && frame) {
    const pills = $$('.hires li', frame), at = [[-.25, -.30], [.25, -.30], [-.25, -.08], [.25, -.08], [-.25, .14], [.25, .14]];
    let w = frame.clientWidth, h = frame.clientHeight;
    addEventListener('resize', () => { w = frame.clientWidth; h = frame.clientHeight; });
    CV.pinHook(shift, p => {
      const b = clamp((p - 1 / 3) / .2), c = clamp((p - 2 / 3) / .22);
      frame.style.setProperty('--b', b.toFixed(3)); frame.style.setProperty('--c', c.toFixed(3));
      pills.forEach((el, k) => { const e = 1 - Math.pow(1 - clamp(b * 1.3 - k * .06), 3); el.style.transform = 'translate(' + (at[k][0] * w * e) + 'px,' + (at[k][1] * h * e) + 'px) scale(' + (.8 + .2 * e) + ')'; el.style.opacity = e; });
    });
    CV.req();
  }
});
