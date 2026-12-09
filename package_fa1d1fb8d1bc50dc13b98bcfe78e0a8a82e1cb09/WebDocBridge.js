// TopApp/WasmScripts/WebDocBridge.js
// 261208 : ljw  - WebIFrameofAtom(웹문서삽입 아톰, WASM)의 페이지(iframe) -> 앱 메시지 전달.
// Uno WASM의 WebView2(iframe)에는 window.chrome.webview가 없고 WebMessageReceived를 올려 주는 JS도 없다. 그래서 앱이 아톰마다 고유 키로
// C# 콜백을 등록해 두고, NavigateToString(srcdoc)으로 연 페이지(앱과 같은 출처)가 window.parent.smWebDoc_post(키, 메시지)로 부르게 한다.
// Uno.Wasm.Bootstrap이 EmbeddedResource로 등록된 WasmScripts\*.js를 빌드시 자동으로 페이지에 로드함(FileDownloadInterop.js와 동일 컨벤션).
(function () {
	var callbacks = {};

	// WasmWebDocBridge.Register에서 부른다. onMessage는 C# Action<string>이 넘어온 JS 함수.
	globalThis.smWebDoc_register = function (key, onMessage) {
		callbacks[key] = onMessage;
	};

	globalThis.smWebDoc_unregister = function (key) {
		delete callbacks[key];
	};

	// 페이지(iframe)에서 window.parent.smWebDoc_post(key, message)로 부른다. 등록된 콜백이 있어 전달했으면 true.
	globalThis.smWebDoc_post = function (key, message) {
		var onMessage = callbacks[key];

		if (!onMessage) {
			return false;
		}

		onMessage(message);
		return true;
	};
})();
