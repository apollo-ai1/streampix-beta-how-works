# 03 — Lições Aprendidas (Engenharia Real no StreamPix)

Resumo técnico das principais descobertas, armadilhas e decisões arquiteturais aprendidas ao longo de dezenas de ciclos de desenvolvimento, testes em produção e auditorias reais.

---

## 1. Corrida Paralela de Modelos LLM (`Promise.any`) vs Cascata Sequencial
- **Problema:** consultar modelos de IA em série com timeouts longos gerava erros `HTTP 502/503` em picos de latência ou cota.
- **Aprendizado:** agrupar modelos válidos em **ondas paralelas (`raceModelWave`)** com `AbortController` cancelando os perdedores derrubou a taxa de erro e reduziu a latência. Além disso, nunca colocar modelos descontinuados ou timeouts curtos demais (`3.6s`) na Onda 1 sem fallback quente.

## 2. Latência de Voz na Call AI (`<= 3s`) vs Qualidade de Transcrição
- **Problema:** no modo rápido, pular a transcrição neural `/api/ai-transcribe` quando o navegador tinha apenas `interimTranscript` (texto parcial) fazia a IA entender frases pela metade; e cortar em `340ms` de silêncio picotava pausas naturais.
- **Aprendizado:** só pular a transcrição no servidor quando `SpeechRecognition` já entregou **`isFinal` estável**, calibrar a espera para **`440–490ms`** (`< 0.5s` sem cortar sílabas) e isolar instâncias de `SpeechRecognition` ao usar comandos verbais durante a fala (`"Cala boca"` / `"StreamPix, pare"`).

## 3. Failover de TTS Sem Quedas e Sem Vazamento de Prompt
- **Problema:** quando a cota do ElevenLabs esgotou, o áudio ficou mudo; e quando enviamos instruções em prosa para modelos TTS do Google, o modelo leu as instruções em voz alta.
- **Aprendizado:** construir um *circuit breaker* por provedor/modelo + sanitizador que remove qualquer meta-instrução antes de sintetizar o áudio, mantendo o motor `eleven_flash_v2_5` direto para respostas rápidas.

## 4. Firefox Anti-Fingerprinting Quebra Biometria Agressiva de Mouse
- **Problema:** no computador (especialmente Firefox com `privacy.resistFingerprinting`), `performance.now()` é arredondado para múltiplos de 20–100ms, gerando falsos `teleportCount` e `straightRatio` altos que barravam humanos mesmo acertando 100% do CAPTCHA.
- **Aprendizado:** quando o usuário acerta o desafio visual assinado por HMAC, **nunca bloquear por heurística frágil de trajetória**; bloquear apenas por sinais inequívocos (`honeypot`, `webdriver`, tempo fisicamente impossível `< 180ms`) e usar a telemetria apenas para auditoria/ML.

## 5. YouTube Live Chat Exige YouTube Data API v3 Como Primário
- **Problema:** scraping HTML/InnerTube frequentemente retornava `messages: []` na primeira chamada do chat ao vivo.
- **Aprendizado:** usar `videos?part=liveStreamingDetails` (`activeLiveChatId`) + `liveChat/messages?part=snippet,authorDetails` via **YouTube Data API v3** como Camada 1 (mantendo InnerTube como fallback), propagando `liveChatId` e `nextPageToken` no polling da Call AI.

## 6. Segurança e Transparência em Produto Financeiro
- **HTTP 404 real:** rotas `/@canal-inexistente` precisam devolver **status HTTP 404 de verdade** (no Node, Worker e PHP) e **jamais** exibir formulário de doação para um handle inexistente.
- **Nunca sobrescrever configurações em erro:** se a Tela de Doações falhar ao carregar da API, bloquear inputs e botão Salvar imediatamente para não sobrescrever dados reais com defaults.
- **Fonte única de verdade (`product-truth.js`):** centralizar taxas, SLA (`até 1 dia útil`), data de lançamento (`25/12/2026`) e `TODO_DONO` evita que Landing, Termos, Painel e IA se contradigam.
- **Segurança de mídia e segredos:** nunca interpolar URLs ou nomes de arquivos em comandos shell (`exec`); usar `spawn` com argumentos em array, validação estrita de UUID/regex e manter 100% das chaves em variáveis de ambiente fora do Git.
