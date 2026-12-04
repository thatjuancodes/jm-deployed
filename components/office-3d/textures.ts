import { CanvasTexture, SRGBColorSpace } from "three";

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createCanvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Procedural textures require a 2D canvas");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { context, texture };
}

function paintTexture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const { context, texture } = createCanvasTexture(width, height);
  paint(context);
  return texture;
}

export function paintWalnutFloor(widthScale: number, depthScale: number) {
  const width = Math.round(1536 * widthScale);
  const height = Math.round(1024 * depthScale);
  const textureWidth = Math.min(width, 2048);
  const textureHeight = Math.min(height, 2048);
  const random = seededRandom(42);

  return paintTexture(textureWidth, textureHeight, (context) => {
    context.scale(textureWidth / width, textureHeight / height);
    context.fillStyle = "#34231e";
    context.fillRect(0, 0, width, height);

    const rowHeight = 63;
    for (let y = 0; y < height; y += rowHeight) {
      let x = -random() * 410;
      while (x < width) {
        const length = 330 + random() * 310;
        const lightness = 33 + random() * 11;
        const hue = 24 + random() * 8;
        context.save();
        context.beginPath();
        context.rect(x + 1, y + 1, length - 2, rowHeight - 2);
        context.clip();

        const finish = context.createLinearGradient(0, y, 0, y + rowHeight);
        finish.addColorStop(0, `hsl(${hue} 26% ${lightness + 4}%)`);
        finish.addColorStop(0.55, `hsl(${hue} 29% ${lightness}%)`);
        finish.addColorStop(1, `hsl(${hue} 30% ${lightness - 1}%)`);
        context.fillStyle = finish;
        context.fillRect(x, y, length, rowHeight);

        const knotX = x + length * (0.25 + 0.55 * random());
        const knotY = y + rowHeight * (0.25 + 0.5 * random());
        for (let grain = 0; grain < 150; grain++) {
          const base = y + random() * rowHeight;
          const phase = random() * Math.PI * 2;
          const drift = 0.4 + random() * 2.8;
          const bend = base - knotY;
          const ripple = (offset: number) =>
            Math.sin(offset / 91 + phase) * drift +
            Math.sign(bend) * Math.max(0, 8 - Math.abs(bend) * 0.42) *
            Math.exp(-(((offset + x - knotX) / 75) ** 2));

          context.strokeStyle = grain % 4
            ? `rgba(52, 28, 19, ${0.025 + random() * 0.095})`
            : `rgba(228, 172, 127, ${0.035 + random() * 0.12})`;
          context.lineWidth = 0.4 + random() * 1.25;
          context.beginPath();
          for (let offset = 0; offset <= length + 12; offset += 12) {
            const pointY = base + ripple(offset);
            if (offset === 0) context.moveTo(x, pointY);
            else context.lineTo(x + offset, pointY);
          }
          context.stroke();
        }

        for (let ring = 0; ring < 4; ring++) {
          context.strokeStyle = `rgba(54, 29, 21, ${0.27 - ring * 0.045})`;
          context.lineWidth = 0.9;
          context.beginPath();
          context.ellipse(knotX, knotY, 8 + ring * 8, 1 + ring * 1.1, 0.03, 0, Math.PI * 2);
          context.stroke();
        }

        context.fillStyle = "#ffe1b11c";
        context.fillRect(x + 1, y + 1, length - 2, 1);
        context.restore();
        x += length;
      }
    }
  });
}

export function paintWindow(aspectRatio: number) {
  const height = 450;
  const width = Math.round(height * aspectRatio);

  return paintTexture(width, height, (context) => {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#a4bbcf");
    sky.addColorStop(0.54, "#cdd7d8");
    sky.addColorStop(1, "#f2dbba");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const sunX = width * 0.79;
    const sunY = height * 0.42;
    const glow = context.createRadialGradient(sunX, sunY, 8, sunX, sunY, height * 1.12);
    glow.addColorStop(0, "#ffe4b1d6");
    glow.addColorStop(0.38, "#ffd2a078");
    glow.addColorStop(1, "#ffd2a000");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    for (const [x, y, spread, opacity] of [
      [0.16, 0.44, 0.19, 0.41],
      [0.30, 0.50, 0.22, 0.34],
      [0.54, 0.34, 0.16, 0.27],
      [0.91, 0.50, 0.13, 0.41],
    ]) {
      context.save();
      context.translate(x * width, y * height);
      context.scale(spread * width, height * 0.073);
      const cloud = context.createRadialGradient(0, 0, 0, 0, 0, 1);
      cloud.addColorStop(0, `rgba(255, 246, 229, ${opacity})`);
      cloud.addColorStop(1, "#fff6e500");
      context.fillStyle = cloud;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    }

    const random = seededRandom(45);
    for (const [color, base, minHeight, variation] of [
      ["#909aa039", height * 0.99, 22, 54],
      ["#8b939539", height, 14, 37],
    ] as const) {
      context.fillStyle = color;
      for (let x = -24; x < width;) {
        const buildingWidth = 34 + random() * 75;
        const buildingHeight = minHeight + random() * variation;
        context.fillRect(x, base - buildingHeight, buildingWidth, buildingHeight);
        x += buildingWidth + 3 + random() * 12;
      }
    }

    for (const [x, y, reflectionWidth, alpha] of [[0.44, 260, 25, 0.06], [0.82, 282, 64, 0.04]]) {
      context.save();
      context.translate(x * width, y);
      context.rotate(0.36);
      context.fillStyle = `rgba(255, 244, 221, ${alpha})`;
      context.fillRect(-reflectionWidth / 2, -500, reflectionWidth, 1000);
      context.restore();
    }
  });
}

export function paintPlaster() {
  const random = seededRandom(79);
  const size = 512;

  return paintTexture(size, size, (context) => {
    const surface = context.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const mottling = Math.sin(x / 39 + Math.cos(y / 26)) * Math.cos(y / 33) * 4;
        const tone = 239 + mottling + (random() - 0.5) * 21;
        const pixel = (y * size + x) * 4;
        surface.data[pixel] = tone;
        surface.data[pixel + 1] = tone;
        surface.data[pixel + 2] = tone;
        surface.data[pixel + 3] = 255;
      }
    }
    context.putImageData(surface, 0, 0);
  });
}

export function paintContactShadow() {
  return paintTexture(96, 96, (context) => {
    const shadow = context.createRadialGradient(48, 48, 3, 48, 48, 47);
    shadow.addColorStop(0, "#120e0de0");
    shadow.addColorStop(0.45, "#120e0d85");
    shadow.addColorStop(1, "#120e0d00");
    context.fillStyle = shadow;
    context.fillRect(0, 0, 96, 96);
  });
}
