// Do mais escuro ao mais claro.
const CHARS = ' .:-=+*#%@';
const FONTE = 'ui-monospace, Consolas, monospace';

function charDoBrilho(brilho) {
  return CHARS[Math.min(CHARS.length - 1, Math.floor(brilho / 256 * CHARS.length))];
}
console.assert(charDoBrilho(0) === ' ' && charDoBrilho(255) === '@' && charDoBrilho(128) === '+', 'mapa de brilho');

const video = document.getElementById('video');
const amostra = document.getElementById('amostra');
const actx = amostra.getContext('2d', { willReadFrequently: true });
const tela = document.getElementById('tela');
const tctx = tela.getContext('2d');
const colunas = document.getElementById('colunas');
const cor = document.getElementById('cor');
const erro = document.getElementById('erro');

function desenhar() {
  const cols = +colunas.value;
  // Caractere monoespaçado tem ~metade da largura da altura, então metade das linhas.
  const rows = Math.round(cols * video.videoHeight / video.videoWidth * 0.5);
  amostra.width = cols;
  amostra.height = rows;
  actx.drawImage(video, 0, 0, cols, rows);
  const px = actx.getImageData(0, 0, cols, rows).data;

  // Tamanho da fonte para a imagem caber na janela.
  tctx.font = `100px ${FONTE}`;
  const proporcao = tctx.measureText('M').width / 100;
  const fs = Math.min(innerWidth / (cols * proporcao), innerHeight / rows);
  const cw = fs * proporcao;
  const w = Math.ceil(cols * cw), h = Math.ceil(rows * fs), dpr = devicePixelRatio;
  if (tela.width !== w * dpr || tela.height !== h * dpr) {
    tela.width = w * dpr;
    tela.height = h * dpr;
    tela.style.width = w + 'px';
    tela.style.height = h + 'px';
  }
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  tctx.fillStyle = '#000';
  tctx.fillRect(0, 0, w, h);
  tctx.font = `${fs}px ${FONTE}`;
  tctx.textBaseline = 'top';
  tctx.fillStyle = '#e8e8e8';

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + (cols - 1 - x)) * 4; // espelhado, como um espelho de verdade
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const c = charDoBrilho(0.299 * r + 0.587 * g + 0.114 * b);
      if (c === ' ') continue;
      if (cor.checked) tctx.fillStyle = `rgb(${r},${g},${b})`;
      tctx.fillText(c, x * cw, y * fs);
    }
  }
  requestAnimationFrame(desenhar);
}

document.getElementById('iniciar').addEventListener('click', async (e) => {
  erro.textContent = '';
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
    await video.play();
    e.target.hidden = true;
    desenhar();
  } catch (err) {
    erro.textContent = err.name === 'NotAllowedError'
      ? 'Permita o acesso à câmera para continuar.'
      : 'Não foi possível abrir a câmera: ' + err.message;
  }
});
