// TopApp/WasmScripts/PrintInterop.js
// WasmPrintHelper.PrintHtml()이 쓰는 브라우저 인쇄 트리거. 숨은 iframe에 HTML을 넣고 print()를 호출한다
// (인쇄 창에서 PC에 연결된 프린터나 "PDF로 저장"을 고른다).
// Uno.Wasm.Bootstrap이 EmbeddedResource로 등록된 WasmScripts\*.js를 빌드시 자동으로 페이지에 로드함
// (TopApp/WasmScripts/FileDownloadInterop.js와 동일 컨벤션).
globalThis.smPrint_printHtml = function (html) {
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);

    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    let cleaned = false;
    const cleanup = function () {
        if (cleaned) {
            return;
        }
        cleaned = true;
        if (frame.parentNode) {
            frame.parentNode.removeChild(frame);
        }
    };

    frame.contentWindow.onafterprint = cleanup;

    // 레이아웃/폰트가 반영된 뒤 인쇄 창을 연다. 인쇄 창을 닫지 않고 방치돼도 1분 뒤에는 iframe을 정리한다.
    setTimeout(function () {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        setTimeout(cleanup, 60000);
    }, 200);
};
