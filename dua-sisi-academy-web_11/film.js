// Film beranda: perjalanan seutas benang. Semua benda dibuat dari kode, tanpa file model.
// Adegan: 1 gulungan benang, 2 ram sulam + jarum, 3 kain dua sisi, 4 kancing.
window.DSFilm = { sisiDalam: false, mulai(opsi) {
  const T = window.THREE, PI = Math.PI, $ = (i) => document.getElementById(i);
  const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const halus = (a, b, x) => { x = jepit((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const campur = (a, b, t) => a + (b - a) * t;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const kanvas = $('film');
  const R = new T.WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const dunia = new T.Scene(), kam = new T.PerspectiveCamera(30, 1, 0.1, 60); kam.position.z = 12;
  const TINGGI = 2 * 12 * Math.tan(15 * PI / 180);

  // ---------- Studio foto: softbox untuk pantulan ----------
  { const s = new T.Scene(); s.background = new T.Color(0x333032);
    const kotak = (x, y, z, w, h, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    kotak(-6, 5, 5, 6, 6, 0xfff1e4, 7); kotak(7, 1, 3, 2, 8, 0xf1e6f0, 6); kotak(0, 8, -3, 10, 3, 0xffffff, 5); kotak(0, -7, 2, 10, 5, 0x5e5559, 1);
    const p = new T.PMREMGenerator(R); dunia.environment = p.fromScene(s, 0.04).texture; }
  const lampu = new T.DirectionalLight(0xfff0e2, 2.3); lampu.position.set(-4, 6, 8); lampu.castShadow = true; lampu.shadow.mapSize.set(1536, 1536); lampu.shadow.radius = 5; lampu.shadow.bias = -0.0006; lampu.shadow.normalBias = 0.02;
  Object.assign(lampu.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 }); dunia.add(lampu, lampu.target);

  // ---------- Tekstur ----------
  const tekstur = (w, h, f, ulang, warna) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (ulang) t.repeat.set(...ulang); if (warna) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  let benih = 7; const acak = () => ((benih = (benih * 16807) % 2147483647) / 2147483647);
  const serat = tekstur(512, 512, (c, w, h) => { c.fillStyle = '#b98257'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = acak() * h, a = 3 + acak() * 9; c.strokeStyle = `rgba(${acak() > 0.5 ? '92,50,26' : '226,178,132'},${0.08 + acak() * 0.2})`; c.lineWidth = 0.6 + acak() * 2.4; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x / w * PI * 2 + i) * a); c.stroke(); } }, [1, 1], true);
  const pilin = tekstur(64, 64, (c, w) => { const d = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const v = 128 + 120 * Math.sin((x + y * 2) / w * PI * 4), i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); });
  const pilinPanjang = (n) => { const t = pilin.clone(); t.repeat.set(n, 1); t.needsUpdate = true; return t; };
  const tenun = tekstur(64, 64, (c, w) => { const d = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = (x >> 3) + (y >> 3) & 1, u = (x & 7) / 7 - 0.5, v = (y & 7) / 7 - 0.5, q = a ? 1 - Math.abs(u) * 1.7 : 1 - Math.abs(v) * 1.7, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 60 + q * 190; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }, [34, 34]);
  const bahan = { kayu: new T.MeshPhysicalMaterial({ map: serat, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 }),
    baja: new T.MeshStandardMaterial({ color: 0xe9e4e8, metalness: 1, roughness: 0.16 }), kuningan: new T.MeshStandardMaterial({ color: 0xd9a458, metalness: 1, roughness: 0.25 }) };
  const benangMat = (n, c = 0xA35C7E) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.5, bumpMap: pilinPanjang(n), bumpScale: 1.4, sheen: 1, sheenColor: new T.Color(0xEBD3EE), sheenRoughness: 0.35 });
  const jala = (g, m, s = true) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = s; return o; };

  // Benang lepas yang bentuknya dihitung ulang tiap bingkai
  function Benang(r, n = 72, keras = 6) {
    const g = new T.BufferGeometry(), P = new Float32Array((n + 1) * (keras + 1) * 3), N = P.slice(), U = new Float32Array((n + 1) * (keras + 1) * 2), I = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= keras; j++) { const k = i * (keras + 1) + j; U[k * 2] = i / n; U[k * 2 + 1] = j / keras; if (i < n && j < keras) I.push(k, k + keras + 1, k + 1, k + 1, k + keras + 1, k + keras + 2); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(I);
    const o = jala(g, benangMat(60)); o.frustumCulled = false; const a = V(), b = V(), t = V(), x = V(), y = V();
    o.atur = (titik) => { const k = new T.CatmullRomCurve3(titik, false, 'centripetal'); x.set(0.3, 0.2, 1);
      for (let i = 0; i <= n; i++) { k.getPoint(i / n, a); k.getPoint(Math.min(1, i / n + 0.004), b); if (i === n) { b.copy(a); k.getPoint(0.996, t); t.subVectors(b, t); } else t.subVectors(b, a); t.normalize(); x.addScaledVector(t, -x.dot(t)).normalize(); y.crossVectors(t, x);
        for (let j = 0; j <= keras; j++) { const w = j / keras * PI * 2, c = Math.cos(w), s = Math.sin(w), q = (i * (keras + 1) + j) * 3; N[q] = x.x * c + y.x * s; N[q + 1] = x.y * c + y.y * s; N[q + 2] = x.z * c + y.z * s; P[q] = a.x + N[q] * r; P[q + 1] = a.y + N[q + 1] * r; P[q + 2] = a.z + N[q + 2] * r; } }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    return o;
  }

  // ---------- 1. Gulungan benang ----------
  const gulung = new T.Group(), badan = new T.Group(); gulung.add(badan); dunia.add(gulung);
  const LILIT = 44, SEG = 44, rB = 0.0225, tinggiB = 1.98; let helai;
  { const pf = [[0.17, 0.2], [0.17, 0.16], [0.6, 0.16], [0.72, 0.145], [0.78, 0.1], [0.8, 0.04], [0.8, -0.02], [0.78, -0.07], [0.72, -0.1], [0.5, -0.1], [0.17, -0.1]].map((p) => new T.Vector2(...p));
    const g = new T.LatheGeometry(pf, 72); g.computeVertexNormals();
    const a = jala(g, bahan.kayu), b = jala(g, bahan.kayu); a.position.y = 1.1; b.position.y = -1.1; b.rotation.x = PI; a.material.side = T.DoubleSide; badan.add(a, b);
    const inti = jala(new T.CylinderGeometry(0.56, 0.56, 2.1, 48), new T.MeshStandardMaterial({ color: 0x8E5670, roughness: 0.8 })); badan.add(inti);
    const lubang = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 2.6, 24, 1, true), new T.MeshStandardMaterial({ color: 0x2b1510, side: T.BackSide, roughness: 1 })); badan.add(lubang);
    class Heliks extends T.Curve { getPoint(t, o = V()) { const w = t * LILIT * PI * 2, y = -tinggiB / 2 + t * tinggiB, r = 0.6 + 0.07 * Math.cos(y / tinggiB * PI) + 0.004 * Math.sin(w * 0.37); return o.set(Math.cos(w) * r, y, Math.sin(w) * r); } }
    const h = new Heliks(); helai = jala(new T.TubeGeometry(h, LILIT * SEG, rB * 1.04, 7, false), benangMat(LILIT * 34)); helai.kurva = h; badan.add(helai); }
  const ekor = Benang(rB, 90); gulung.add(ekor);
  // Jarum: batang baja + mata jarum
  function buatJarum(L = 1.9) { const g = new T.Group(), pf = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pf.push(new T.Vector2(Math.max(0.0006, 0.026 * Math.pow(Math.min(1, t * 2.6), 0.75)), t * L * 0.9)); } g.add(jala(new T.LatheGeometry(pf, 18), bahan.baja)); const m = jala(new T.TorusGeometry(0.034, 0.012, 10, 28), bahan.baja); m.scale.set(1, 3, 1); m.position.y = L * 0.9 + 0.085; g.add(m); g.mata = V(0, L * 0.9 + 0.1, 0); return g; } // ujung di titik 0
  const jarum1 = buatJarum(2.3); gulung.add(jarum1);

  // ---------- 2. Ram sulam ----------
  const ram = new T.Group(), RR = 1.72; dunia.add(ram); let tusuk, garis = [];
  { const cincin = (r, w, h, z) => { const s = new T.Shape(); s.absarc(0, 0, r + w, 0, PI * 2); const l = new T.Path(); l.absarc(0, 0, r, 0, PI * 2, true); s.holes.push(l); const m = jala(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 96 }), bahan.kayu); m.position.z = z; return m; };
    ram.add(cincin(RR + 0.085, 0.1, 0.2, -0.13), cincin(RR, 0.06, 0.16, -0.07));
    const kain = jala(new T.CircleGeometry(RR + 0.02, 96), new T.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xf6e9dd, emissiveIntensity: 0.22, roughness: 0.95, bumpMap: tenun, bumpScale: 2.2, side: T.DoubleSide, sheen: 0.4 })); ram.add(kain);
    const bk = (x) => { const m = jala(new T.BoxGeometry(0.09, 0.26, 0.2), bahan.kuningan); m.position.set(x, RR + 0.28, -0.03); return m; }; ram.add(bk(-0.1), bk(0.1));
    const b = jala(new T.CylinderGeometry(0.03, 0.03, 0.62, 16), bahan.kuningan); b.rotation.z = PI / 2; b.position.set(0.1, RR + 0.32, -0.03); const k = jala(new T.CylinderGeometry(0.09, 0.09, 0.1, 20), bahan.kuningan); k.rotation.z = PI / 2; k.position.set(0.42, RR + 0.32, -0.03); ram.add(b, k);
    // Siluet gaun: tiap garis = deretan titik, dijahit berurutan
    const w1 = 0xA35C7E, w2 = 0x2E2A2C, w3 = 0x8E8A8C, cermin = (p) => p.map(([x, y]) => [-x, y]).reverse();
    const kiri = [[-0.12, 0.78], [-0.36, 0.9], [-0.44, 0.7], [-0.32, 0.42], [-0.23, 0.16]], rok = [[-0.23, 0.12], [-0.48, -0.25], [-0.82, -0.72], [-1.04, -1.02]];
    const bag = [
      [w1, [...kiri]], [w1, [[-0.12, 0.78], [0, 0.7], [0.12, 0.78]]], [w1, cermin(kiri).reverse()], [w2, [[-0.23, 0.14], [0, 0.09], [0.23, 0.14]]], [w2, [[-0.22, 0.06], [0, 0.01], [0.22, 0.06]]],
      [w1, rok], [w1, [[-1.04, -1.02], [-0.8, -1.12], [-0.55, -1.06], [-0.28, -1.16], [0, -1.09], [0.28, -1.16], [0.55, -1.06], [0.8, -1.12], [1.04, -1.02]]], [w1, cermin(rok)],
      [w2, [[-0.12, -0.04], [-0.26, -0.5], [-0.42, -0.98]]], [w2, [[0, -0.04], [0.02, -0.5], [0, -1.0]]], [w2, [[0.12, -0.04], [0.26, -0.5], [0.42, -0.98]]],
      [w3, [[0, 0.5], [-0.14, 0.6], [-0.2, 0.5], [-0.12, 0.42], [0, 0.5], [0.12, 0.42], [0.2, 0.5], [0.14, 0.6], [0, 0.5]]],
      [w3, [[-0.95, 0.75], [-0.85, 0.85], [-0.75, 0.75], [-0.85, 0.62], [-0.95, 0.75]]], [w3, [[0.95, 0.75], [0.85, 0.85], [0.75, 0.75], [0.85, 0.62], [0.95, 0.75]]]];
    for (const [c, p] of bag) { const k = new T.CatmullRomCurve3(p.map(([x, y]) => V(x, y, 0))), n = Math.max(3, Math.round(k.getLength() / 0.082)); const q = k.getSpacedPoints(n * 2); for (let i = 0; i < n; i++) { const a = q[i * 2], b = q[i * 2 + 1].clone().lerp(q[i * 2 + 2], 0.45); garis.push({ a, b, c }); } }
    tusuk = new T.InstancedMesh(new T.CapsuleGeometry(0.017, 1, 5, 8), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, sheen: 1, sheenColor: new T.Color(0xEBD3EE) }), garis.length); tusuk.castShadow = true; tusuk.receiveShadow = true; tusuk.frustumCulled = false;
    const m = new T.Matrix4(), qz = new T.Quaternion(), y = V(0, 1, 0), d = V(), w = new T.Color();
    garis.forEach((s, i) => { d.subVectors(s.b, s.a); const l = d.length(); qz.setFromUnitVectors(y, d.normalize()); m.compose(s.a.clone().lerp(s.b, 0.5).setZ(0.012), qz, V(1, l * 0.95, 1)); tusuk.setMatrixAt(i, m); tusuk.setColorAt(i, w.set(s.c)); }); ram.add(tusuk); }
  const jarum2 = buatJarum(1.35), ekor2 = Benang(0.0125, 60); ram.add(jarum2, ekor2);

  // ---------- 3. Kain dua sisi (simulasi kain) ----------
  const gantung = new T.Group(); dunia.add(gantung);
  const NX = 27, NY = 39, LB = 2, TG = 3, N = NX * NY, p = new Float32Array(N * 3), q = new Float32Array(N * 3), nrm = new Float32Array(N * 3), uv = new Float32Array(N * 2), uvG = new Float32Array(N * 2), idx = [], ikat = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, dx = LB / (NX - 1), dy = TG / (NY - 1), s = (a, b, l, w) => ikat.push([a, b, l, w]);
    uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = j / (NY - 1); uvG[k * 2] = uv[k * 2]; uvG[k * 2 + 1] = 1 - uv[k * 2 + 1];
    p[k * 3] = (uv[k * 2] - 0.5) * LB; p[k * 3 + 1] = TG / 2 - uv[k * 2 + 1] * TG; p[k * 3 + 2] = 0.05 * Math.sin(uv[k * 2] * 9);
    if (i < NX - 1 && j < NY - 1) { idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); s(k, k + NX + 1, Math.hypot(dx, dy), 0.35); s(k + 1, k + NX, Math.hypot(dx, dy), 0.35); }
    if (i < NX - 1) s(k, k + 1, dx, 1); if (j < NY - 1) s(k, k + NX, dy, 1); if (i < NX - 2) s(k, k + 2, dx * 2, 0.16); if (j < NY - 2) s(k, k + NX * 2, dy * 2, 0.16); }
  q.set(p);
  const iA = Uint16Array.from(ikat, (c) => c[0] * 3), iB = Uint16Array.from(ikat, (c) => c[1] * 3), iP = Float32Array.from(ikat, (c) => c[2]), iK = Float32Array.from(ikat, (c) => c[3] * 0.5);
  let th = 0, vth = 0, tuju = 0, waktu = 0;
  function langkah(dt) {
    waktu += dt; vth = jepit(vth + ((tuju - th) * 22 - vth * 7.4) * dt, -9, 9); th += vth * dt;
    const c = Math.cos(th), s = Math.sin(th), g = -7 * dt * dt, an = 0.5 * Math.sin(waktu * 0.7) + 0.35 * Math.sin(waktu * 1.63 + 1), tn = Math.max(0, 1 - Math.abs(vth) / 3.2), rapi = 2 + 30 * tn * tn;
    for (let k = NX; k < N; k++) { const i = k * 3, x = p[i], y = p[i + 1], z = p[i + 2], w = (0.42 * an + 0.5 * Math.sin(x * 2.2 + y * 1.7 + waktu * 1.9)) * uv[k * 2 + 1] * 1.7, vx = x - q[i], vy = y - q[i + 1], vz = z - q[i + 2], h = (vx * nrm[i] + vy * nrm[i + 1] + vz * nrm[i + 2]) * 0.07, d = (uv[k * 2] - 0.5) * LB;
      q[i] = x; q[i + 1] = y; q[i + 2] = z;
      p[i] = x + vx * 0.985 - h * nrm[i] + (nrm[i] * w + rapi * (d * c - x)) * dt * dt; p[i + 1] = y + vy * 0.985 - h * nrm[i + 1] + g; p[i + 2] = z + vz * 0.985 - h * nrm[i + 2] + (nrm[i + 2] * w + rapi * (-d * s - z)) * dt * dt; }
    for (let i = 0; i < NX; i++) { const u = (i / (NX - 1) - 0.5) * LB * 0.955, z = 0.045 * Math.sin(i * 1.05), k = i * 3; p[k] = q[k] = u * c + z * s; p[k + 1] = q[k + 1] = TG / 2; p[k + 2] = q[k + 2] = -u * s + z * c; }
    const atas = NX * 3;
    for (let r = 0; r < 9; r++) for (let m = 0; m < iP.length; m++) { const a = iA[m], b = iB[m], ta = a < atas, tb = b < atas; if (ta && tb) continue; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6; let f = (l - iP[m]) / l * iK[m]; if (ta || tb) f *= 2; if (!ta) { p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; } if (!tb) { p[b] -= x * f; p[b + 1] -= y * f; p[b + 2] -= z * f; } }
  }
  function normal() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3, l = (j * NX + Math.max(i - 1, 0)) * 3, r = (j * NX + Math.min(i + 1, NX - 1)) * 3, o = (Math.max(j - 1, 0) * NX + i) * 3, b = (Math.min(j + 1, NY - 1) * NX + i) * 3, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[o] - p[b], by = p[o + 1] - p[b + 1], bz = p[o + 2] - p[b + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = Math.hypot(x, y, z) || 1; nrm[k] = x / m; nrm[k + 1] = y / m; nrm[k + 2] = z / m; } }
  const kg = new T.BufferGeometry(); kg.setAttribute('position', new T.BufferAttribute(p, 3)); kg.setAttribute('normal', new T.BufferAttribute(nrm, 3)); kg.setAttribute('uv', new T.BufferAttribute(uvG, 2)); kg.setIndex(idx);
  const mk = (side) => new T.MeshStandardMaterial({ side, roughness: 0.75, toneMapped: false, envMapIntensity: 0.4, color: new T.Color(1.28, 1.28, 1.28) }), mLuar = mk(T.FrontSide), mDalam = mk(T.BackSide);
  for (const m of [mLuar, mDalam]) { const o = jala(kg, m); o.frustumCulled = false; gantung.add(o); }
  const palang = new T.Group(); palang.position.y = TG / 2 + 0.01; { const b = jala(new T.CylinderGeometry(0.035, 0.035, 2.2, 20), bahan.kayu); b.rotation.z = PI / 2; palang.add(b); for (const x of [-1.1, 1.1]) { const o = jala(new T.SphereGeometry(0.06, 20, 14), bahan.kuningan); o.position.x = x; palang.add(o); } } gantung.add(palang);
  const tali = Benang(0.0125, 24), tali2 = Benang(0.0125, 24); gantung.add(tali, tali2);
  // Dinding tak terlihat yang hanya menangkap bayangan
  const dinding = new T.Mesh(new T.PlaneGeometry(40, 30), new T.ShadowMaterial({ opacity: 0.2, color: 0x1b1a1b })); dinding.position.z = -1.15; dinding.receiveShadow = true; dunia.add(dinding);

  const gambar = (u) => new Promise((ok, no) => { const g = new Image(); g.onload = () => ok(g); g.onerror = no; g.src = u; });
  const jadiTekstur = (g, balik) => { const t = tekstur(1024, 1024, (c, w, h) => { const a = 2 / 3, r = g.width / g.height, sw = r > a ? g.height * a : g.width, sh = r > a ? g.height : g.width / a; if (balik) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(g, (g.width - sw) / 2, (g.height - sh) / 2, sw, sh, 0, 0, w, h); }, null, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; };
  // Foto unggahan owner tidak punya sketsa, jadi sketsanya dibuat otomatis di sini
  function sketsa(g) { const w = 480, h = 720, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), a = 2 / 3, r = g.width / g.height, sw = r > a ? g.height * a : g.width, sh = r > a ? g.height : g.width / a; x.drawImage(g, (g.width - sw) / 2, (g.height - sh) / 2, sw, sh, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = d.data[i * 4] * 0.3 + d.data[i * 4 + 1] * 0.59 + d.data[i * 4 + 2] * 0.11;
    let B = L; const rb = 7; for (let k = 0; k < 2; k++) { const H = new Float32Array(w * h), W = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; for (let i = -rb; i <= rb; i++) s += B[y * w + jepit(i, 0, w - 1)]; for (let i = 0; i < w; i++) { H[y * w + i] = s / (2 * rb + 1); s += B[y * w + Math.min(w - 1, i + rb + 1)] - B[y * w + Math.max(0, i - rb)]; } } for (let i = 0; i < w; i++) { let s = 0; for (let y = -rb; y <= rb; y++) s += H[jepit(y, 0, h - 1) * w + i]; for (let y = 0; y < h; y++) { W[y * w + i] = s / (2 * rb + 1); s += H[Math.min(h - 1, y + rb + 1) * w + i] - H[Math.max(0, y - rb) * w + i]; } } B = W; }
    for (let i = 0; i < L.length; i++) { const t = Math.pow(jepit((0.97 - L[i] / (B[i] + 1)) / 0.3), 0.8), X = i % w, Y = (i / w) | 0, gr = X % 60 === 0 || Y % 60 === 0 ? 0.12 : X % 12 === 0 || Y % 12 === 0 ? 0.04 : 0, m = Math.max(t, gr); d.data[i * 4] = 243 - 151 * m; d.data[i * 4 + 1] = 226 - 182 * m; d.data[i * 4 + 2] = 238 - 166 * m; } x.putImageData(d, 0, 0); return c; }
  const karya = opsi.karya.map((k) => ({ ...k })), muat = (i) => { const k = karya[i]; return (k.siap ??= gambar(k.foto).then(async (g) => { k.tL = jadiTekstur(g); k.tD = jadiTekstur(k.pola ? await gambar(k.pola) : sketsa(g), true); }).catch(() => {})); };
  const pasang = (m, t) => { if (t && m.map !== t) { const baru = !m.map; m.map = t; if (baru) m.needsUpdate = true; } };

  // ---------- 4. Kancing ----------
  const kancing = new T.Group(); dunia.add(kancing);
  { const s = new T.Shape(); s.absarc(0, 0, 1.2, 0, PI * 2); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = new T.Path(); l.absarc(x * 0.23, y * 0.23, 0.12, 0, PI * 2, true); s.holes.push(l); }
    const m = new T.MeshPhysicalMaterial({ color: 0xfff0ea, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.75, iridescenceIOR: 1.5, iridescenceThicknessRange: [120, 420] });
    const a = jala(new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 6, curveSegments: 80 }), m); a.position.z = -0.12;
    const b = jala(new T.TorusGeometry(1.13, 0.17, 28, 110), m); b.scale.z = 0.95; kancing.add(a, b);
    const lintas = (x, y, z) => { const o = Benang(0.048, 30, 8); o.atur([V(-x * 0.23, -y * 0.23, -0.2), V(-x * 0.235, -y * 0.235, 0.05), V(-x * 0.16, -y * 0.16, z), V(0, 0, z + 0.02), V(x * 0.16, y * 0.16, z), V(x * 0.235, y * 0.235, 0.05), V(x * 0.23, y * 0.23, -0.2)]); o.material.bumpMap.repeat.set(9, 1); return o; };
    kancing.add(lintas(1, 1, 0.14), lintas(1, -1, 0.19)); }
  const ekor3 = Benang(0.045, 90, 8); ekor3.material.bumpMap.repeat.set(120, 1); kancing.add(ekor3);

  // ---------- 5. Mesin jahit portable (bagian Program) ----------
  const mesin = new T.Group(), mBod = new T.Group(); mesin.add(mBod); dunia.add(mesin);
  const bulat = (pts, r) => { const s = new T.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(r, da / 2, db / 2), p1 = [p[0] + (a[0] - p[0]) / da * rr, p[1] + (a[1] - p[1]) / da * rr], p2 = [p[0] + (b[0] - p[0]) / db * rr, p[1] + (b[1] - p[1]) / db * rr]; i ? s.lineTo(...p1) : s.moveTo(...p1); s.quadraticCurveTo(p[0], p[1], ...p2); } s.closePath(); return s; };
  const ekst = (sh, d, bv, mat) => { const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 12 }); g.translate(0, 0, -d / 2); return jala(g, mat); };
  const cat = (c, r = 0.3) => new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  const mBadan = cat(0xF7F3EF), mAlas = cat(0x8E5670, 0.36), mHitam = cat(0x2E2A2C, 0.32), mLilac = cat(0xE3C6EC, 0.34);
  mBod.add(ekst(bulat([[-1.75, 0], [1.75, 0], [1.75, 0.4], [-1.75, 0.4]], 0.18), 1.18, 0.07, mAlas));
  mBod.add(ekst(bulat([[0.6, 0.3], [1.45, 0.3], [1.45, 1.9], [-1.45, 1.9], [-1.45, 0.95], [-0.85, 0.95], [-0.85, 1.35], [0.6, 1.35]], 0.24), 0.86, 0.13, mBadan));
  { const g = jala(new T.BoxGeometry(2.3, 0.07, 0.02), mLilac); g.position.set(-0.05, 1.63, 0.565); mBod.add(g);
    const h = new T.Shape(); h.moveTo(0, -0.12); h.bezierCurveTo(-0.02, -0.1, -0.16, 0, -0.16, 0.06); h.bezierCurveTo(-0.16, 0.14, -0.06, 0.17, 0, 0.09); h.bezierCurveTo(0.06, 0.17, 0.16, 0.14, 0.16, 0.06); h.bezierCurveTo(0.16, 0, 0.02, -0.1, 0, -0.12);
    const ht = jala(new T.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 }), mAlas); ht.position.set(1.03, 1.08, 0.55); mBod.add(ht);
    const dl = jala(new T.CylinderGeometry(0.19, 0.19, 0.08, 40), mHitam); dl.rotation.x = PI / 2; dl.position.set(1.03, 0.7, 0.58); const kn = jala(new T.SphereGeometry(0.06, 20, 12), mLilac); kn.position.set(1.03, 0.78, 0.63); mBod.add(dl, kn);
    const lp = new T.Mesh(new T.SphereGeometry(0.07, 16, 10), new T.MeshBasicMaterial({ color: 0xfff3d6 })); lp.position.set(-1.38, 0.86, 0.32); lp.scale.y = 0.5; mBod.add(lp);
    for (const [x, c] of [[0.95, 0x8E5670], [0.3, 0x8E8A8C]]) { const pin = jala(new T.CylinderGeometry(0.025, 0.025, 0.5, 10), bahan.baja); pin.position.set(x, 2.15, -0.12); const gl = jala(new T.CylinderGeometry(0.13, 0.13, 0.24, 28), benangMat(14, c)); gl.position.set(x, 2.2, -0.12); const t1 = jala(new T.CylinderGeometry(0.16, 0.16, 0.035, 28), bahan.kayu); t1.position.set(x, 2.08, -0.12); const t2 = t1.clone(); t2.position.y = 2.33; mBod.add(pin, gl, t1, t2); } }
  const roda = new T.Group(); roda.position.set(1.62, 1.45, 0); { const r = jala(new T.CylinderGeometry(0.38, 0.38, 0.16, 48), mHitam); r.rotation.z = PI / 2; const t = jala(new T.TorusGeometry(0.38, 0.035, 12, 48), mLilac); t.rotation.y = PI / 2; t.position.x = 0.04; const n = jala(new T.CylinderGeometry(0.05, 0.05, 0.12, 14), mLilac); n.rotation.z = PI / 2; n.position.set(0.1, 0.24, 0); roda.add(r, t, n); } mBod.add(roda);
  const jarumM = new T.Group(); { const bar = jala(new T.CylinderGeometry(0.045, 0.045, 0.6, 14), bahan.baja); bar.position.y = 0.68; const j = buatJarum(0.42); j.scale.setScalar(1.3); jarumM.add(bar, j); } jarumM.position.set(-1.15, 0.5, 0.12); mBod.add(jarumM);
  { const kaki = jala(new T.BoxGeometry(0.3, 0.035, 0.24), bahan.baja); kaki.position.set(-1.15, 0.51, 0.12); const tg = jala(new T.CylinderGeometry(0.028, 0.028, 0.36, 10), bahan.baja); tg.position.set(-1.0, 0.68, 0.12); mBod.add(kaki, tg); }
  const tuas = jala(new T.BoxGeometry(0.07, 0.24, 0.05), mHitam); tuas.position.set(-0.98, 1.55, 0.6); mBod.add(tuas);
  const motif = (f) => tekstur(256, 128, f, [3, 1.5], true), KAIN = [
    motif((c, w, h) => { c.fillStyle = '#E3C6E8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d2b0d8'; for (let x = 0; x < w; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }),
    motif((c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#cfcacc'; c.lineWidth = 1; for (let x = 0; x <= w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }),
    motif((c, w, h) => { c.fillStyle = '#F1ECE6'; c.fillRect(0, 0, w, h); c.fillStyle = '#A35C7E'; for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { c.beginPath(); c.arc(x + (y / 32 % 2) * 16 + 8, y + 16, 5, 0, PI * 2); c.fill(); } })];
  const WJ = [0x8E5670, 0x2E2A2C, 0xA35C7E], NXm = -1.15, LJ = 0.16, BTS = -1.82, turun = (x) => (x < BTS ? -((x - BTS) ** 2) * 0.85 : 0);
  const kainG = new T.PlaneGeometry(3.05, 1.5, 48, 1); kainG.rotateX(-PI / 2); kainG.translate(-1.07, 0.485, 0.12); { const a = kainG.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + turun(a.getX(i))); kainG.computeVertexNormals(); }
  const kainM = jala(kainG, new T.MeshStandardMaterial({ map: KAIN[0], roughness: 0.9, side: T.DoubleSide })); mBod.add(kainM);
  const JM = 40, jahitM = new T.InstancedMesh(new T.CapsuleGeometry(0.017, 0.1, 4, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), JM); jahitM.castShadow = true; jahitM.frustumCulled = false; mBod.add(jahitM);
  const benangM = Benang(0.009, 48); mBod.add(benangM);
  const lantai = new T.Mesh(new T.PlaneGeometry(10, 6), new T.ShadowMaterial({ opacity: 0.2, color: 0x1b1a1b })); lantai.rotation.x = -PI / 2; lantai.position.y = -0.075; lantai.receiveShadow = true; mesin.add(lantai);
  let mS = 0, mBoost = 0, mTab = 0, kAkhir = -1, yLalu = scrollY; const wJ = new Array(JM).fill(0), mtx = new T.Matrix4(), qJ = new T.Quaternion(), sumbuZ = V(0, 0, 1), pJ = V(), sJ = V(1, 1, 1), cJ = new T.Color();
  const pilihTab = (i) => { mTab = i; mBoost = 7; kainM.material.map = KAIN[i % 3]; benangM.material.color.set(WJ[i % 3]); };
  addEventListener('ds:tab', (e) => pilihTab(e.detail)); pilihTab(0); mBoost = 0;

  // ---------- Progres scroll ----------
  const adegan = ['atas', 'cara-belajar', 'karya', 'kontak'].map((id) => ({ el: $(id), p: 0, babak: [...$(id).querySelectorAll('.babak')], kini: -1 }));
  const [A, B, C, D] = adegan, setBabak = (s, i) => { if (s.kini === i) return; s.kini = i; s.babak.forEach((b, j) => { b.classList.toggle('on', j === i); b.inert = j !== i; }); };
  let W = 1, H = 1, dpr = 1, lebar = true;
  function ukur() { W = innerWidth; H = innerHeight; lebar = W > 820; dpr = Math.min(devicePixelRatio || 1, lebar ? 1.75 : 1.6); R.setPixelRatio(dpr); R.setSize(W, H, false); kam.aspect = W / H; kam.updateProjectionMatrix(); for (const s of adegan) s.r = null; }
  addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) ukur(); }); ukur();

  // ---------- Sentuhan ----------
  const tikus = { x: 0, y: 0, tx: 0, ty: 0 }; let putaran = 0, vPutar = 0, tambah = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tikus.tx = e.clientX / W * 2 - 1; tikus.ty = e.clientY / H * 2 - 1; } }, { passive: true });
  const seret = (el, gerak, lepas) => { let x = null; el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); x = e.clientX; }; el.onpointermove = (e) => { if (x === null) return; gerak(e.clientX - x); x = e.clientX; }; el.onpointerup = el.onpointercancel = () => { x = null; lepas && lepas(); }; };
  seret($('mesin'), (d) => (mBoost = Math.min(12, mBoost + Math.abs(d) * 0.09))); seret($('putar'), (d) => (vPutar = d * 0.55)); seret($('tarik'), (d) => (tambah += d / (H * 0.45) * PI * 0.8), () => (tambah = 0));

  const jarak = (s) => { const r = s.el.getBoundingClientRect(); s.masuk = r.top / H; s.keluar = (H - r.bottom) / H; s.tampak = r.top < H && r.bottom > 0; s.t = jepit(-r.top / (r.height - H)); };
  // posisi tengah benda: kanan di laptop, atas di HP
  const letak = (o, s, x, y, k, g = 1) => { o.position.set(x, y + (-Math.max(0, s.masuk) + Math.max(0, s.keluar)) * TINGGI * g, 0); o.scale.setScalar(k); };
  const v1 = V(), v2 = V();

  let lalu = 0, sisa = 0, hitung = 0, lambat = 0, siap = false;
  function bingkai(t) {
    requestAnimationFrame(bingkai);
    const asli = (t - lalu) / 1000, dt = Math.min(0.05, asli || 0.016); lalu = t;
    adegan.forEach(jarak); const rm = $('mesin').getBoundingClientRect(), mT = rm.bottom > 0 && rm.top < H && rm.height > 0; if (document.hidden || !(mT || adegan.some((s) => s.tampak))) return;
    const lw = TINGGI * W / H, lem = 1 - Math.exp(-dt * 6.5);
    for (const s of adegan) s.p += (s.t - s.p) * (Math.abs(s.t - s.p) > 0.5 ? 1 : lem);
    tikus.x += (tikus.tx - tikus.x) * lem; tikus.y += (tikus.ty - tikus.y) * lem; const w = t / 1000;

    // 1: gulungan diam, kamera masuk ke serat benang, lalu keluar dan benang terurai
    gulung.visible = A.tampak;
    if (A.tampak) { const m = halus(0.16, 0.5, A.p) * (1 - halus(0.72, 1, A.p)), urai = halus(0.6, 1, A.p); vPutar *= Math.exp(-dt * 2.2); putaran += (0.16 + vPutar) * dt + (A.t - A.p) * 0.12;
      const k0 = lebar ? Math.min(1.62, lw / 5.6) : Math.min(0.98, lw / 2.9); letak(gulung, A, campur(lebar ? lw * 0.235 : 0, 0.1, m), campur(lebar ? -0.05 : TINGGI * 0.2, -0.1, m), k0 * campur(1, (lebar ? Math.max(5.6, lw / 1.12) : 4.6) / k0, m));
      gulung.position.z = 0; gulung.rotation.set(0.32 + tikus.y * 0.12 - m * 0.3, tikus.x * 0.2 * (1 - m), campur(-0.2, 0.1, m)); badan.rotation.y = putaran + A.p * 5;
      const lilit = campur(1, 0.42, urai), n = Math.floor(lilit * LILIT * SEG); helai.geometry.setDrawRange(0, n * 42); helai.kurva.getPoint(n / (LILIT * SEG), v1).applyAxisAngle(V(0, 1, 0), badan.rotation.y);
      jarum1.visible = ekor.visible = m < 0.6; jarum1.position.set(1.12, -1.42, 0.32); jarum1.rotation.set(-0.12, 0.4, 0.3 + Math.sin(w * 0.8) * 0.012); jarum1.updateMatrix(); v2.copy(jarum1.mata).applyMatrix4(jarum1.matrix);
      const rr = 0.72, sdt = Math.atan2(v1.z, v1.x), maju = (f) => V(Math.cos(sdt + f) * rr, v1.y + 0.01, Math.sin(sdt + f) * rr); let f = 0.35 - sdt; f = ((f % (PI * 2)) + PI * 2) % (PI * 2); const ttk = [v1.clone()]; for (let i = 1; i <= 8; i++) ttk.push(maju(f * i / 8));
      ttk.push(V(1.25, v1.y - 0.25 + Math.sin(w) * 0.03, 0.62), V(1.75, 0.1, 0.6), V(1.5, -0.45 + Math.sin(w * 0.9) * 0.04, 0.75), v2.clone(), V(v2.x + 0.16, v2.y - 0.5, 0.5), V(1.5, -1.7 - urai, 0.7), V(1.2, -3.6 - urai * 3, 0.6)); if (!lebar) ttk.splice(-3, 3, V(v2.x + 0.35, v2.y - 0.35, 0.5), V(1.9, v2.y - 0.1 - urai, 0.5), V(2.8, v2.y - 0.5 - urai * 3, 0.4)); ekor.atur(ttk); }
    setBabak(A, A.p < 0.17 ? 0 : A.p > 0.4 && A.p < 0.74 ? 1 : -1); $('gulir').style.opacity = A.p > 0.05 ? 0 : 1;

    // 2: jarum menyulam siluet gaun
    ram.visible = B.tampak;
    if (B.tampak) { const k = lebar ? Math.min(1.2, lw / 7.4) : Math.min(0.92, lw / 4.1), j = jepit((B.p - 0.04) / 0.86), x = j * garis.length, i = Math.min(garis.length - 1, Math.floor(x)), f = j >= 1 ? 1 : x - i, a = garis[i], b = garis[Math.min(garis.length - 1, i + 1)], akhir = halus(0.9, 1, B.p);
      letak(ram, B, lebar ? lw * 0.24 : 0, lebar ? -0.3 : TINGGI * 0.19, k * (1 + akhir * 0.06)); ram.rotation.set(campur(-0.62, 0, halus(0, 0.9, B.p)) + tikus.y * 0.08, campur(-0.5, 0.42, halus(0, 0.62, B.p)) * (1 - akhir) + tikus.x * 0.12, campur(0.12, -0.06, B.p));
      tusuk.count = i + (f > 0.5 ? 1 : 0); const turun = Math.sin(f * PI), naik = akhir * 2.4;
      v1.copy(f < 0.5 ? a.a : a.b).lerp(f < 0.5 ? a.b : b.a, f < 0.5 ? f * 2 : f * 2 - 1); jarum2.position.set(v1.x, v1.y, campur(0.16, -0.5, turun) + naik); jarum2.rotation.set(PI / 2 - 0.42, 0, -0.5, 'ZXY'); jarum2.updateMatrix(); v2.copy(jarum2.mata).applyMatrix4(jarum2.matrix);
      const s0 = i ? garis[i - 1].b : a.a; ekor2.material.color.set(a.c); ekor2.atur([V(s0.x, s0.y, 0), V(s0.x, s0.y, 0.06), V(campur(s0.x, v2.x, 0.3) - 0.28, campur(s0.y, v2.y, 0.3) - 0.22, 0.3 + turun * 0.1), V(campur(s0.x, v2.x, 0.75) - 0.2, campur(s0.y, v2.y, 0.75) - 0.12, v2.z * 0.82), v2, V(v2.x + 0.22, v2.y + 0.12, v2.z - 0.15), V(v2.x + 0.5, v2.y - 0.05 + Math.sin(w * 1.3) * 0.03, v2.z - 0.35)]); }
    { const n = B.babak.length; setBabak(B, jepit(Math.floor(B.p * n * 0.999), 0, n - 1)); }

    // 3: kain dua sisi, putaran mengikuti scroll dengan kelembaman
    gantung.visible = C.tampak;
    if (C.tampak || B.p > 0.6) muat(0);
    if (C.tampak) { const n = karya.length * 2 - 1, x = C.p * n, i = Math.min(n, Math.floor(x)), f = x - i, ttk = i + halus(0.3, 0.74, f), ki = jepit(Math.round(ttk) >> 1, 0, karya.length - 1); tuju = ttk * PI + tambah + tikus.x * 0.14;
      if (karya[ki + 1]) muat(ki + 1);
      sisa = Math.min(0.05, sisa + dt); let m = 0; while (sisa >= 1 / 120) { if (m++ % 2 === 0) normal(); langkah(1 / 120); sisa -= 1 / 120; } normal(); kg.attributes.position.needsUpdate = kg.attributes.normal.needsUpdate = true;
      // ganti foto hanya di sisi yang sedang membelakangi
      const u = th / PI, kL = jepit(Math.round(u / 2), 0, karya.length - 1), kD = jepit(Math.round((u - 1) / 2), 0, karya.length - 1); pasang(mLuar, karya[kL].tL); pasang(mDalam, karya[kD].tD);
      const k = lebar ? Math.min(1.56, lw / 4.7) : Math.min(1.0, lw / 2.6); letak(gantung, C, lebar ? lw * 0.235 : 0, lebar ? -0.2 : TINGGI * 0.17, k); palang.rotation.y = th; const c = Math.cos(th), s = Math.sin(th), y = TG / 2 + 0.03; tali.atur([V(-0.6 * c, y, 0.6 * s), V(0, y + 0.26, 0), V(0, y + 4, 0)]); tali2.atur([V(0.6 * c, y, -0.6 * s), V(0.3 * c, y + 0.13, -0.3 * s), V(0, y + 0.26, 0)]);
      const g = (1 - Math.cos(th)) / 2; $('dasar').style.clipPath = `inset(0 0 0 ${((1 - (g < 0.004 ? 0 : g > 0.996 ? 1 : g)) * 100).toFixed(2)}%)`; const dlm = g > 0.5; DSFilm.sisiDalam = g > 0.44; DSFilm.penuh = g > 0.93;
      setBabak(C, dlm ? kD * 2 + 1 : kL * 2); }

    // 4: kancing terpasang
    kancing.visible = D.tampak;
    if (D.tampak) { const k = lebar ? Math.min(1.75, lw / 5.4) : Math.min(1.0, lw / 2.9), d = halus(-0.2, 0.75, D.p - Math.max(0, D.masuk)); letak(kancing, D, lebar ? lw * 0.25 : 0, lebar ? 0 : TINGGI * 0.2, k); kancing.rotation.set(campur(1.5, -0.12, d) + tikus.y * 0.22, campur(-2.2, -0.34, d) + tikus.x * 0.34 + Math.sin(w * 0.6) * 0.04, campur(1.4, 0.2, d));
      ekor3.atur([V(0.23, 0.23, -0.2), V(0.2, 0.3, -0.55), V(0.1, 1.1, -0.8), V(-0.5, 1.75 + Math.sin(w * 0.8) * 0.05, -0.5), V(0.1, 2.3, -0.3), V(0.5, 5, -0.4)]); setBabak(D, D.p - Math.max(0, D.masuk) > -0.45 ? 0 : -1); }

    // 5: mesin jahit mengikuti kotak #mesin di bagian Program
    mesin.visible = mT; const vScroll = Math.abs(scrollY - yLalu) / dt; yLalu = scrollY;
    if (mT) { const k = Math.min(rm.height / H * TINGGI / 2.5, rm.width / W * lw / 4.1), cx = rm.left + rm.width / 2, cy = rm.top + rm.height / 2;
      mesin.position.set((cx / W - 0.5) * lw, (0.5 - cy / H) * TINGGI - 0.95 * k, 0); mesin.scale.setScalar(k); mesin.rotation.set(0.3 + tikus.y * 0.05, -0.42 + tikus.x * 0.14, 0);
      mBoost *= Math.exp(-dt * 1.5); const cepat = 1.2 + mBoost + Math.min(6, vScroll * 0.004); mS += cepat * LJ * dt;
      const fase = mS / LJ, f2 = fase % 1, tY = 0.42 + 0.27 * (0.5 - 0.5 * Math.cos(f2 * PI * 2)); jarumM.position.y = tY; roda.rotation.x = -fase * PI * 2; tuas.position.y = 1.55 + 0.12 * Math.sin(f2 * PI * 2 + 1);
      mBod.position.y = 0.012 * Math.abs(Math.sin(f2 * PI)) * Math.min(1, cepat / 3); KAIN[mTab % 3].offset.x = mS / 3.05 * 3;
      const k0 = Math.floor(fase); for (let i = kAkhir + 1; i <= k0; i++) wJ[((i % JM) + JM) % JM] = mTab; if (k0 - kAkhir > JM) kAkhir = k0 - JM; kAkhir = k0;
      for (let j = 0; j < JM; j++) { const n = k0 - j, x = NXm - (mS - n * LJ) - LJ / 2, ada = x > -2.5 && n >= 0; const sl = x < BTS ? -2 * 0.85 * (x - BTS) : 0;
        qJ.setFromAxisAngle(sumbuZ, PI / 2 + Math.atan(sl)); pJ.set(x, 0.497 + turun(x), 0.12); sJ.setScalar(ada ? 1 : 0); mtx.compose(pJ, qJ, sJ); jahitM.setMatrixAt(j, mtx); jahitM.setColorAt(j, cJ.set(WJ[wJ[((n % JM) + JM) % JM] % 3])); }
      jahitM.instanceMatrix.needsUpdate = true; if (jahitM.instanceColor) jahitM.instanceColor.needsUpdate = true;
      benangM.atur([V(0.95, 2.22, 0.01), V(0.55, 2.13, 0.3), V(-0.45, 2.04, 0.6), V(-0.98, tuas.position.y + 0.12, 0.64), V(-1.06, 1.05, 0.5), V(-1.13, tY + 0.38, 0.22), V(-1.15, tY + 0.12, 0.16)]); }

    dinding.visible = C.tampak || A.tampak && A.p < 0.1 || D.tampak; dinding.position.z = -0.82 * Math.max(0.6, gantung.visible ? gantung.scale.x : D.tampak ? kancing.scale.x : 1.4); dinding.material.opacity = D.tampak ? 0.3 : 0.17;
    R.render(dunia, kam); opsi.tiapBingkai();
    if (!siap) { siap = true; kanvas.classList.add('siap'); }
    // perangkat lambat: turunkan resolusi, bukan kelancaran
    if (asli < 0.2) { hitung++; lambat += asli; if (hitung === 50) { if (lambat / 50 > 0.026 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.8); R.setPixelRatio(dpr); R.setSize(W, H, false); } hitung = lambat = 0; } }
  }
  for (let i = 0; i < 60; i++) { normal(); langkah(1 / 120); }
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); opsi.gagal(); });
  requestAnimationFrame(bingkai);
} };
