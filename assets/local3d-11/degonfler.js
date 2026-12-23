// Décompression « deflate » minimale, seulement pour les navigateurs sans DecompressionStream.
export function degonfler(b) {
  let p = 2, bit = 0, nb = 0, o = new Uint8Array(b.length * 6), n = 0; const lis = k => { while (nb < k) { bit |= b[p++] << nb; nb += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; nb -= k; return v; };
  const met = c => { if (n === o.length) { const q = new Uint8Array(n * 2); q.set(o); o = q; } o[n++] = c; };
  const arbre = l => { const c = new Uint16Array(16), s = [], d = new Uint16Array(16); for (const x of l) c[x]++; c[0] = 0; for (let i = 1; i < 16; i++) d[i] = d[i - 1] + c[i - 1]; l.forEach((x, i) => { if (x) s[d[x]++] = i; }); return { c, s }; };
  const code = a => { let v = 0, f = 0, i = 0; for (let k = 1; k < 16; k++) { v |= lis(1); const c = a.c[k]; if (v - c < f) return a.s[i + v - f]; i += c; f = (f + c) << 1; v <<= 1; } throw new Error('local.bin abîmé'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let fin = 0; !fin;) { fin = lis(1); const t = lis(2); if (!t) { bit = 0; nb = 0; const l = b[p] | b[p + 1] << 8; p += 4; for (let i = 0; i < l; i++) met(b[p++]); continue; }
    let L, D; if (t === 1) { L = arbre(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = arbre(Array(30).fill(5)); } else { const a = lis(5) + 257, c = lis(5) + 1, e = lis(4) + 4, q = Array(19).fill(0); for (let i = 0; i < e; i++) q[ORD[i]] = lis(3); const A = arbre(q), l = []; while (l.length < a + c) { const s = code(A); if (s < 16) l.push(s); else { const v = s === 16 ? l[l.length - 1] : 0; let r = s === 16 ? 3 + lis(2) : s === 17 ? 3 + lis(3) : 11 + lis(7); while (r--) l.push(v); } } L = arbre(l.slice(0, a)); D = arbre(l.slice(a)); }
    for (;;) { const s = code(L); if (s < 256) met(s); else if (s === 256) break; else { let l = LB[s - 257] + lis(LE[s - 257]); const d = code(D), k = DB[d] + lis(d < 4 ? 0 : (d >> 1) - 1); while (l--) met(o[n - k]); } } }
  return o.subarray(0, n);
}
