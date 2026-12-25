# Protocolo Aurora

Jogo fictício de aventura cyberpunk, em português, para Linux Mint.

Você joga como **Íris**, mensageira da chuva neon em **Neo-Recife, 2087**. A corporação fictícia **Helix Aurora** escondeu um fragmento de memória dentro de uma simulação. O jogo é feito de história, terminais e enigmas. Ele **não** é ferramenta de segurança e **não** acessa sistemas reais.

## O que você precisa

- Linux Mint (ou outro Linux com navegador)
- Python 3, que já vem no Mint
- Um navegador, como Firefox ou Chromium
- Não precisa de `sudo`
- Não precisa instalar pacotes extras

## Como instalar

1. Extraia o arquivo `protocolo-aurora.zip`.
2. Abra um terminal na pasta extraída `protocolo-aurora`.

Se o arquivo `iniciar.sh` não estiver executável:

```bash
chmod +x iniciar.sh
```

## Como iniciar

```bash
./iniciar.sh
```

O script sobe um servidor local e abre o jogo no navegador padrão. Deixe o terminal aberto enquanto joga. Para encerrar, volte ao terminal e pressione `Ctrl+C`.

Se o navegador não abrir sozinho, copie o endereço mostrado no terminal, algo como:

```text
http://127.0.0.1:8765/
```

Para só subir o servidor, sem abrir o navegador:

```bash
./iniciar.sh --sem-navegador
```

## Como ouvir o som

O jogo traz trilha e efeitos originais, gerados para esta aventura.

1. Inicie com `./iniciar.sh`.
2. Clique em **Iniciar**. Esse clique libera o áudio no navegador.
3. Confira se o botão no canto superior diz **SOM: LIGADO**.
4. Se estiver mudo, clique em **SOM: MUDO** para ligar de novo.
5. Confira também o volume do sistema e se a aba do navegador não está silenciada.

A trilha toca no menu. A chuva continua nas missões. Acertos, erros e o final têm efeitos próprios.

## O que o jogador faz

1. Lê o chamado de Caju e entra no apartamento de Íris.
2. **Missão 1 — Mercado da Madalena:** ajusta os canais alfa, beta e gama até o sinal-alvo (4, 7 e 2).
3. **Missão 2 — Porto Digital:** segue o bilhete pelos nós **Mercado → Ponte → Farol → Saída**.
4. **Missão 3 — Torre Helix:** decifra `DXURUD` voltando três letras no alfabeto e digita **AURORA**.
5. **Missão 4 — Núcleo:** observa a sequência de pulsos, repete a ordem e escolhe o destino do fragmento.
6. Chega à tela **Missão completa**. Há dois finais, os dois encerram a aventura.

O progresso fica salvo no navegador. No menu, use **Continuar** para retomar.

## Controles

- Mouse: botões, nós, canais e pulsos
- Teclado: `Enter` confirma a cifra da torre
- Botão **SOM**: liga ou desliga o áudio

## Arquivos

- `iniciar.sh` — comando de partida
- `index.html`, `css/`, `js/` — o jogo
- `assets/audio/` — sons originais
- `tools/gerar_audio.py` — recria os sons, se quiser

## Aviso

Toda “invasão” desta história acontece só dentro da simulação fictícia do jogo. Os enigmas são quebra-cabeças: sintonizar sinais, seguir um mapa, decifrar uma palavra e repetir uma sequência. Não há exploits, senhas reais, malware nem instruções para atacar computadores.
