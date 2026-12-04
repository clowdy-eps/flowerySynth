"use strict";

const transport = document.querySelector('#transport');
const phaseLabel = document.querySelector('#phase');
const barLabel = document.querySelector('#bar');
const progress = document.querySelector('#progress');
let playback = null;
let positionFrame;

document.querySelector('#preview-details').textContent = `${TEMPO} BPM · ${LOOP_BARS} тактов · цикл повторяется`;
barLabel.textContent = `— / ${LOOP_BARS}`;
progress.max = LOOP_BARS;

function showPosition(session) {
  if (playback !== session) return;
  const loopPosition = session.positionInBars;
  const currentBar = Math.min(LOOP_BARS - 1, Math.floor(loopPosition));
  const phase = PHASE_BY_BAR[currentBar].name;
  if (phaseLabel.textContent !== phase) phaseLabel.textContent = phase;
  const barText = `${currentBar + 1} / ${LOOP_BARS}`;
  if (barLabel.textContent !== barText) barLabel.textContent = barText;
  progress.value = loopPosition;
  positionFrame = requestAnimationFrame(() => showPosition(session));
}

async function startPlayback() {
  let session;
  transport.disabled = true;
  try {
    session = new GardenPlayback();
    await session.play();
    playback = session;
    showPosition(session);
    transport.textContent = 'Остановить';
  } catch (error) {
    if (session) void session.close().catch(console.error);
    phaseLabel.textContent = 'Не удалось запустить звук. Попробуй ещё раз.';
    console.error(error);
  } finally {
    transport.disabled = false;
  }
}

function stopPlayback() {
  const session = playback;
  playback = null;
  cancelAnimationFrame(positionFrame);
  void session.close().catch(console.error);

  transport.textContent = 'Запустить';
  phaseLabel.textContent = 'Готово к запуску';
  barLabel.textContent = `— / ${LOOP_BARS}`;
  progress.value = 0;
}

transport.addEventListener('click', () => {
  if (playback) stopPlayback();
  else void startPlayback();
});
