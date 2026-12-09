let audio;
let wakeLock;
let wakeRequested = false;

export function unlockSound() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {
    // Sound is optional on devices with restricted audio.
  }
}

export function timeUp() {
  try {
    navigator.vibrate?.([140, 70, 140]);
    if (audio?.state !== 'running') return;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const now = audio.currentTime;
    oscillator.frequency.value = 740;
    volume.gain.setValueAtTime(0.17, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    oscillator.connect(volume);
    volume.connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.3);
  } catch {
    // Scoring continues without feedback.
  }
}

let keepAwake = false;

export function manageWakeLock(active) {
  keepAwake = active;
  if (!keepAwake || document.hidden) {
    wakeLock?.release().catch(() => {});
    return;
  }
  if (wakeRequested || (wakeLock && !wakeLock.released) || !navigator.wakeLock) return;

  wakeRequested = true;
  navigator.wakeLock.request('screen').then(lock => {
    if (keepAwake && !document.hidden) wakeLock = lock;
    else return lock.release();
  }).catch(() => {}).finally(() => { wakeRequested = false; });
}
