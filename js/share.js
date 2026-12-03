/*
 * share.js — 곡을 링크 하나로 (2026-12-03): 밖에서 짠 곡 · 솔로를 다른 기기로 옮긴다
 *  - 저장은 기기 · 브라우저마다 따로라서, 회사 PC나 폰에서 짜고 집에서 다른 기기로 치려면 옮길 길이 필요하다
 *  - 곡 JSON을 deflate로 줄여 base64url 글로 만든다 → 주소 뒤 #song=… (서버 없이. # 뒤는 서버로 가지 않는다)
 *  - 글 첫 글자: z = 줄인 것, j = 그대로(줄이기를 못 하는 브라우저)
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  const VERSION = 1;
  const MAX = 200000; // 이보다 긴 글은 읽지 않는다 (잘못 붙여 넣은 것)

  function toB64u(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64u(str) {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function' && typeof Response === 'function' && typeof Blob === 'function';
  async function through(bytes, stream) {
    const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await res.arrayBuffer());
  }

  // 무엇이든(JSON) → 글
  async function pack(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (canZip()) {
      try { return 'z' + toB64u(await through(raw, new CompressionStream('deflate'))); } catch (e) { /* 그대로 */ }
    }
    return 'j' + toB64u(raw);
  }
  // 글 → 무엇이든 (못 읽으면 null)
  async function unpack(code) {
    if (typeof code !== 'string' || code.length < 2 || code.length > MAX || !/^[zj][A-Za-z0-9_-]+$/.test(code)) return null;
    try {
      let bytes = fromB64u(code.slice(1));
      if (code[0] === 'z') {
        if (!canZip()) return null;
        bytes = await through(bytes, new DecompressionStream('deflate'));
      }
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return null; }
  }

  // 곡 JSON(Song.toJSON) → 주소. base: 앱 주소 (# 앞)
  async function songLink(data, base) {
    return `${base}#song=${await pack({ v: VERSION, song: data })}`;
  }
  // 주소의 # 부분 → 곡 JSON (곡 링크가 아니면 undefined, 곡 링크인데 못 읽으면 null)
  async function songFromHash(hash) {
    const m = /^#song=(.*)$/.exec(hash || '');
    if (!m) return undefined;
    const obj = await unpack(m[1]);
    return obj && obj.v === VERSION && obj.song && typeof obj.song === 'object' ? obj.song : null;
  }

  TT.share = { pack, unpack, songLink, songFromHash };
})(typeof window !== 'undefined' ? window : globalThis);
