// TopControl/WasmScripts/PostalView.js
// WASM 전용 우편번호(Kakao 우편번호 서비스) 표시 스크립트. Uno.Wasm.Bootstrap이 자동으로 페이지에 로드함
// (MapView.js와 동일 컨벤션 - TopControl.csproj의 EmbeddedResource 참고).
// PostalWebView.xaml.cs의 [JSImport("globalThis.smPostal_embed")]에서 호출된다.
// 261119 : ljw - WebView2(iframe)는 WASM에서 캔버스에 가려 보이지 않아, 지도(MapView.js)처럼 같은 문서의 네이티브 div에 우편번호 서비스를 직접 embed한다.
// 주소 선택 결과는 같은 문서의 콜백으로 C#에 넘긴다(원본: 서버의 PostalPage4.html을 브라우저로 열고 postalCallForm.oncomplete로 C# 객체 호출).
(function () {
	var POSTCODE_SDK_URL = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
	var sdkPromise = null;

	function ensureSdk() {
		if (globalThis.daum && globalThis.daum.Postcode) {
			return Promise.resolve();
		}

		if (!sdkPromise) {
			sdkPromise = new Promise(function (resolve, reject) {
				var script = document.createElement('script');
				script.src = POSTCODE_SDK_URL;
				script.onload = function () { resolve(); };
				script.onerror = function () {
					sdkPromise = null;
					reject(new Error('Failed to load ' + POSTCODE_SDK_URL));
				};
				document.head.appendChild(script);
			});
		}

		return sdkPromise;
	}

	// 261119 : ljw - 네이티브 div가 아직 DOM에 붙기 전에 호출될 수 있어(MapViewControl의 CreateMap false 사례) 잠시 다시 찾는다.
	function waitElement(elementId, nRetry) {
		return new Promise(function (resolve) {
			function find(nLeft) {
				var el = document.getElementById(elementId);
				if (el || 0 >= nLeft) {
					resolve(el);
					return;
				}
				setTimeout(function () { find(nLeft - 1); }, 100);
			}
			find(nRetry);
		});
	}

	// 261119 : ljw - 결과 조합 규칙은 PostalPage4.html의 oncomplete와 같다(참고항목/코드/명칭 필드 동일, sidoName에 data.sigungu를 넣는 원본 동작도 그대로 유지).
	function makeResultJson(data) {
		var extraAddr = '';

		// 법정동명이 있을 경우 추가한다. (법정리는 제외)
		if (data.bname !== '' && /[동|로|가]$/g.test(data.bname)) {
			extraAddr += data.bname;
		}
		// 건물명이 있고, 공동주택일 경우 추가한다.
		if (data.buildingName !== '' && data.apartment === 'Y') {
			extraAddr += (extraAddr !== '' ? ', ' + data.buildingName : data.buildingName);
		}
		// 표시할 참고항목이 있을 경우, 괄호까지 추가한 최종 문자열을 만든다.
		if (extraAddr !== '') {
			extraAddr = ' (' + extraAddr + ')';
		}

		var jsonData = {
			'zonecode': data.zonecode,
			'roadaddr': data.roadAddress,
			'lotaddr': data.jibunAddress,
			'extraAddr': extraAddr,
			'bcode': data.bcode,
			'roadnameCode': data.roadnameCode,
			'sigunguCode': data.sigunguCode,
			'sidoName': data.sigungu,
			'sigunguName': data.sigungu,
			'roadName': data.roadname,
			'bName': data.bname
		};

		return JSON.stringify(jsonData);
	}

	globalThis.smPostal_embed = function (elementId, onComplete) {
		return ensureSdk()
			.then(function () { return waitElement(elementId, 20); })
			.then(function (el) {
				if (!el) {
					return false;
				}

				el.innerHTML = '';
				el.style.overflow = 'hidden';

				new daum.Postcode({
					oncomplete: function (data) {
						onComplete(makeResultJson(data));
					},
					width: '100%',
					height: '100%',
					hideMapBtn: true,
					maxSuggestItems: 5
				}).embed(el, {
					autoClose: false
				});

				return true;
			});
	};
})();
