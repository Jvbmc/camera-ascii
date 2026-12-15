// Do mais escuro ao mais claro.
const CHARS = ' .:-=+*#%@';
const FONTE = 'ui-monospace, Consolas, monospace';
const GIFENC = 'https://unpkg.com/gifenc@1.0.3/dist/gifenc.esm.js';
const GIF_LARGURA = 480, GIF_FPS = 10, GIF_MAX_SEGUNDOS = 5;

function charDoBrilho(brilho) {
  return CHARS[Math.min(CHARS.length - 1, Math.floor(brilho / 256 * CHARS.length))];
}
console.assert(charDoBrilho(0) === ' ' && charDoBrilho(255) === '@' && charDoBrilho(128) === '+', 'mapa de brilho');

const $ = (id) => document.getElementById(id);
const video = $('video'), palco = $('palco'), tela = $('tela'), colunas = $('colunas'), cor = $('cor');
const btnFoto = $('foto'), btnGif = $('gif'), btnTrocar = $('trocar');
const actx = $('amostra').getContext('2d', { willReadFrequently: true });
const qctx = $('quadro').getContext('2d', { willReadFrequently: true });
const tctx = tela.getContext('2d');

// Menos colunas em telas pequenas: fica legível e leve no celular.
colunas.value = Math.min(120, Math.round(innerWidth / 5));

let frente = true;   // câmera frontal: espelha a imagem
let gravacao = null; // { quadros, w, h, inicio, ultimo, lib } enquanto grava o GIF
let timerStatus;

function avisar(texto, ms) {
  clearTimeout(timerStatus);
  $('status').textContent = texto;
  if (ms) timerStatus = setTimeout(() => ($('status').textContent = ''), ms);
}

function baixar(blob, ext) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `camera-ascii-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function desenhar() {
  requestAnimationFrame(desenhar);
  if (!video.videoWidth) return;

  const cols = +colunas.value;
  // Caractere monoespaçado tem ~metade da largura da altura, então metade das linhas.
  const rows = Math.round(cols * video.videoHeight / video.videoWidth * 0.5);
  actx.canvas.width = cols;
  actx.canvas.height = rows;
  actx.drawImage(video, 0, 0, cols, rows);
  const px = actx.getImageData(0, 0, cols, rows).data;

  // Tamanho da fonte para a imagem caber no palco.
  tctx.font = `100px ${FONTE}`;
  const proporcao = tctx.measureText('M').width / 100;
  const fs = Math.min(palco.clientWidth / (cols * proporcao), palco.clientHeight / rows);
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
      const i = (y * cols + (frente ? cols - 1 - x : x)) * 4;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const c = charDoBrilho(0.299 * r + 0.587 * g + 0.114 * b);
      if (c === ' ') continue;
      if (cor.checked) tctx.fillStyle = `rgb(${r},${g},${b})`;
      tctx.fillText(c, x * cw, y * fs);
    }
  }

  if (gravacao) capturarQuadro();
}

// ---------- Câmera ----------

async function ligarCamera() {
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: frente ? 'user' : 'environment' },
    audio: false,
  });
  await video.play();
}

$('iniciar').addEventListener('click', async () => {
  $('erro').textContent = '';
  try {
    await ligarCamera();
  } catch (err) {
    $('erro').textContent =
      err.name === 'NotAllowedError' ? 'Permita o acesso à câmera para continuar.' :
      err.name === 'NotFoundError' ? 'Nenhuma câmera encontrada neste aparelho.' :
      'Não foi possível abrir a câmera: ' + err.message;
    return;
  }
  $('inicio').hidden = true;
  btnFoto.disabled = btnGif.disabled = false;
  const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  btnTrocar.hidden = cameras.length < 2;
  desenhar();
});

btnTrocar.addEventListener('click', async () => {
  frente = !frente;
  try {
    await ligarCamera();
  } catch {
    frente = !frente;
    avisar('Não foi possível trocar de câmera.', 2500);
    await ligarCamera().catch(() => {});
  }
});

// ---------- Foto ----------

btnFoto.addEventListener('click', () => {
  tela.toBlob((blob) => baixar(blob, 'png'));
  const flash = $('flash');
  flash.classList.remove('ativo');
  void flash.offsetWidth; // reinicia a animação em cliques seguidos
  flash.classList.add('ativo');
  avisar('Foto salva', 1500);
});

// ---------- GIF ----------

function capturarQuadro() {
  const agora = performance.now();
  if (agora - gravacao.ultimo >= 1000 / GIF_FPS) {
    gravacao.ultimo = agora;
    // Tamanho fixo no início da gravação: mexer no detalhe no meio não quebra o GIF.
    qctx.drawImage(tela, 0, 0, gravacao.w, gravacao.h);
    gravacao.quadros.push(qctx.getImageData(0, 0, gravacao.w, gravacao.h).data);
  }
  const s = (agora - gravacao.inicio) / 1000;
  avisar(`● Gravando ${s.toFixed(1)}s de ${GIF_MAX_SEGUNDOS}s`);
  if (s >= GIF_MAX_SEGUNDOS) pararGif();
}

function comecarGif() {
  const escala = Math.min(1, GIF_LARGURA / tela.clientWidth);
  const w = Math.round(tela.clientWidth * escala), h = Math.round(tela.clientHeight * escala);
  qctx.canvas.width = w;
  qctx.canvas.height = h;
  gravacao = { quadros: [], w, h, inicio: performance.now(), ultimo: -Infinity, lib: import(GIFENC) };
  gravacao.lib.catch(() => {}); // o erro é tratado em pararGif
  btnGif.setAttribute('aria-pressed', 'true');
  btnGif.setAttribute('aria-label', 'Parar gravação');
}

async function pararGif() {
  const { quadros, w, h, lib } = gravacao;
  gravacao = null;
  btnGif.setAttribute('aria-pressed', 'false');
  btnGif.setAttribute('aria-label', 'Gravar GIF');
  btnGif.disabled = true;
  avisar('Gerando GIF…');
  try {
    const { GIFEncoder, quantize, applyPalette } = await lib;
    const gif = GIFEncoder();
    for (const data of quadros) {
      const paleta = quantize(data, 256);
      gif.writeFrame(applyPalette(data, paleta), w, h, { palette: paleta, delay: 1000 / GIF_FPS });
      await new Promise((r) => setTimeout(r)); // deixa a tela respirar entre quadros
    }
    gif.finish();
    baixar(new Blob([gif.bytes()], { type: 'image/gif' }), 'gif');
    avisar('GIF salvo', 1500);
  } catch {
    avisar('Não foi possível gerar o GIF. Verifique a internet.', 3000);
  } finally {
    btnGif.disabled = false;
  }
}

btnGif.addEventListener('click', () => (gravacao ? pararGif() : comecarGif()));

// ?auto: liga sem esperar o clique (usado quando a câmera vem embutida em outra página).
if (new URLSearchParams(location.search).has('auto')) $('iniciar').click();
