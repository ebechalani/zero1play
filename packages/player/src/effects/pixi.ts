// Confetti made of Zeros and Ones, drawn by the graphics card. Loaded after the game has
// started, because no game needs it.
import 'pixi.js/unsafe-eval'; // Despite its name, this is what lets Pixi work under a strict content security policy.
import { Application, Graphics, Sprite, type Texture } from 'pixi.js';

/** The whole toy box, for places without colours of their own. */
const COLORS = ['#2563eb', '#14b8a6', '#fbbf24', '#ff6b6b', '#8b5cf6', '#5bc45b', '#ff9640'];
const MAX_PARTICLES = 320;

interface Particle {
  sprite: Sprite;
  vx: number;
  vy: number;
  spin: number;
  /** Turning around its own axis makes flat paper glitter. */
  flutter: number;
  gravity: number;
  age: number;
  life: number;
  size: number;
}

export interface Confetti {
  /** A small burst, for example on top of a card. Coordinates are pixels of the layer. */
  burst(x: number, y: number, count?: number): void;
  /** Falls from the upper edge, for the end of a game. */
  rain(): void;
  destroy(): void;
}

const between = (from: number, to: number) => from + Math.random() * (to - from);
const oneOf = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export async function createConfetti(host: HTMLElement, colorsNow: () => readonly string[] | null | undefined): Promise<Confetti> {
  const app = new Application();
  await app.init({
    resizeTo: host,
    backgroundAlpha: 0,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(devicePixelRatio, 2),
    preference: 'webgl',
    autoStart: false,
    sharedTicker: false,
  });
  host.append(app.canvas);

  // White shapes, coloured when they are used.
  const shape = (draw: (g: Graphics) => void): Texture => {
    const graphics = new Graphics();
    draw(graphics);
    const texture = app.renderer.generateTexture({ target: graphics, resolution: 2 });
    graphics.destroy();
    return texture;
  };
  const shapes = [
    shape((g) => g.ellipse(0, 0, 11, 14).stroke({ width: 8, color: 0xffffff })),
    shape((g) => g.roundRect(-5, -15, 10, 30, 5).fill(0xffffff)),
    shape((g) => g.star(0, 0, 5, 15, 7.5).fill(0xffffff)),
    shape((g) => g.circle(0, 0, 6).fill(0xffffff)),
  ];

  let particles: Particle[] = [];
  const add = (particle: Omit<Particle, 'sprite' | 'age'> & { x: number; y: number }) => {
    if (particles.length >= MAX_PARTICLES) return;
    const sprite = new Sprite(oneOf(shapes));
    sprite.anchor.set(0.5);
    sprite.tint = oneOf(colorsNow() ?? COLORS);
    sprite.position.set(particle.x, particle.y);
    sprite.rotation = between(0, Math.PI * 2);
    sprite.scale.set(particle.size);
    app.stage.addChild(sprite);
    particles.push({ ...particle, sprite, age: 0 });
  };

  app.ticker.add(({ deltaMS }) => {
    const seconds = Math.min(deltaMS, 50) / 1000;
    particles = particles.filter((particle) => {
      const { sprite } = particle;
      particle.age += seconds;
      if (particle.age >= particle.life) {
        sprite.destroy();
        return false;
      }
      particle.vx *= 1 - 1.6 * seconds;
      particle.vy = particle.vy * (1 - 1.1 * seconds) + particle.gravity * seconds;
      sprite.x += particle.vx * seconds;
      sprite.y += particle.vy * seconds;
      sprite.rotation += particle.spin * seconds;
      sprite.scale.x = particle.size * Math.cos(particle.age * particle.flutter);
      sprite.alpha = Math.min(1, (particle.life - particle.age) * 3);
      return true;
    });
    // Nothing left to draw: the last picture is empty, and the processor can rest.
    if (particles.length === 0) app.ticker.stop();
  });

  return {
    burst(x, y, count = 16) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + between(-0.2, 0.2);
        const speed = between(180, 420);
        add({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 120,
          spin: between(-5, 5), flutter: between(0, 6), gravity: 520, life: between(0.7, 1.1), size: between(0.45, 0.9),
        });
      }
      app.ticker.start();
    },
    rain() {
      const { width, height } = app.screen;
      const count = Math.min(170, Math.round(width / 7));
      for (let i = 0; i < count; i++) {
        add({
          x: between(0, width), y: between(-height * 0.6, -20), vx: between(-50, 50), vy: between(120, 260),
          spin: between(-3, 3), flutter: between(2, 7), gravity: 160, life: between(3, 5), size: between(0.6, 1.15),
        });
      }
      app.ticker.start();
    },
    destroy() {
      particles = [];
      app.destroy({ removeView: true }, { children: true, texture: true });
    },
  };
}
