# Câmera ASCII

Sua câmera desenhada com caracteres, em tempo real e colorida. Tire fotos e grave GIFs direto no navegador.

**[Abrir a câmera →](https://jvbmc.github.io/camera-ascii/)**

- **Colorida ou monocromática:** cada caractere ganha a cor do ponto da câmera
- **Foto:** salva a imagem em PNG
- **GIF:** grava até 5 segundos e salva um GIF animado
- **Detalhe ajustável:** de 40 a 200 colunas de caracteres
- **Celular primeiro:** layout de app de câmera, com troca entre câmera frontal e traseira
- **Privada:** a imagem é processada no seu aparelho e nunca é enviada a um servidor

## Como funciona

Cada quadro da câmera é reduzido a uma grade pequena. O brilho de cada ponto escolhe um caractere de `' .:-=+*#%@'` (do escuro ao claro), e a cor do ponto pinta esse caractere num `<canvas>`. O GIF é montado no navegador com [gifenc](https://github.com/mattdesl/gifenc), carregado só quando você grava.

## Rodar

Abra o `index.html` no navegador e clique em **Ligar câmera**. Sem instalação e sem build.

## Arquivos

- `index.html`: a página e os controles
- `style.css`: o visual, mobile primeiro
- `script.js`: a câmera, a conversão para ASCII, a foto e o GIF
