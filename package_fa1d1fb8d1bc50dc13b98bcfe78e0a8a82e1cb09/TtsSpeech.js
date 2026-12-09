// TopControl/WasmScripts/TtsSpeech.js
// 261130 : ljw [음성합성] - TtsSoundAction(WASM)이 쓰는 브라우저 내장 음성합성(Web Speech API speechSynthesis) 재생/정지.
// 설치할 라이브러리 없이 브라우저/OS에 설치된 음성으로 읽어 준다. 소리를 파일로 저장할 수는 없다(오디오를 가져올 수 없음).
// Uno.Wasm.Bootstrap이 EmbeddedResource로 등록된 WasmScripts\*.js를 빌드시 자동으로 페이지에 로드함(MediaBlobInterop.js와 동일 컨벤션).

// 발화 결과 코드(C# TtsSpeechInterop.SpeakAsync가 받는다)
//   0 : 끝까지 읽음, 1 : 중지/새 발화로 대체됨(종료 통지 없음), 2 : 실패(미지원 브라우저, 읽을 음성 없음 등)
const SM_TTS_END = 0;
const SM_TTS_CANCELED = 1;
const SM_TTS_ERROR = 2;

// 음성 사용 가능 여부 코드(C# TtsSpeechInterop.CheckVoiceAsync가 받는다)
//   0 : 사용 가능, 1 : 언어는 있으나 요청한 성별(남성) 음성을 못 찾음, 2 : 해당 언어 음성 없음, 3 : 브라우저가 음성합성을 지원하지 않음
const SM_TTS_VOICE_OK = 0;
const SM_TTS_VOICE_GENDER_MISSING = 1;
const SM_TTS_VOICE_LANGUAGE_MISSING = 2;
const SM_TTS_VOICE_UNSUPPORTED = 3;

// 남성 이름의 음성이 없어 다른 음성으로 대신 읽을 때 음높이에 곱하는 비율. 1.0이면 음성 그대로 읽는다(어떤 음성인지 있는 그대로 들어 보도록 조정하지 않음).
// 남성에 가깝게 들리게 하려면 0.75 정도로 낮춘다.
const SM_TTS_MALE_FALLBACK_PITCH = 1.0;

// 속성창의 언어 코드(예: ko-KR, hk, en-uk)를 BCP47 형태로 맞춘다.
function smTts_normalizeLang(lang) {
    if (!lang) {
        return 'ko-KR';
    }

    const map = { 'hk': 'zh-HK', 'zh': 'zh-CN', 'zh-tw': 'zh-TW', 'en-uk': 'en-GB', 'en-au': 'en-AU', 'en-in': 'en-IN', 'es-us': 'es-US', 'bn-in': 'bn-IN', 'tl': 'fil-PH' };
    const lower = lang.toLowerCase().replace('_', '-');
    if (map[lower]) {
        return map[lower];
    }

    const parts = lower.split('-');
    return parts.length > 1 ? parts[0] + '-' + parts[1].toUpperCase() : parts[0];
}

// 음성 목록은 처음에 비어 있을 수 있어 voiceschanged를 잠깐 기다린다.
function smTts_getVoices(synth) {
    return new Promise(function (resolve) {
        const voices = synth.getVoices();
        if (voices && voices.length > 0) {
            resolve(voices);
            return;
        }

        let done = false;
        const finish = function () {
            if (!done) {
                done = true;
                synth.removeEventListener('voiceschanged', finish);
                resolve(synth.getVoices() || []);
            }
        };
        synth.addEventListener('voiceschanged', finish);
        setTimeout(finish, 1500);
    });
}

// 브라우저는 음성의 성별을 알려 주지 않아 이름으로만 추정한다. "female"은 "male" 앞에 영문자가 붙어 남성으로 잘못 걸리지 않는다.
const SM_TTS_MALE_RE = /(^|[^a-z])male|injoon|hyunsu|bongjin|gookmin|junwoo|minjun|guy|david|mark|james|george|daniel|ryan|andrew|brian|eric|roger|steffan|keita|ichiro|kangkang|yunyang|yunjian|zhiwei|danny|jorge|diego|pablo|henri|claude|conrad|stefan|markus|dmitry|pavel|fred|alex/i;

