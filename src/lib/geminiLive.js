// Real-time bidirectional voice client for Gemini Live API (models/gemini-4-live)

const ACTIVE_CLIENTS = new Set();

function downsampleTo16k(float32Data, inputSampleRate) {
  if (inputSampleRate === 16000) {
    const out = new Int16Array(float32Data.length);
    for (let i = 0; i < float32Data.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Data[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const ratio = inputSampleRate / 16000;
  const newLength = Math.floor(float32Data.length / ratio);
  const result = new Int16Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < newLength) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < float32Data.length; i++) {
      accum += float32Data[i];
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    result[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return result;
}

function int16ToBase64(int16Array) {
  const bytes = new Uint8Array(int16Array.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToFloat32(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  let sumSq = 0;
  for (let i = 0; i < sampleCount; i++) {
    const s = view.getInt16(i * 2, true) / 32768;
    float32[i] = s;
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, sampleCount));
  return { float32, rms };
}

export class GeminiLiveClient {
  static disconnectAll() {
    for (const client of Array.from(ACTIVE_CLIENTS)) {
      client.disconnect();
    }
    ACTIVE_CLIENTS.clear();
  }

  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.ws = null;
    this.stream = null;
    this.inputCtx = null;
    this.outputCtx = null;
    this.processor = null;
    this.source = null;
    this.nextPlayTime = 0;
    this.activeSources = new Set();
    this.isReady = false;
    this.userTranscript = '';
    this.tutorTranscript = '';
    this.speakingTimeout = null;
    this.closedIntentionally = false;
    this.cleanedUp = false;
  }

  async connect({
    apiKey,
    token,
    apiVersion = 'v1beta',
    model = 'models/gemini-4-live',
    voiceName = 'Aoede',
    systemInstruction,
    lockedSetup = null,
    initialState = 'connecting',
  }) {
    // Guarantee no previous zombie client or AudioContext can overlap
    GeminiLiveClient.disconnectAll();
    ACTIVE_CLIENTS.add(this);

    this.closedIntentionally = false;
    this.cleanedUp = false;
    this.isReady = false;
    this.userTranscript = '';
    this.tutorTranscript = '';

    this.callbacks.onStateChange?.(initialState);

    // Request mic first so browser permission prompt appears immediately
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    if (this.closedIntentionally) {
      for (const track of stream.getTracks()) track.stop();
      this.cleanup();
      return;
    }
    this.stream = stream;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.inputCtx = new AudioCtx();
    this.outputCtx = new AudioCtx({ sampleRate: 24000 });
    await this.inputCtx.resume();
    await this.outputCtx.resume();

    if (this.closedIntentionally) {
      this.cleanup();
      return;
    }

    const wsUrl = token
      ? `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.${apiVersion}.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(token)}`
      : `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;

    await new Promise((resolve, reject) => {
      if (this.closedIntentionally) {
        this.cleanup();
        resolve();
        return;
      }

      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      const timeout = setTimeout(() => {
        if (!this.closedIntentionally) {
          const timeoutErr = new Error('Koneksi ke Gemini Live API timeout.');
          timeoutErr.code = 1006;
          reject(timeoutErr);
        }
        try {
          ws.close();
        } catch {}
      }, 12000);

      ws.onopen = () => {
        if (this.closedIntentionally) {
          clearTimeout(timeout);
          try {
            ws.close();
          } catch {}
          this.cleanup();
          resolve();
          return;
        }
        const setupPayload = lockedSetup || {
          model,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        };
        ws.send(JSON.stringify({ setup: setupPayload }));
      };

      ws.onmessage = async (event) => {
        if (this.closedIntentionally) return;
        try {
          const text = event.data instanceof Blob ? await event.data.text() : event.data;
          if (this.closedIntentionally) return;
          const msg = JSON.parse(text);

          if (msg.setupComplete) {
            clearTimeout(timeout);
            this.isReady = true;
            this.startMicStreaming();
            this.callbacks.onStateChange?.('listening');
            resolve();
            return;
          }

          this.handleServerMessage(msg);
        } catch (err) {
          console.error('[GeminiLive] parse error:', err);
        }
      };

      ws.onerror = () => {
        clearTimeout(timeout);
        if (!this.isReady && !this.closedIntentionally) {
          const wsErr = new Error('Gagal terhubung ke WebSocket Gemini Live API.');
          wsErr.code = 1006;
          reject(wsErr);
        }
      };

      ws.onclose = (ev) => {
        clearTimeout(timeout);
        if (this.closedIntentionally) {
          this.cleanup();
          resolve();
          return;
        }
        const wasReady = this.isReady;
        if (!wasReady) {
          this.cleanup();
          const closeErr = new Error(ev.reason || `Koneksi Live API ditutup (code ${ev.code}).`);
          closeErr.code = ev.code;
          reject(closeErr);
          return;
        }
        if (ev.code !== 1000 && typeof this.callbacks.onUnexpectedClose === 'function') {
          this.cleanup({ emitIdle: false });
          this.callbacks.onUnexpectedClose({
            code: ev.code,
            reason: ev.reason || '',
          });
          return;
        }
        this.cleanup();
        if (ev.code !== 1000) {
          this.callbacks.onError?.(ev.reason || `Sesi Live berakhir (code ${ev.code}).`);
        }
      };
    });
  }

  startMicStreaming() {
    if (this.closedIntentionally || !this.inputCtx || !this.stream) return;

    this.source = this.inputCtx.createMediaStreamSource(this.stream);
    this.processor = this.inputCtx.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      if (this.closedIntentionally || !this.isReady || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return;
      }

      const inputData = e.inputBuffer.getChannelData(0);

      let sumSq = 0;
      for (let i = 0; i < inputData.length; i++) sumSq += inputData[i] * inputData[i];
      const rms = Math.min(1, Math.sqrt(sumSq / inputData.length) * 4.5);
      this.callbacks.onVolume?.({ input: rms });

      const pcm16 = downsampleTo16k(inputData, this.inputCtx.sampleRate);
      const base64 = int16ToBase64(pcm16);

      this.ws.send(
        JSON.stringify({
          realtimeInput: {
            audio: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64,
            },
          },
        })
      );
    };

    const silentGain = this.inputCtx.createGain();
    silentGain.gain.value = 0;
    this.source.connect(this.processor);
    this.processor.connect(silentGain);
    silentGain.connect(this.inputCtx.destination);
  }

  handleServerMessage(msg) {
    if (this.closedIntentionally) return;
    const sc = msg.serverContent;
    if (!sc) return;

    if (sc.interrupted) {
      this.stopPlayback();
      this.callbacks.onStateChange?.('listening');
    }

    if (sc.inputTranscription?.text) {
      this.userTranscript += sc.inputTranscription.text;
      this.callbacks.onUserTranscript?.(this.userTranscript.trim());
    }

    if (sc.outputTranscription?.text) {
      this.tutorTranscript += sc.outputTranscription.text;
      this.callbacks.onTutorTranscript?.(this.tutorTranscript.trim());
    }

    const parts = sc.modelTurn?.parts;
    if (Array.isArray(parts)) {
      for (const part of parts) {
        if (part.inlineData?.data && part.inlineData?.mimeType?.startsWith('audio/pcm')) {
          this.enqueueAudio(part.inlineData.data);
        }
      }
    }

    if (sc.turnComplete) {
      const finishedUser = this.userTranscript.trim();
      const finishedTutor = this.tutorTranscript.trim();
      this.userTranscript = '';
      this.tutorTranscript = '';
      if (finishedUser || finishedTutor) {
        this.callbacks.onTurnComplete?.({ userText: finishedUser, tutorText: finishedTutor });
      }
    }
  }

  enqueueAudio(base64) {
    if (this.closedIntentionally || !this.isReady || !this.outputCtx) return;

    const { float32, rms } = base64ToFloat32(base64);
    const buffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = this.outputCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.outputCtx.destination);

    const now = this.outputCtx.currentTime;
    const startAt = Math.max(now + 0.01, this.nextPlayTime);
    src.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;

    this.activeSources.add(src);
    this.callbacks.onStateChange?.('speaking');
    this.callbacks.onVolume?.({ output: Math.min(1, rms * 3.8) });

    src.onended = () => {
      this.activeSources.delete(src);
      if (this.activeSources.size === 0 && !this.closedIntentionally) {
        clearTimeout(this.speakingTimeout);
        this.speakingTimeout = setTimeout(() => {
          if (this.activeSources.size === 0 && this.isReady && !this.closedIntentionally) {
            this.callbacks.onVolume?.({ output: 0 });
            this.callbacks.onStateChange?.('listening');
          }
        }, 160);
      }
    };
  }

  stopPlayback() {
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {}
    }
    this.activeSources.clear();
    if (this.outputCtx && this.outputCtx.state !== 'closed') {
      this.nextPlayTime = this.outputCtx.currentTime;
    }
    this.callbacks.onVolume?.({ output: 0 });
  }

  disconnect() {
    this.closedIntentionally = true;
    this.cleanup();
  }

  cleanup({ emitIdle = true } = {}) {
    ACTIVE_CLIENTS.delete(this);
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.isReady = false;
    clearTimeout(this.speakingTimeout);
    this.stopPlayback();

    if (this.processor) {
      this.processor.onaudioprocess = null;
      try {
        this.processor.disconnect();
      } catch {}
      this.processor = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {}
      this.source = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    if (this.inputCtx) {
      const ctx = this.inputCtx;
      this.inputCtx = null;
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    }
    if (this.outputCtx) {
      const ctx = this.outputCtx;
      this.outputCtx = null;
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    }
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      try {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      } catch {}
    }

    this.callbacks.onVolume?.({ input: 0, output: 0 });
    if (emitIdle) {
      this.callbacks.onStateChange?.('idle');
    }
  }
}
