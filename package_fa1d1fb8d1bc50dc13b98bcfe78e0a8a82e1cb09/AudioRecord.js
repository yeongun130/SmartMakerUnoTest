// TopControl/WasmScripts/AudioRecord.js
// 261201 : ljw [음성녹음] - SmartAudioofAtom의 RecordViewer(WASM)가 쓰는 브라우저 마이크 녹음.
// 원본(NAudio WaveInEvent)처럼 16bit PCM 모노 WAV를 만든다. 샘플레이트는 속성의 녹음 품질(8000/16000/44100Hz)을 따른다.
// 마이크는 getUserMedia(Web Audio)로 받고, 브라우저 샘플레이트로 들어오는 소리를 목표 샘플레이트로 줄여(구간 평균) 모은다.
// Uno.Wasm.Bootstrap이 EmbeddedResource로 등록된 WasmScripts\*.js를 빌드시 자동으로 페이지에 로드함(MediaBlobInterop.js와 동일 컨벤션).

// 시작 결과 코드(C# WasmAudioRecorder.StartAsync가 받는다)
//   0 : 녹음 시작, 1 : 마이크 없음, 2 : 마이크 사용 거부, 3 : 브라우저 미지원, 4 : 실패, 5 : 시작을 기다리는 사이 취소/중지됨
const SM_REC_OK = 0;
const SM_REC_NO_DEVICE = 1;
const SM_REC_DENIED = 2;
const SM_REC_UNSUPPORTED = 3;
const SM_REC_ERROR = 4;
const SM_REC_CANCELED = 5;

// 파형 표시용으로 남겨 두는 최근 샘플 수(원본 numtodisplay 2205와 같은 크기대)와 녹음 데이터를 쌓는 블록 크기
const SM_REC_WAVE_SAMPLES = 4410;
const SM_REC_BLOCK_SAMPLES = 32768;

// AudioWorklet 처리기. 입력 소리를 그대로 메인 스레드로 보낸다(출력은 비워 두어 스피커로는 아무것도 나가지 않는다).
const SM_REC_WORKLET_CODE =
    "class SmRecProcessor extends AudioWorkletProcessor {" +
    "  process(inputs) {" +
    "    const channel = inputs[0] && inputs[0][0];" +
    "    if (channel) { const copy = channel.slice(0); this.port.postMessage(copy, [copy.buffer]); }" +
    "    return true;" +
    "  }" +
    "}" +
    "registerProcessor('sm-rec-processor', SmRecProcessor);";

let smRec_session = null;
let smRec_generation = 0;

function smRec_release(s) {
    if (!s) {
        return;
    }

    if (smRec_session === s) {
        smRec_session = null;
    }

    try {
        if (s.node) {
            s.node.onaudioprocess = null;
            if (s.node.port) {
                s.node.port.onmessage = null;
            }
            s.node.disconnect();
        }
    } catch (e) { }

    try { if (s.source) { s.source.disconnect(); } } catch (e) { }
    try { if (s.stream) { s.stream.getTracks().forEach(function (track) { track.stop(); }); } } catch (e) { }
    try { if (s.context) { s.context.close(); } } catch (e) { }
    try { if (s.workletUrl) { URL.revokeObjectURL(s.workletUrl); } } catch (e) { }
}

// 들어온 소리(-1~1 실수)를 목표 샘플레이트의 16bit 정수로 줄여 쌓는다.
function smRec_push(s, input) {
    for (let i = 0; i < input.length; i++) {
        s.sum += input[i];
        s.count++;
        s.pos += 1;

        if (s.pos >= s.ratio) {
            s.pos -= s.ratio;

            let value = s.sum / s.count;
            s.sum = 0;
            s.count = 0;

            value = value < -1 ? -1 : (value > 1 ? 1 : value);
            const sample = value < 0 ? Math.round(value * 32768) : Math.round(value * 32767);

            if (s.blockLen === s.block.length) {
                s.blocks.push(s.block);
                s.block = new Int16Array(SM_REC_BLOCK_SAMPLES);
                s.blockLen = 0;
            }

            s.block[s.blockLen++] = sample;
            s.total++;

            s.ring[s.ringPos] = sample;
            s.ringPos = (s.ringPos + 1) % s.ring.length;
        }
    }
}

