// 261026 : yujeong - 3계층(신스마트서버) 통신용 동기 HTTP. WHttpManager가 동기 호출을 전제로 해서
// 브라우저에서도 동기로 쓸 수 있는 XMLHttpRequest(동기 모드)를 쓴다.
// 본문은 base64 문자열로 주고받는다(바이너리/인코딩 손실 방지).
// 261113 : ljw - withCredentials 인자 추가(생략하면 true라 기존 호출은 동작이 같다). 외부 서비스(Access-Control-Allow-Origin: *)는
// 자격증명을 포함한 요청을 브라우저가 거부하므로 그쪽 호출은 false로 보낸다.
globalThis.smhttp_sendSync = function (method, url, contentType, bodyBase64, headersJson, withCredentials) {
    // 261127 : yujeong - relaySetCookie 추가(중계가 내려 준 원래 Set-Cookie의 이름=값 목록, 마켓 업로드 결과 msg= 읽기용). 원본:
    //const result = { ok: false, status: 0, body: "", charset: "", jsessionid: "", secureToken: "", error: "" };
    const result = { ok: false, status: 0, body: "", charset: "", jsessionid: "", secureToken: "", relaySetCookie: "", error: "" };
    try {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, false);              // false = 동기
        xhr.withCredentials = (withCredentials === undefined) ? true : !!withCredentials;   // 세션 쿠키(JSESSIONID)를 브라우저가 주고받게 함
        xhr.overrideMimeType("text/plain; charset=x-user-defined"); // 응답을 바이트 그대로 받기

        if (contentType) xhr.setRequestHeader("Content-Type", contentType);
        const headers = headersJson ? JSON.parse(headersJson) : {};
        // 261116 : ljw - 브라우저 setRequestHeader는 값에 ISO-8859-1(영문/숫자/기호) 밖의 글자(한글 등)가 있으면 TypeError를 던져 원인(어느 헤더인지)을 알기 어려웠다. 헤더 이름을 넣어 메시지를 알아보기 쉽게 한다(동작은 같다).
        for (const key in headers) {
            try {
                xhr.setRequestHeader(key, headers[key]);
            } catch (headerError) {
                throw new Error("헤더 '" + key + "' 값을 보낼 수 없습니다(영문/숫자/기호 외 글자(한글 등)는 브라우저가 헤더로 보내지 못함): " + headerError);
            }
        }

        let body = null;
        if (bodyBase64) {
            const bin = atob(bodyBase64);
            body = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) body[i] = bin.charCodeAt(i);
        }
        xhr.send(body);

        result.status = xhr.status;
        result.ok = 200 <= xhr.status && xhr.status < 300;

        const raw = xhr.responseText || "";
        let bin = "";
        for (let i = 0; i < raw.length; i++) bin += String.fromCharCode(raw.charCodeAt(i) & 0xff);
        result.body = btoa(bin);

        const contentTypeHeader = xhr.getResponseHeader("Content-Type") || "";
        const match = /charset=([^;]+)/i.exec(contentTypeHeader);
        result.charset = match ? match[1].trim() : "";

        // 서버가 Access-Control-Expose-Headers로 공개해야 읽힌다(안 읽혀도 쿠키 세션은 유지됨)
        result.jsessionid = xhr.getResponseHeader("JSESSIONID") || "";
        result.secureToken = xhr.getResponseHeader("Secure-Token") || "";
        // 261127 : yujeong - 같은 출처 중계(/ttapi)가 내려 주는 원래 Set-Cookie 이름=값(브라우저는 Set-Cookie 자체를 못 읽음)
        result.relaySetCookie = xhr.getResponseHeader("X-Relay-Set-Cookie") || "";
    } catch (e) {
        // CORS 거부/네트워크 오류는 여기로 온다(브라우저 콘솔에도 원인이 찍힘)
        result.error = String(e);
    }
    return JSON.stringify(result);
};