// 언어가 같은 음성 중에서 성별 이름 단서로 고른다.
// 반환: { voice, genderMatched } - voice가 null이면 해당 언어 음성이 없음. 남성 요청인데 남성 이름의 음성이 없으면 genderMatched=false로 첫 음성을 돌려준다.
function smTts_pickVoice(voices, lang, isMale) {
    const want = smTts_normalizeLang(lang).toLowerCase();
    const primary = want.split('-')[0];

    let cands = voices.filter(function (v) { return v.lang && v.lang.toLowerCase().replace('_', '-') === want; });
    if (cands.length === 0) {
        cands = voices.filter(function (v) { return v.lang && v.lang.toLowerCase().replace('_', '-').split('-')[0] === primary; });
    }
    if (cands.length === 0) {
        return { voice: null, genderMatched: false };
    }

    if (isMale) {
        const males = cands.filter(function (v) { return SM_TTS_MALE_RE.test(v.name); });
        if (males.length > 0) {
            return { voice: males[0], genderMatched: true };
        }

        // 남성 이름의 음성이 없으면, 여성 선택에 쓰는 음성과 다른 음성을 우선 쓴다(예: Microsoft Heami 대신 Google 한국의).
        // 같은 언어 음성이 하나뿐이면 그 음성을 쓴다.
        const femalePick = cands.find(function (v) { return !SM_TTS_MALE_RE.test(v.name); }) || cands[0];
        const other = cands.find(function (v) { return v !== femalePick; });
        return { voice: other || femalePick, genderMatched: false };
    }

    // 여성(기본): 남성 이름이 아닌 음성 중 첫 번째. 이름만으로 여성을 확신할 수 없는 음성(예: Google 한국어)도 여성으로 본다.
    const females = cands.filter(function (v) { return !SM_TTS_MALE_RE.test(v.name); });
    return { voice: females.length > 0 ? females[0] : cands[0], genderMatched: true };
}

// 음성 사용 가능 여부. 속성창에서 언어/성별을 고를 때와 실행모드 적용 때 안내를 띄우는 데 쓴다.
globalThis.smTts_checkVoice = async function (lang, isMale) {
    try {
        const synth = globalThis.speechSynthesis;
        if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
            return SM_TTS_VOICE_UNSUPPORTED;
        }

        const voices = await smTts_getVoices(synth);
        const picked = smTts_pickVoice(voices, lang, isMale);
        if (!picked.voice) {
            return SM_TTS_VOICE_LANGUAGE_MISSING;
        }

        return picked.genderMatched ? SM_TTS_VOICE_OK : SM_TTS_VOICE_GENDER_MISSING;
    } catch (ex) {
        console.warn('[TtsSpeech] 음성 확인 실패 : ' + ex);
        return SM_TTS_VOICE_UNSUPPORTED;
    }
};

// pitch/rate는 SAPI 값(-10 ~ 10)을 받아 Web Speech 범위(pitch 0~2, rate 0.1~10)로 바꾼다. volume은 0~100.
globalThis.smTts_speak = function (text, lang, isMale, pitch, rate, volume) {
    return new Promise(async function (resolve) {
        try {
            const synth = globalThis.speechSynthesis;
            if (!synth || typeof SpeechSynthesisUtterance === 'undefined' || !text) {
                resolve(SM_TTS_ERROR);
                return;
            }

            // 읽고 있던 발화는 중지한다(그 발화의 Promise는 CANCELED로 끝난다).
            synth.cancel();

            const voices = await smTts_getVoices(synth);

            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = smTts_normalizeLang(lang);

            const picked = smTts_pickVoice(voices, lang, isMale);
            if (picked.voice) {
                utter.voice = picked.voice;
                utter.lang = picked.voice.lang;
            }

            const p = Math.max(-10, Math.min(10, pitch));
            const r = Math.max(-10, Math.min(10, rate));
            utter.pitch = Math.max(0.1, 1 + p * 0.1);
            utter.rate = r >= 0 ? 1 + r * 0.2 : Math.max(0.1, 1 + r * 0.09);
            utter.volume = Math.max(0, Math.min(1, volume / 100));

            // 남성 음성이 없으면 사용 가능한 음성의 음높이를 낮춰 남성에 가깝게 읽는다.
            if (isMale && picked.voice && !picked.genderMatched) {
                utter.pitch = Math.max(0.1, utter.pitch * SM_TTS_MALE_FALLBACK_PITCH);
            }

            utter.onend = function () { resolve(SM_TTS_END); };
            utter.onerror = function (e) {
                if (e && (e.error === 'canceled' || e.error === 'interrupted')) {
                    resolve(SM_TTS_CANCELED);
                } else {
                    console.warn('[TtsSpeech] 음성합성 오류 : ' + (e && e.error));
                    resolve(SM_TTS_ERROR);
                }
            };

            synth.speak(utter);
        } catch (ex) {
            console.warn('[TtsSpeech] 음성합성 실패 : ' + ex);
            resolve(SM_TTS_ERROR);
        }
    });
};

globalThis.smTts_stop = function () {
    const synth = globalThis.speechSynthesis;
    if (synth) {
        synth.cancel();
    }
};
