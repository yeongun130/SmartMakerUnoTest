// 261125 : yujeong - 패킹 DB 변환(PGlite → SQLite) 전용 sql.js(SQLite WASM 빌드) 브리지.
// System.Data.SQLite(Windows 네이티브)는 WASM에서 쓸 수 없어, PGlite(LocalDataStore/WasmScripts/PGliteInterop.js)와 같은 방식으로
// jsdelivr CDN에서 sql.js를 불러와 메모리 DB를 만들고, 다 쓰면 바이트로 꺼내 C# 쪽(가상 파일시스템)에 파일로 저장한다.
// Uno.Wasm.Bootstrap이 WasmScripts 아래 EmbeddedResource를 페이지에 자동 로드(TopControl TaskNotification.js와 같은 규칙).
// 초기화(smSqlite_init)만 비동기이고, 나머지는 C#의 동기 ADO 스타일 호출에 맞춰 동기 함수로 둔다.
(function () {
	const SQLJS_BASE = "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/";
	let g_sqlPromise = null;
	let g_SQL = null;
	const g_dbs = new Map();
	let g_nextHandle = 1;

	function loadScript(url) {
		return new Promise(function (resolve, reject) {
			const script = document.createElement("script");
			script.src = url;
			script.onload = function () { resolve(); };
			script.onerror = function () { reject(new Error("Failed to load " + url)); };
			document.head.appendChild(script);
		});
	}

	function base64ToBytes(base64) {
		const binary = atob(base64);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
		return bytes;
	}

	function bytesToBase64(bytes) {
		let binary = "";
		const chunk = 0x8000;
		for (let i = 0; i < bytes.length; i += chunk) {
			binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
		}
		return btoa(binary);
	}

	// C#에서 {"@name": 값} 형태로 넘긴다. byte[]는 {"$b64": "..."}로 와서 Uint8Array로 바꾼다.
	function decodeParams(obj) {
		const result = {};
		for (const key in obj) {
			const value = obj[key];
			if (null !== value && "object" === typeof value && "$b64" in value) {
				result[key] = base64ToBytes(value["$b64"]);
			} else {
				result[key] = value;
			}
		}
		return result;
	}

	globalThis.smSqlite_init = async function () {
		if (null === g_sqlPromise) {
			g_sqlPromise = (async function () {
				if ("function" !== typeof globalThis.initSqlJs) {
					await loadScript(SQLJS_BASE + "sql-wasm.js");
				}
				return await globalThis.initSqlJs({ locateFile: function (file) { return SQLJS_BASE + file; } });
			})();
			// 실패한 promise를 그대로 두면 이후 재시도가 영구히 실패하므로 비워 둔다(PGliteInterop.js와 같은 처리)
			g_sqlPromise.catch(function () { g_sqlPromise = null; });
		}
		g_SQL = await g_sqlPromise;
		return true;
	};

	globalThis.smSqlite_open = function (base64) {
		if (null === g_SQL) throw new Error("sql.js가 초기화되지 않았습니다(smSqlite_init 먼저 호출).");
		const db = base64 ? new g_SQL.Database(base64ToBytes(base64)) : new g_SQL.Database();
		const handle = g_nextHandle++;
		g_dbs.set(handle, db);
		return handle;
	};

	globalThis.smSqlite_exec = function (handle, sql, paramsJson) {
		const db = g_dbs.get(handle);
		if (!db) throw new Error("SQLite 핸들이 없습니다 : " + handle);
		if (paramsJson) {
			db.run(sql, decodeParams(JSON.parse(paramsJson)));
		} else {
			db.run(sql);
		}
		return db.getRowsModified();
	};

	globalThis.smSqlite_export = function (handle) {
		const db = g_dbs.get(handle);
		if (!db) throw new Error("SQLite 핸들이 없습니다 : " + handle);
		return bytesToBase64(db.export());
	};

	globalThis.smSqlite_close = function (handle) {
		const db = g_dbs.get(handle);
		if (db) {
			db.close();
			g_dbs.delete(handle);
		}
	};
})();
