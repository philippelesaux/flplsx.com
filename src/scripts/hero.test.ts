// Spec: openspec/specs/hero-carousel/spec.md
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initHero } from './hero';

function buildRoot(count: number): HTMLElement {
    const root = document.createElement('div');
    for (let i = 0; i < count; i++) {
        const slide = document.createElement('div');
        slide.className = 'slide';
        slide.appendChild(document.createElement('button')).className = 'photo-btn';
        root.appendChild(slide);
    }
    return root;
}

function buildLightbox(): HTMLElement {
    return document.createElement('dialog');
}

describe('Requirement: The hero starts with the first image active', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('Scenario: First image is active on load', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root, buildLightbox());
        expect(images[0]!.classList.contains('active')).toBe(true);
        expect(images[1]!.classList.contains('active')).toBe(false);
        expect(images[2]!.classList.contains('active')).toBe(false);
    });
});

describe('Requirement: The hero advances by itself via crossfade', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('Scenario: Slides advance automatically', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root, buildLightbox());
        vi.advanceTimersByTime(5000);
        expect(images[0]!.classList.contains('active')).toBe(false);
        expect(images[1]!.classList.contains('active')).toBe(true);
    });

    it('Scenario: Slides wrap from last to first', () => {
        const root = buildRoot(3);
        const images = Array.from(root.querySelectorAll('.slide'));
        initHero(root, buildLightbox());
        vi.advanceTimersByTime(5000 * 3);
        expect(images[0]!.classList.contains('active')).toBe(true);
        expect(images[1]!.classList.contains('active')).toBe(false);
        expect(images[2]!.classList.contains('active')).toBe(false);
    });

    it('Scenario: A single hero photo stays on screen', () => {
        // WHEN the site owner has chosen only one photo for the hero
        const root = buildRoot(1);
        const image = root.querySelector('.slide')!;
        initHero(root, buildLightbox());
        expect(image.classList.contains('active')).toBe(true);
        expect(vi.getTimerCount()).toBe(0);

        // AND a user views the home page for longer than 5000ms
        vi.advanceTimersByTime(5000);

        // THEN that photo SHALL remain fully visible the whole time, with no fade out or flicker
        expect(image.classList.contains('active')).toBe(true);
    });
});

describe('Requirement: Only the photo on show can be opened', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.useRealTimers();
        document.body.replaceChildren();
    });

    it('Scenario: Every other slide is inert', () => {
        const root = buildRoot(3);
        const inert = (): boolean[] => Array.from(root.children).map(slide => slide.hasAttribute('inert'));
        initHero(root, buildLightbox());
        expect(inert()).toEqual([false, true, true]);
        vi.advanceTimersByTime(5000);
        expect(inert()).toEqual([true, false, true]);
    });

    it('Scenario: Keyboard focus follows the slideshow, but is never taken from elsewhere', () => {
        const root = buildRoot(2);
        const other = document.createElement('button');
        document.body.append(root, other);
        const buttons = root.querySelectorAll<HTMLElement>('.photo-btn');
        initHero(root, buildLightbox());
        buttons[0]!.focus();
        vi.advanceTimersByTime(5000);
        expect(document.activeElement).toBe(buttons[1]);
        other.focus();
        vi.advanceTimersByTime(5000);
        expect(document.activeElement).toBe(other);
    });
});

describe('Requirement: The slideshow pauses while the lightbox is open', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('Scenario: The photo stays, then gets a fresh 5 seconds after closing', () => {
        const root = buildRoot(3);
        const lightbox = buildLightbox();
        const isActive = (i: number): boolean => root.children[i]!.classList.contains('active');
        initHero(root, lightbox);
        vi.advanceTimersByTime(4900);
        lightbox.dispatchEvent(new Event('lightboxopen'));
        vi.advanceTimersByTime(60_000);
        expect(isActive(0)).toBe(true);

        lightbox.dispatchEvent(new Event('close'));
        vi.advanceTimersByTime(4900);
        expect(isActive(0)).toBe(true);
        vi.advanceTimersByTime(100);
        expect(isActive(1)).toBe(true);
    });

    it('Scenario: Teardown stops the slideshow for good', () => {
        const lightbox = buildLightbox();
        const teardown = initHero(buildRoot(2), lightbox);
        teardown();
        lightbox.dispatchEvent(new Event('close'));
        expect(vi.getTimerCount()).toBe(0);
    });
});
