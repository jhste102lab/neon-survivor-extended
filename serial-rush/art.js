'use strict';
const Art = (() => {
  const images = {}, frames = {}, tau = 2 * Math.PI;
  const actors = ['hero', 'patron', 'writer', 'deer'];
  async function load() {
    await Promise.all(['cast', 'slate', 'shelves', 'items'].map(async key => {
      const image = images[key] = new Image();
      image.src = `art/${key}.webp${key === 'cast' ? '?mascots' : ''}`;
      await image.decode();
    }));
    const cell = images.cast.width / actors.length;
    for (const [i, kind] of actors.entries()) {
      const poses = frames[kind] = [];
      for (let row = 0; row < 5; ++row) {
        // Downsample once and mirror the poses, not the battlefield.
        for (let dir = 0; dir < 2; ++dir) {
          const c = document.createElement('canvas');
          c.width = c.height = 96;
          const pen = c.getContext('2d');
          pen.imageSmoothingQuality = 'high';
          if (dir) { pen.translate(96, 0); pen.scale(-1, 1); }
          pen.drawImage(images.cast, i * cell, row * cell, cell, cell, 0, 0, 96, 96);
          poses.push(c);
        }
      }
    }
  }
  function actor(ctx, kind, x, y, size, dir, phase, flash = 0, pose) {
    const wave = Math.sin(phase * tau);
    const row = pose === 'hurt' ? 4 : pose === 'attack' ? 3 : pose === 'idle' ? 0 : wave > 0 ? 1 : 2;
    const frame = frames[kind][row * 2 + (row && dir < 0 ? 1 : 0)];
    const lift = pose === 'idle' ? .02 : row === 1 ? .095 : .035;
    const h = size * (1 + .035 * wave);
    const dx = x - size / 2, dy = y + size * .4 - h - Math.max(0, wave) * lift * size;
    ctx.fillStyle = '#0e072876';
    ctx.beginPath();ctx.ellipse(x, y + size * .33, size * .36, size * .1, 0, 0, tau);ctx.fill();
    ctx.drawImage(frame,dx,dy,size,h);
    if (flash > 0) {
      ctx.save();ctx.globalCompositeOperation = 'lighter';ctx.globalAlpha *= Math.min(.88, flash);
      ctx.drawImage(frame,dx,dy,size,h);ctx.restore();
    }
  }
  function floor(c, w, h, x, y, home = false) {
    const span = 432;
    const originX = Math.round(w/2 - x), originY = Math.round(h/2 - y);
    for (let top = (originY % span + span) % span - span; top < h; top += span) {
      for (let left = (originX % span + span) % span - span; left < w; left += span) {
        c.drawImage(images.slate,left,top,span,span);
      }
    }
    const band = Math.round(home ? h*.31 : Math.min(h*.165, 137));
    const run = Math.round(band * 6.44);
    const offset = (Math.round((w - run) / 2 - x * .22) % run + run) % run;
    for (let i = offset-run; i<w; i+=run) c.drawImage(images.shelves,i,0,run,band);
    c.fillStyle='#0b062740';c.fillRect(0,0,w,band+4);
    c.fillStyle='#0b042940';c.fillRect(0,band+4,w,4);
  }
  function preview(ctx, kind, t) {
    const z = (t % 2.25) / 2.25, attack = z > .4;
    const k = Math.max(0, (z-.4)/.6);
    ctx.drawImage(images.slate,0,0,640,640);
    ctx.fillStyle='#100b2d50';ctx.fillRect(0,0,640,320);
    const sy = kind === 'deer' ? 170 : 155;
    actor(ctx,'hero',490,sy,100,-1,t*2,0,'idle');
    if (kind === 'deer') {
      ctx.fillStyle='#ff38514a';ctx.fillRect(123,128,517,84);
      ctx.strokeStyle='#ff835f';ctx.lineWidth=4;ctx.strokeRect(123,128,517,84);
      ctx.strokeStyle='#ffdd8f';ctx.beginPath();
      for (let x=172 + z*195%60;x<640;x+=60) {ctx.moveTo(x-14,151);ctx.lineTo(x+3,170);ctx.lineTo(x-14,189)}ctx.stroke();
    } else {
      for (let i=-2;i<=2;i++) {
        const angle = i * .235;
        const r = 66 + 540 * Math.max(0, k - (kind === 'patron' ? (i+2)*.085 : 0));
        ctx.save();ctx.translate(124+Math.cos(angle)*r, sy+Math.sin(angle)*r);ctx.rotate(angle+t*4);
        const col = kind === 'patron' ? 4 : 5;
        ctx.drawImage(images.items,128*col,0,128,128,-21,-21,42,42);ctx.restore();
      }
    }
    actor(ctx,kind,123 + (kind === 'deer' ? k*610 : 0),sy,118,1,t*3,0,attack?'attack':'idle');
  }
  window.actor = actor;
  return {load, floor, preview};
})();
