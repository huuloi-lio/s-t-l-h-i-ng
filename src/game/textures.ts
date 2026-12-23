import * as THREE from 'three';

function finishColorTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5a7f46';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 100 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.65)}, ${g + 12}, ${Math.floor(g * 0.48)}, 0.42)`;
    ctx.fillRect(x, y, 4 + Math.random() * 8, 2 + Math.random() * 5);
  }
  return finishColorTex(c, 16, 16, aniso);
}

export function createRoadTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b9ab94';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const v = 155 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgba(${v}, ${v - 14}, ${v - 34}, 0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 7, 3 + Math.random() * 4);
  }
  // subtle edge stripes of packed earth
  ctx.fillStyle = 'rgba(130, 96, 62, 0.25)';
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillRect(0, 236, 256, 20);
  return finishColorTex(c, 12, 1, aniso);
}

export function createAlluvialClayTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#8d5d3d');
  grad.addColorStop(0.28, '#7a472c');
  grad.addColorStop(0.55, '#6a3f28');
  grad.addColorStop(0.78, '#8a684a');
  grad.addColorStop(1, '#4b3424');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal sediment strata lines
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(42,22,10,0.2)' : 'rgba(182,130,90,0.16)';
    ctx.fillRect(0, y + (Math.random() * 3), 256, 3);
  }
  // Soil cracks & pebbles
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(55,30,18,0.35)' : 'rgba(165,120,82,0.28)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 12, 2 + Math.random() * 5);
  }
  return finishColorTex(c, 4, 1, aniso);
}

export function createWaterTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Warm silty Mekong teal-brown gradient
  ctx.fillStyle = '#5c7c72';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 28 + Math.random() * 52;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(150, 184, 175, 0.25)' : 'rgba(72, 92, 76, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 3 + Math.random() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finishColorTex(c, 10, 5, aniso);
}

export function createWhirlpoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
  g.addColorStop(0, 'rgba(22, 34, 30, 0.88)');
  g.addColorStop(0.45, 'rgba(46, 72, 66, 0.55)');
  g.addColorStop(1, 'rgba(92, 124, 114, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(235, 245, 242, 0.65)';
  for (let arm = 0; arm < 4; arm++) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let t = 0; t < 50; t++) {
      const angle = (arm * Math.PI) / 2 + t * 0.16;
      const r = 10 + t * 2.1;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCorrugatedRoofTexture(baseHex: string, aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x + 6, 0, 4, 256);
  }
  // slight weathering
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = 'rgba(92,52,32,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 20, 6 + Math.random() * 14);
  }
  return finishColorTex(c, 2, 2, aniso);
}

export function createBedroomTileTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e8e0cf';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ede6d8' : '#dfd5c3';
      ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  ctx.strokeStyle = '#c2b59e';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finishColorTex(c, 4, 4, aniso);
}

export function createHazardTapeTexture(aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#dc2626';
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 28, 64);
    ctx.lineTo(x + 60, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  return finishColorTex(c, 6, 1, aniso);
}

export function createKhanRanTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 128; i += 16) {
    ctx.fillRect(i, 0, 8, 128);
    ctx.fillStyle = 'rgba(30,41,59,0.55)';
    ctx.fillRect(0, i, 128, 8);
    ctx.fillStyle = '#1e293b';
  }
  return finishColorTex(c, 2, 1, 2);
}

export function createAlarmClockTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 74px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('08:45', 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPhoneScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 220;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, '#0f766e');
  grad.addColorStop(1, '#134e4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 220);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(64, 72, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MÁ', 64, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Đang gọi…', 64, 128);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(38, 178, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(90, 178, 16, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCalendarTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#faf8f4';
  ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 78);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THÁNG 4 / 2017', 128, 48);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 110px serif';
  ctx.fillText('22', 128, 195);
  ctx.fillStyle = '#475569';
  ctx.font = '22px sans-serif';
  ctx.fillText('Thứ Bảy', 128, 255);
  ctx.fillStyle = '#0f766e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Mỹ Hội Đông · An Giang', 128, 290);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHydroMapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(0, 0, 512, 340);
  // river band
  ctx.fillStyle = '#64a2a8';
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.quadraticCurveTo(256, 175, 512, 48);
  ctx.lineTo(512, 165);
  ctx.quadraticCurveTo(256, 265, 0, 145);
  ctx.closePath();
  ctx.fill();
  // scour hole contour rings
  for (let r = 1; r <= 4; r++) {
    ctx.strokeStyle = r <= 2 ? '#b91c1c' : '#1d4ed8';
    ctx.lineWidth = r === 1 ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(245, 162, r * 26, r * 14, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Hố xoáy -22m', 180, 130);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('BẢN ĐỒ THỦY VĂN SÔNG VÀM NAO', 24, 34);
  ctx.font = '16px sans-serif';
  ctx.fillText('Khu vực sạt lở: Bờ lõm Mỹ Hội Đông', 24, 315);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWarningSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CẢNH BÁO', 128, 66);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('KHU VỰC', 128, 112);
  ctx.fillText('SẠT LỞ', 128, 148);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
