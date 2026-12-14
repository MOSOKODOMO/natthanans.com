"use strict";

// Original 8-bar nocturne for the ride. Schedule from the audio clock so
// the tempo is independent of frame rate, display changes and scrolling.
(() => {
  const button = document.querySelector("#sound");
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) { button.hidden = true; return; }
  const beat = 60/72;
  const score = [
    [[38,50,57,61,64], [69, null,76,73, null,69,null,66]],
    [[35,47,54,57,62], [null,66,69,null, 73,null,null,null]],
    [[31,43,54,59,62], [71,null,null,69, 66,null,62,null]],
    [[33,45,52,59,62], [64,null,69,null, null,71,null,null]],
    [[38,50,57,61,66], [73,null,76,null, 81,null,null,76]],
    [[30,42,49,57,61], [null,73,null,69, 64,null,66,null]],
    [[31,43,50,59,62], [67,null,71,74, null,null,69,null]],
    [[33,45,52,59,61], [null,64,71,null, 69,null,null,null]]
  ];
  let ctx, bus, tone, output, tick, suspendTimer;
  let enabled = false, tunnel = 0, cursor = 0, nextBeat = 0;

  function setup() {
    ctx = new AudioEngine();
    bus = ctx.createGain();
    tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.Q.value = .25;
    output = ctx.createGain();
    output.gain.value = 0;
    bus.connect(tone).connect(output).connect(ctx.destination);
    // A filtered stereo echo keeps the low end of the piano clear.
    for (const pan of [-.52,.52]) {
      const delay = ctx.createDelay(1);
      delay.delayTime.value = (pan < 0 ? .75 : .50) * beat;
      const echo = ctx.createGain();
      echo.gain.value = .18;
      const cut = ctx.createBiquadFilter();
      cut.type = "highpass";
      cut.frequency.value = 365;
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      bus.connect(cut).connect(delay).connect(echo).connect(side).connect(tone);
      echo.connect(delay);
    }
    nextBeat = ctx.currentTime + .07;
  }

  function voice(midi, when, level, attack, length, pan, overtone = 1) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const spatial = ctx.createStereoPanner();
    spatial.pan.value = pan;
    osc.frequency.value = 440 * Math.pow(2,(midi - 69)/12) * overtone;
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level,when+attack);
    gain.gain.exponentialRampToValueAtTime(.00008,when+length);
    osc.connect(gain).connect(spatial).connect(bus);
    osc.start(when);
    osc.stop(when + length + .02);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); spatial.disconnect(); };
  }

  function schedule() {
    if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + .04;
    while (nextBeat < ctx.currentTime + .33) {
      const half = cursor % 8;
      const [chord,notes] = score[Math.floor(cursor/8)%score.length];
      if (half === 0) {
        chord.forEach((n,i) => {
          const pan = i === 0 ? 0 : (i%2 ? -.25 : .25);
          voice(n,nextBeat+i*.032,i === 0 ? .16 : .064,i===0 ? .16 : .63,6.5,pan);
          if (i > 0) voice(n,nextBeat+i*.036,.032,.8,5.4,-pan,1.0028);
        });
      }
      const note = notes[half];
      if (note) {
        const accent = half%2 ? .105 : .14;
        const pan = (note-69)*.028;
        voice(note,nextBeat,accent,.012,2.85,pan);
        voice(note,nextBeat,.032,.008,1.17,-pan,2.002);
        voice(note,nextBeat,.013,.007,.47,pan,3.99);
      }
      nextBeat += beat/2;
      cursor = (cursor+1) % (score.length*8);
    }
  }

  function mix() {
    if (!ctx || !enabled) return;
    tone.frequency.setTargetAtTime(3700 - tunnel*3040,ctx.currentTime,.15);
    output.gain.setTargetAtTime(.43 - tunnel*.23,ctx.currentTime,.12);
  }
  let visible = true;
  async function sync() {
    clearInterval(tick);
    clearTimeout(suspendTimer);
    const label = enabled ? "Mute music" : "Play music";
    button.setAttribute("aria-pressed",String(enabled));
    button.setAttribute("aria-label",label);
    button.title = label;
    if (enabled && visible && !document.hidden) {
      if (!ctx) setup();
      await ctx.resume();
      if (!enabled || !visible || document.hidden) return;
      mix();
      schedule();
      tick = setInterval(schedule,120);
    } else if (ctx) {
      output.gain.setTargetAtTime(0,ctx.currentTime,.037);
      suspendTimer = setTimeout(() => { if (!enabled || !visible || document.hidden) ctx.suspend(); },240);
    }
  }
  button.addEventListener("click", () => {
    enabled = !enabled;
    sync().catch(() => {
      enabled = false;
      button.setAttribute("aria-pressed","false");
      button.title = "Music unavailable in this browser";
      button.setAttribute("aria-label",button.title);
    });
  });
  document.addEventListener("visibilitychange",sync);
  window.stationAudio = { setVisible(value) {
    visible = value;
    if (enabled) sync();
  }, setTunnel(value) {
    if (tunnel === value) return;
    tunnel = value;
    mix();
  } };
})();
