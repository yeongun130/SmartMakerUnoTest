// TopControl/WasmScripts/MediaBlobInterop.js
// 261110 : yujeong - WPFMediaPlayerEx(WASM)가 쓰는 로컬 미디어 재생용 blob URL 생성/해제.
// 내부저장소(브라우저 가상 파일시스템) 파일 경로는 브라우저 <video>/<audio>가 직접 읽지 못하므로,
// C#에서 파일 바이트를 넘겨받아 Blob + URL.createObjectURL로 브라우저가 읽을 수 있는 주소를 만들어 돌려준다.
// Uno.Wasm.Bootstrap이 EmbeddedResource로 등록된 WasmScripts\*.js를 빌드시 자동으로 페이지에 로드함
// (TopControl/WasmScripts/TaskNotification.js, TopApp/WasmScripts/FileDownloadInterop.js와 동일 컨벤션).
globalThis.smMediaBlob_create = function (bytes, mimeType) {
    const blob = mimeType ? new Blob([bytes], { type: mimeType }) : new Blob([bytes]);
    return URL.createObjectURL(blob);
};

globalThis.smMediaBlob_revoke = function (url) {
    if (url) {
        URL.revokeObjectURL(url);
    }
};