globalThis.smRec_start = async function (targetRate) {
    smRec_release(smRec_session);
    const generation = ++smRec_generation;

    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AudioContextClass) {
        return SM_REC_UNSUPPORTED;
    }

    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        console.log('[AudioRecord] getUserMedia 실패 : ' + e);

        const name = e && e.name;
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
            return SM_REC_NO_DEVICE;
        }

        if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
            return SM_REC_DENIED;
        }

        return SM_REC_ERROR;
    }

    // 마이크 사용 허용을 기다리는 사이 녹음창이 닫혔거나 중지된 경우
    if (generation !== smRec_generation) {
        stream.getTracks().forEach(function (track) { track.stop(); });
        return SM_REC_CANCELED;
    }

    let s = null;
    try {
        const context = new AudioContextClass();
        if (context.state === 'suspended') {
            await context.resume();
        }

        const dstRate = Math.min(targetRate, context.sampleRate);
        s = {
            stream: stream,
            context: context,
            source: context.createMediaStreamSource(stream),
            node: null,
            workletUrl: null,
            dstRate: dstRate,
            ratio: context.sampleRate / dstRate,
            pos: 0,
            sum: 0,
            count: 0,
            blocks: [],
            block: new Int16Array(SM_REC_BLOCK_SAMPLES),
            blockLen: 0,
            total: 0,
            ring: new Int16Array(SM_REC_WAVE_SAMPLES),
            ringPos: 0
        };
        smRec_session = s;

        // 소리 받기: AudioWorklet을 우선 쓰고, 안 되면 ScriptProcessor로 대신한다.
        let node = null;
        if (context.audioWorklet && globalThis.AudioWorkletNode) {
            try {
                s.workletUrl = URL.createObjectURL(new Blob([SM_REC_WORKLET_CODE], { type: 'application/javascript' }));
                await context.audioWorklet.addModule(s.workletUrl);
                node = new AudioWorkletNode(context, 'sm-rec-processor', {
                    numberOfInputs: 1,
                    numberOfOutputs: 1,
                    outputChannelCount: [1],
                    channelCount: 1,
                    channelCountMode: 'explicit'
                });
                node.port.onmessage = function (e) { smRec_push(s, e.data); };
            } catch (e) {
                console.log('[AudioRecord] AudioWorklet 사용 실패, ScriptProcessor로 대신함 : ' + e);
                node = null;
            }
        }

        if (!node) {
            node = context.createScriptProcessor(4096, 1, 1);
            node.onaudioprocess = function (e) { smRec_push(s, e.inputBuffer.getChannelData(0)); };
        }

        if (generation !== smRec_generation) {
            smRec_release(s);
            return SM_REC_CANCELED;
        }

        s.node = node;
        s.source.connect(node);
        node.connect(context.destination);

        return SM_REC_OK;
    } catch (e) {
        console.log('[AudioRecord] 녹음 시작 실패 : ' + e);

        if (s) {
            smRec_release(s);
        } else {
            stream.getTracks().forEach(function (track) { track.stop(); });
        }

        return generation !== smRec_generation ? SM_REC_CANCELED : SM_REC_ERROR;
    }
};

// 지금까지 녹음한 시간(초)
globalThis.smRec_getSeconds = function () {
    const s = smRec_session;
    return s ? s.total / s.dstRate : 0;
};

// 화면에 그릴 최근 파형. count개 구간마다 가장 큰 값을 0~255(128이 0)로 돌려준다.
globalThis.smRec_getWave = function (count) {
    const wave = new Uint8Array(count);
    wave.fill(128);

    const s = smRec_session;
    if (!s) {
        return wave;
    }

    const length = s.ring.length;
    for (let i = 0; i < count; i++) {
        const from = Math.floor(i * length / count);
        const to = Math.floor((i + 1) * length / count);

        let peak = 0;
        for (let k = from; k < to; k++) {
            const sample = s.ring[(s.ringPos + k) % length];
            if (Math.abs(sample) > Math.abs(peak)) {
                peak = sample;
            }
        }

        wave[i] = 128 + Math.round(peak / 32768 * 127);
    }

    return wave;
};

// 녹음을 끝내고 WAV(16bit PCM 모노) 바이트를 돌려준다. 녹음 중이 아니면 빈 배열.
globalThis.smRec_stop = function () {
    smRec_generation++;

    const s = smRec_session;
    if (!s) {
        return new Uint8Array(0);
    }

    smRec_release(s);

    const dataBytes = s.total * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    const writeText = function (offset, text) {
        for (let i = 0; i < text.length; i++) {
            view.setUint8(offset + i, text.charCodeAt(i));
        }
    };

    writeText(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeText(8, 'WAVE');
    writeText(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);                // PCM
    view.setUint16(22, 1, true);                // 모노
    view.setUint32(24, s.dstRate, true);
    view.setUint32(28, s.dstRate * 2, true);    // 초당 바이트
    view.setUint16(32, 2, true);                // 블록 정렬
    view.setUint16(34, 16, true);               // 샘플당 비트
    writeText(36, 'data');
    view.setUint32(40, dataBytes, true);

    const samples = new Int16Array(buffer, 44, s.total);
    let offset = 0;
    for (let i = 0; i < s.blocks.length; i++) {
        samples.set(s.blocks[i], offset);
        offset += s.blocks[i].length;
    }
    samples.set(s.block.subarray(0, s.blockLen), offset);

    return new Uint8Array(buffer);
};

// 녹음을 버리고 마이크를 놓는다.
globalThis.smRec_cancel = function () {
    smRec_generation++;
    smRec_release(smRec_session);
};
