import { describe, it, expect } from 'vitest';
import { ParticleSystem } from '@ts/physics/model';
import { PhysicsUtils } from '@ts/physics/utils';
import { Random } from '@ts/random/model';

describe('PhysicsUtils', () => {
	it('fades a force from the center to the radius', () => {
		expect(PhysicsUtils.falloff(0, 100)).toBe(1);
		expect(PhysicsUtils.falloff(50, 100)).toBe(0.5);
		expect(PhysicsUtils.falloff(100, 100)).toBe(0);
	});

	it('pulls toward the target and pushes away with a negative strength', () => {
		expect(PhysicsUtils.pull({ x: 0, y: 0 }, { x: 100, y: 0 }, 200, 200)).toEqual({ x: 100, y: 0 });
		expect(PhysicsUtils.pull({ x: 0, y: 0 }, { x: 100, y: 0 }, -200, 200).x).toBeLessThan(0);
		expect(PhysicsUtils.pull({ x: 0, y: 0 }, { x: 500, y: 0 }, 200, 200)).toEqual({ x: 0, y: 0 });
	});

	it('loses speed to friction over time', () => {
		expect(PhysicsUtils.damp(100, 0.5, 1)).toBe(50);
		expect(PhysicsUtils.damp(100, 0, 3)).toBe(100);
	});
});

describe('ParticleSystem', () => {
	it('falls with gravity', () => {
		const system = new ParticleSystem({ gravity: { x: 0, y: 100 }, friction: 0 });
		const particle = system.add({ x: 0, y: 0 });
		system.step(1);
		expect(particle.vy).toBeCloseTo(100);
		expect(particle.y).toBeGreaterThan(0);
	});

	it('bounces off the bounds keeping the restitution share', () => {
		const system = new ParticleSystem({ bounds: { width: 100, height: 100 }, friction: 0, restitution: 0.5 });
		const particle = system.add({ x: 98, y: 50, vx: 200, radius: 2 });
		system.step(0.05);
		expect(particle.x).toBeLessThanOrEqual(98);
		expect(particle.vx).toBeCloseTo(-100);
	});

	it('removes particles whose life ran out', () => {
		const system = new ParticleSystem();
		system.add({ x: 0, y: 0, life: 0.5 });
		system.add({ x: 0, y: 0 });
		system.step(1);
		expect(system.particles).toHaveLength(1);
	});

	it('drops the oldest particle past the capacity', () => {
		const system = new ParticleSystem({ capacity: 2 });
		system.add({ x: 1, y: 0 });
		system.add({ x: 2, y: 0 });
		system.add({ x: 3, y: 0 });
		expect(system.particles.map((particle) => particle.x)).toEqual([2, 3]);
	});

	it('bursts the same way with the same seed', () => {
		const first = new ParticleSystem().burst({ x: 0, y: 0 }, { count: 5, speed: [10, 20], random: new Random(4) });
		const second = new ParticleSystem().burst({ x: 0, y: 0 }, { count: 5, speed: [10, 20], random: new Random(4) });
		expect(first.map((particle) => particle.vx)).toEqual(second.map((particle) => particle.vx));
		expect(first).toHaveLength(5);
	});

	it('attracts and repels, lighter particles moving more', () => {
		const system = new ParticleSystem({ friction: 0 });
		const light = system.add({ x: 0, y: 0, mass: 1 });
		const heavy = system.add({ x: 0, y: 0, mass: 4 });
		system.attract({ x: 100, y: 0 }, 400, 200, 0.1);
		expect(light.vx).toBeGreaterThan(heavy.vx);
		expect(heavy.vx).toBeGreaterThan(0);
		system.clear();
		const away = system.add({ x: 0, y: 0 });
		system.attract({ x: 100, y: 0 }, -400, 200, 0.1);
		expect(away.vx).toBeLessThan(0);
	});

	it('splits a long step so nothing crosses a wall', () => {
		const system = new ParticleSystem({ bounds: { width: 100, height: 100 }, friction: 0 });
		const particle = system.add({ x: 90, y: 50, vx: 5000 });
		system.step(1);
		expect(particle.x).toBeGreaterThanOrEqual(0);
		expect(particle.x).toBeLessThanOrEqual(100);
	});
});
