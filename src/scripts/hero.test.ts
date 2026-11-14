// Spec: openspec/specs/hero-carousel/spec.md
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initHero } from './hero';

function buildRoot(count: number): HTMLElement {
    const root = document.createElement('div');
    for (let i = 0; i < count; i++) {
        const slide = document.createElement('div');
        slide.className = 'slide';
        root.appendChild(slide);
    }
    return root;
}

describe('Requirement: Carousel initialises with the first image active', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('Scenario: First image is active on load', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root);
        expect(images[0]!.classList.contains('active')).toBe(true);
        expect(images[1]!.classList.contains('active')).toBe(false);
        expect(images[2]!.classList.contains('active')).toBe(false);
    });
});

describe('Requirement: Carousel auto-advances via crossfade', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('Scenario: Slides advance automatically', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root);
        vi.advanceTimersByTime(5000);
        expect(images[0]!.classList.contains('active')).toBe(false);
        expect(images[1]!.classList.contains('active')).toBe(true);
    });

    it('Scenario: Slides wrap from last to first', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root);
        vi.advanceTimersByTime(5000 * 3);
        expect(images[0]!.classList.contains('active')).toBe(true);
        expect(images[1]!.classList.contains('active')).toBe(false);
        expect(images[2]!.classList.contains('active')).toBe(false);
    });

    it('Scenario: A single hero photo stays on screen', () => {
        // WHEN the site owner has chosen only one photo for the hero
        const root = buildRoot(1);
        const image = root.querySelector('.slide')!;
        initHero(root);
        expect(image.classList.contains('active')).toBe(true);
        expect(vi.getTimerCount()).toBe(0);

        // AND a user views the home page for longer than 5000ms
        vi.advanceTimersByTime(5000);

        // THEN that photo SHALL remain fully visible the whole time, with no fade out or flicker
        expect(image.classList.contains('active')).toBe(true);
    });
});
