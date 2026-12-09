// Prüft Verschlüsselung (Gegenrichtung: Entschlüsseln wie ein Browser), VAPID-Signatur und Zeitplan-Logik.
// Aufruf:  node worker/test/webpush.test.mjs
import assert from 'node:assert/strict';
import { encryptPayload, vapidHeader, b64u } from '../src/webpush.js';
import { dueSlot, localNow } from '../src/index.js';

const enc = new TextEncoder();
const subtle = crypto.subtle;
const concat = (...p) => { const o = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const hmac = async (k, d) => new Uint8Array(await subtle.sign('HMAC', await subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
const hkdf = async (salt, ikm, info, len) => (await hmac(await hmac(salt, ikm), concat(info, new Uint8Array([1])))).slice(0, len);

// 1) Browser-Seite simulieren
const ua = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaPub = new Uint8Array(await subtle.exportKey('raw', ua.publicKey));
const auth = crypto.getRandomValues(new Uint8Array(16));
const sub = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: b64u.encode(uaPub), auth: b64u.encode(auth) } };

const msg = JSON.stringify({ title: 'Hallo', body: 'Zeit fürs Training! 🦊' });
const body = await encryptPayload(sub, msg);

// Entschlüsseln gemäß RFC 8291
const salt = body.slice(0, 16);
const rs = new DataView(body.buffer, body.byteOffset + 16, 4).getUint32(0);
const idlen = body[20];
const asPub = body.slice(21, 21 + idlen);
const cipher = body.slice(21 + idlen);
const asKey = await subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
const shared = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
const plain = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), cipher));
assert.equal(rs, 4096);
assert.equal(idlen, 65);
assert.equal(plain[plain.length - 1], 2);
assert.equal(new TextDecoder().decode(plain.slice(0, -1)), msg);
console.log('✔ Verschlüsselung (aes128gcm) entschlüsselbar');

// 2) VAPID-Signatur prüfen
const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pubRaw = b64u.encode(new Uint8Array(await subtle.exportKey('raw', kp.publicKey)));
const jwk = await subtle.exportKey('jwk', kp.privateKey);
const hdr = await vapidHeader(sub.endpoint, { publicKey: pubRaw, privateJwk: jwk, subject: 'https://example.org/' });
const m = hdr.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/);
assert.ok(m, hdr);
const claims = JSON.parse(new TextDecoder().decode(b64u.decode(m[2])));
assert.equal(claims.aud, 'https://web.push.apple.com');
assert.equal(claims.sub, 'https://example.org/');
assert.ok(claims.exp > Date.now() / 1000);
const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, b64u.decode(m[3]), enc.encode(`${m[1]}.${m[2]}`));
assert.ok(ok);
assert.equal(m[4], pubRaw);
console.log('✔ VAPID-JWT gültig signiert');

// 3) Zeitplan
// Montag, 30.11.2026, 18:02 Uhr in Berlin = 17:02 UTC
const mon = new Date('2026-11-30T17:02:00Z');
assert.deepEqual(localNow('Europe/Berlin', mon), { date: '2026-11-30', dow: 1, minutes: 18 * 60 + 2 });
const rec = { tz: 'Europe/Berlin', schedule: [{ dow: 1, time: '18:00' }, { dow: 3, time: '07:30' }] };
assert.equal(dueSlot(rec, mon), '2026-11-30 18:00');
assert.equal(dueSlot({ ...rec, lastSent: '2026-11-30 18:00' }, mon), null, 'nicht doppelt senden');
assert.equal(dueSlot({ ...rec, trained: '2026-11-30' }, mon), null, 'schon trainiert');
assert.equal(dueSlot(rec, new Date('2026-11-30T16:55:00Z')), null, 'zu früh');
assert.equal(dueSlot(rec, new Date('2026-11-30T17:25:00Z')), null, 'Fenster vorbei');
assert.equal(dueSlot(rec, new Date('2026-12-01T17:02:00Z')), null, 'Dienstag kein Plan');
// Sommerzeit: Mittwoch 1.7.2026 07:30 Berlin = 05:30 UTC
assert.equal(dueSlot(rec, new Date('2026-07-01T05:31:00Z')), '2026-07-01 07:30');
console.log('✔ Zeitplan-Logik (inkl. Sommerzeit)');
