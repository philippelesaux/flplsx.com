// Specs: https://github.com/philippelesaux/flplsx.com/issues/2 (lightbox navigation), and from before it
// openspec/specs/image-expand-dialog/spec.md and openspec/specs/grid-entrance-animations/spec.md
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initGallery } from './gallery';

interface VTDocument {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
}

interface ImageData {
    display: string;
    alt: string;
    title: string;
    location: string;
}

interface GalleryFixture {
    gridEl: HTMLElement;
    dialog: HTMLDialogElement;
    thumbBtns: HTMLButtonElement[];
    thumbImgs: HTMLImageElement[];
    dialogImg: HTMLImageElement;
    dialogFallback: HTMLElement;
    dialogTitle: HTMLElement;
    dialogLocation: HTMLElement;
    closeBtn: HTMLButtonElement;
    prevBtn: HTMLButtonElement;
    nextBtn: HTMLButtonElement;
}

function buildGallery(images: ImageData[]): GalleryFixture {
    const gridEl = document.createElement('div');
    const thumbBtns: HTMLButtonElement[] = [];
    const thumbImgs: HTMLImageElement[] = [];

    images.forEach(img => {
        const btn = document.createElement('button');
        btn.className = 'thumb-btn';
        btn.dataset.photo = img.title;
        btn.dataset.display = img.display;
        btn.dataset.alt = img.alt;
        btn.dataset.title = img.title;
        btn.dataset.location = img.location;
        const thumbImg = document.createElement('img');
        thumbImg.className = 'thumb-img';
        btn.appendChild(thumbImg);
        gridEl.appendChild(btn);
        thumbBtns.push(btn);
        thumbImgs.push(thumbImg);
    });

    const dialog = document.createElement('dialog') as HTMLDialogElement;
    dialog.showModal = vi.fn();
    dialog.close = vi.fn();

    const dialogImg = document.createElement('img');
    dialogImg.className = 'dialog-img';

    const dialogFallback = document.createElement('p');
    dialogFallback.className = 'dialog-fallback';
    dialogFallback.hidden = true;

    const dialogTitle = document.createElement('span');
    dialogTitle.className = 'dialog-title';

    const dialogLocation = document.createElement('span');
    dialogLocation.className = 'dialog-location';

    const closeBtn = document.createElement('button');
    closeBtn.dataset.close = '';

    const prevBtn = document.createElement('button');
    prevBtn.dataset.prev = '';

    const nextBtn = document.createElement('button');
    nextBtn.dataset.next = '';

    dialog.append(dialogImg, dialogFallback, dialogTitle, dialogLocation, closeBtn, prevBtn, nextBtn);

    return { gridEl, dialog, thumbBtns, thumbImgs, dialogImg, dialogFallback, dialogTitle, dialogLocation, closeBtn, prevBtn, nextBtn };
}

const TEST_IMAGES: ImageData[] = [
    { display: '/img/a.jpg', alt: 'Image A', title: 'Title A', location: 'Location A' },
    { display: '/img/b.jpg', alt: 'Image B', title: 'Title B', location: 'Location B' },
    { display: '/img/c.jpg', alt: 'Image C', title: 'Title C', location: 'Location C' },
];

// Stands in for `new Image()`, since jsdom never loads images. Photos count as already cached
// (complete as soon as src is set) unless a test holds them back, then settles them itself.
const held = new Set<string>();
let loading: FakeImage[] = [];

class FakeImage extends EventTarget {
    complete = true;
    naturalWidth = 0;
    #src = '';

    get src(): string {
        return this.#src;
    }

    set src(value: string) {
        this.#src = value;
        this.complete = !held.has(value);
        this.naturalWidth = this.complete ? 100 : 0;
        loading.push(this);
    }

    settle(loaded: boolean): void {
        this.complete = true;
        this.naturalWidth = loaded ? 100 : 0;
        this.dispatchEvent(new Event(loaded ? 'load' : 'error'));
    }
}

function requestedSrcs(): string[] {
    return loading.map(img => img.src);
}

async function settlePhoto(image: ImageData, loaded = true): Promise<void> {
    held.delete(image.display);
    loading.filter(img => img.src === image.display && !img.complete).forEach(img => img.settle(loaded));
    await flush();
}

// Lets every already-resolved promise in the script run
async function flush(): Promise<void> {
    await new Promise(resolve => setTimeout(resolve));
}

beforeEach(() => {
    held.clear();
    loading = [];
    vi.stubGlobal('Image', FakeImage);
});

function syncVTMock(): void {
    (document as unknown as VTDocument).startViewTransition = vi.fn((cb: () => void) => {
        cb();
        return { finished: Promise.resolve() };
    });
}

afterEach(() => {
    delete (document as unknown as VTDocument).startViewTransition;
});

describe('Requirement: Thumbnail opens full-size image in a dialog', () => {
    it('Scenario: Thumbnail click opens dialog', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg, dialogTitle, dialogLocation } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        expect(dialog.showModal).toHaveBeenCalled();
        expect(dialogImg.src).toContain(TEST_IMAGES[0]!.display);
        expect(dialogTitle.textContent).toBe(TEST_IMAGES[0]!.title);
        expect(dialogLocation.textContent).toBe(TEST_IMAGES[0]!.location);
    });
});


describe('Requirement: Dialog is dismissible', () => {
    it('Scenario: Close button closes dialog', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, closeBtn } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        closeBtn.click();
        await flush();
        expect(dialog.close).toHaveBeenCalled();
    });

    it('Scenario: Backdrop click closes dialog', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        dialog.click();
        await flush();
        expect(dialog.close).toHaveBeenCalled();
    });

    it('Scenario: Click in image letterbox area closes dialog', async () => {
        // WHEN the user clicks in the transparent letterbox area around the contained image
        // THEN the dialog SHALL close
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();

        // Mock a 400x300 element containing a 100x200 portrait image
        // Portrait image in landscape element → pillarboxed: rendered 150x300, offset 125px left/right
        vi.spyOn(dialogImg, 'getBoundingClientRect').mockReturnValue({
            left: 0, top: 0, width: 400, height: 300,
            right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({})
        });
        Object.defineProperty(dialogImg, 'naturalWidth', { get: () => 100, configurable: true });
        Object.defineProperty(dialogImg, 'naturalHeight', { get: () => 200, configurable: true });

        // Click at x=10 — inside left pillarbox (rendered image starts at x=125)
        dialogImg.dispatchEvent(new MouseEvent('click', { clientX: 10, clientY: 150, bubbles: true }));
        await flush();
        expect(dialog.close).toHaveBeenCalled();
    });

    it('Scenario: Click on the rendered image does not close dialog', async () => {
        // WHEN the user clicks on the actual image content
        // THEN the dialog SHALL remain open
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();

        // Same 400x300 element, 100x200 portrait image — rendered 150x300, starts at x=125
        vi.spyOn(dialogImg, 'getBoundingClientRect').mockReturnValue({
            left: 0, top: 0, width: 400, height: 300,
            right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({})
        });
        Object.defineProperty(dialogImg, 'naturalWidth', { get: () => 100, configurable: true });
        Object.defineProperty(dialogImg, 'naturalHeight', { get: () => 200, configurable: true });
        (dialog.close as ReturnType<typeof vi.fn>).mockClear();

        // Click at x=200 — inside rendered image (x=125 to x=275)
        dialogImg.dispatchEvent(new MouseEvent('click', { clientX: 200, clientY: 150, bubbles: true }));
        await flush();
        expect(dialog.close).not.toHaveBeenCalled();
    });
});

describe('Requirement: View Transitions morph animation on open and close', () => {
    it('Scenario: Escape key close triggers morph animation', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        const cancelEvent = new Event('cancel', { cancelable: true });
        const preventDefaultSpy = vi.spyOn(cancelEvent, 'preventDefault');
        dialog.dispatchEvent(cancelEvent);
        await flush();
        expect(preventDefaultSpy).toHaveBeenCalled();
        expect(dialog.close).toHaveBeenCalled();
    });

    it('Scenario: View Transitions unavailable — dialog opens directly', async () => {
        // No startViewTransition on document — fallback path
        const { gridEl, dialog, thumbBtns } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        expect(dialog.showModal).toHaveBeenCalled();
        const cancelEvent = new Event('cancel', { cancelable: true });
        dialog.dispatchEvent(cancelEvent);
        expect(dialog.close).toHaveBeenCalled();
    });
});

describe('Requirement: Transitioning guard prevents concurrent close calls', () => {
    it('Scenario: Second close attempt during animation is ignored', async () => {
        // Phase 1: open with a sync VT mock so transitioning resets to false after open
        syncVTMock();
        const { gridEl, dialog, thumbBtns, closeBtn } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush(); // openDialog settles, transitioning = false

        // Phase 2: switch to deferred VT mock for closeDialog
        let resolveVT!: () => void;
        (document as unknown as VTDocument).startViewTransition = vi.fn((cb: () => void) => {
            cb();
            return { finished: new Promise<void>(resolve => { resolveVT = resolve; }) };
        });
        (dialog.close as ReturnType<typeof vi.fn>).mockClear();

        // First close — VT callback runs synchronously, dialog.close called once,
        // but .finished is deferred so transitioning stays true
        closeBtn.click();
        expect(dialog.close).toHaveBeenCalledTimes(1);

        // Second close attempt during in-flight transition — no-op
        closeBtn.click();
        await flush();
        expect(dialog.close).toHaveBeenCalledTimes(1);

        // Resolve the transition — transitioning resets to false
        resolveVT();
        await flush();

        // Third close works again
        closeBtn.click();
        expect(dialog.close).toHaveBeenCalledTimes(2);
    });
});

describe('Requirement: Dialog displays the selected image immediately on open', () => {
    it('Scenario: Second open shows new image immediately', async () => {
        // First open — image A
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);

        thumbBtns[0]!.click();
        await flush();

        // Close
        const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-close]')!;
        closeBtn.click();
        await flush();

        // Second open — capture dialogImg.src at the moment startViewTransition is called.
        // It must already contain image B's URL (preloaded before the VT starts),
        // not the previously displayed image A.
        let srcAtVTStart = '';
        (document as unknown as VTDocument).startViewTransition = vi.fn((cb: () => void) => {
            srcAtVTStart = dialogImg.src;
            cb();
            return { finished: Promise.resolve() };
        });

        thumbBtns[1]!.click();
        await flush();

        expect(srcAtVTStart).toContain(TEST_IMAGES[1]!.display);
    });
});

describe('Requirement: Keyboard arrow navigation', () => {
    it('Scenario: ArrowRight navigates to the next photo', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(dialogImg.src).toContain(TEST_IMAGES[1]!.display);
    });

    it('Scenario: ArrowLeft navigates to the previous photo', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[1]!.click();
        await flush();
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(dialogImg.src).toContain(TEST_IMAGES[0]!.display);
    });

    it('Scenario: Navigation wraps at boundaries', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[2]!.click();
        await flush();
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(dialogImg.src).toContain(TEST_IMAGES[0]!.display);
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(dialogImg.src).toContain(TEST_IMAGES[2]!.display);
    });
});

interface MockTouchEvent extends Event {
    touches: { clientX: number; clientY: number }[];
    changedTouches: { clientX: number; clientY: number }[];
}

function dispatchSwipe(target: EventTarget, dx: number, dy = 0): void {
    const startX = 200, startY = 200;
    const mkEvent = (type: string, touches: object[], changedTouches: object[]): MockTouchEvent => {
        const e = new Event(type, { bubbles: true }) as MockTouchEvent;
        Object.defineProperty(e, 'touches', { value: touches });
        Object.defineProperty(e, 'changedTouches', { value: changedTouches });
        return e;
    };
    target.dispatchEvent(mkEvent('touchstart', [{ clientX: startX, clientY: startY }], []));
    target.dispatchEvent(mkEvent('touchend', [], [{ clientX: startX + dx, clientY: startY + dy }]));
}

describe('Requirement: Swipe gesture navigation', () => {
    it('Scenario: Swipe left navigates to the next photo', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        dispatchSwipe(dialog, -80);
        expect(dialogImg.src).toContain(TEST_IMAGES[1]!.display);
    });

    it('Scenario: Swipe right navigates to the previous photo', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[1]!.click();
        await flush();
        dispatchSwipe(dialog, 80);
        expect(dialogImg.src).toContain(TEST_IMAGES[0]!.display);
    });

    it('Scenario: Vertical swipe does not navigate', async () => {
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogImg } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        dispatchSwipe(dialog, 20, 100);
        expect(dialogImg.src).toContain(TEST_IMAGES[0]!.display);
    });
});

describe('Requirement: Screen reader navigation', () => {
    it('Scenario: Navigation announces new photo to screen readers', async () => {
        // aria-live="polite" on .dialog-meta means the browser announces when
        // textContent changes — here we verify the DOM updates on navigate
        syncVTMock();
        const { gridEl, dialog, thumbBtns, dialogTitle, dialogLocation } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        thumbBtns[0]!.click();
        await flush();
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(dialogTitle.textContent).toBe(TEST_IMAGES[1]!.title);
        expect(dialogLocation.textContent).toBe(TEST_IMAGES[1]!.location);
    });

    it('Scenario: Previous and next controls are reachable by screen readers', () => {
        const { gridEl, dialog, prevBtn, nextBtn } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        expect(dialog.contains(prevBtn)).toBe(true);
        expect(dialog.contains(nextBtn)).toBe(true);
    });
});

describe('Requirement: A photo and its caption always change together', () => {
    const PHOTOS: ImageData[] = [
        ...TEST_IMAGES,
        { display: '/img/d.jpg', alt: 'Image D', title: 'Title D', location: 'Location D' },
        { display: '/img/e.jpg', alt: 'Image E', title: 'Title E', location: 'Location E' },
    ];

    function expectShown({ dialogImg, dialogFallback, dialogTitle, dialogLocation }: GalleryFixture, image: ImageData): void {
        expect(dialogImg.getAttribute('src')).toBe(image.display);
        expect(dialogImg.alt).toBe(image.alt);
        expect(dialogImg.hidden).toBe(false);
        expect(dialogFallback.hidden).toBe(true);
        expect(dialogTitle.textContent).toBe(image.title);
        expect(dialogLocation.textContent).toBe(image.location);
    }

    async function openFirst(images: ImageData[]): Promise<GalleryFixture> {
        syncVTMock();
        const gallery = buildGallery(images);
        initGallery(gallery.gridEl, gallery.dialog, null);
        gallery.thumbBtns[0]!.click();
        await flush();
        return gallery;
    }

    it('keeps the current photo and caption until the next photo has loaded', async () => {
        held.add('/img/b.jpg');
        const gallery = await openFirst(PHOTOS);
        gallery.nextBtn.click();
        await flush();
        expectShown(gallery, PHOTOS[0]!);
        await settlePhoto(PHOTOS[1]!);
        expectShown(gallery, PHOTOS[1]!);
    });

    it('goes straight to the last photo asked for, whatever order photos load in', async () => {
        held.add('/img/b.jpg').add('/img/c.jpg').add('/img/d.jpg');
        const gallery = await openFirst(PHOTOS);
        gallery.nextBtn.click();
        gallery.nextBtn.click();
        gallery.nextBtn.click();
        await settlePhoto(PHOTOS[2]!);
        expectShown(gallery, PHOTOS[0]!);
        await settlePhoto(PHOTOS[3]!);
        expectShown(gallery, PHOTOS[3]!);
        await settlePhoto(PHOTOS[1]!);
        expectShown(gallery, PHOTOS[3]!);
    });

    it('shows the description in place of a photo that fails to load, and moves on from it', async () => {
        held.add('/img/b.jpg');
        const gallery = await openFirst(PHOTOS);
        gallery.nextBtn.click();
        await settlePhoto(PHOTOS[1]!, false);
        expect(gallery.dialogImg.hidden).toBe(true);
        expect(gallery.dialogImg.hasAttribute('src')).toBe(false);
        expect(gallery.dialogFallback.hidden).toBe(false);
        expect(gallery.dialogFallback.textContent).toBe('Image B');
        expect(gallery.dialogTitle.textContent).toBe('Title B');
        gallery.nextBtn.click();
        await flush();
        expectShown(gallery, PHOTOS[2]!);
    });

    it('opens the lightbox only once its photo has loaded', async () => {
        held.add('/img/a.jpg');
        const gallery = await openFirst(PHOTOS);
        expect(gallery.dialog.showModal).not.toHaveBeenCalled();
        await settlePhoto(PHOTOS[0]!);
        expect(gallery.dialog.showModal).toHaveBeenCalled();
        expectShown(gallery, PHOTOS[0]!);
    });

    it('loads the photos on either side ahead of time, on open and after each move', async () => {
        const gallery = await openFirst(PHOTOS);
        expect(requestedSrcs().sort()).toEqual(['/img/a.jpg', '/img/b.jpg', '/img/e.jpg']);
        gallery.nextBtn.click();
        await flush();
        expect(requestedSrcs().sort()).toEqual(['/img/a.jpg', '/img/b.jpg', '/img/c.jpg', '/img/e.jpg']);
    });
});

describe('Requirement: Closing lands on the photo that was on screen', () => {
    // Opens the first photo, attached to the page so that focus works
    async function openFirst(): Promise<GalleryFixture & { scrolls: ReturnType<typeof vi.fn>[] }> {
        const gallery = buildGallery(TEST_IMAGES);
        document.body.replaceChildren(gallery.gridEl, gallery.dialog);
        // jsdom has no scrollIntoView
        const scrolls = gallery.thumbBtns.map(btn => {
            const scroll = vi.fn();
            btn.scrollIntoView = scroll;
            return scroll;
        });
        initGallery(gallery.gridEl, gallery.dialog, null);
        gallery.thumbBtns[0]!.click();
        await flush();
        return { ...gallery, scrolls };
    }

    function placeThumb(btn: HTMLButtonElement, top: number): void {
        vi.spyOn(btn, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 100, 100));
    }

    afterEach(() => document.body.replaceChildren());

    it('moves focus to the thumbnail of the last photo shown', async () => {
        syncVTMock();
        const { thumbBtns, nextBtn, closeBtn } = await openFirst();
        nextBtn.click();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(thumbBtns[1]);
    });

    it('does the same without view transitions', async () => {
        const { thumbBtns, nextBtn, closeBtn, scrolls } = await openFirst();
        placeThumb(thumbBtns[1]!, 5000);
        nextBtn.click();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(thumbBtns[1]);
        expect(scrolls[1]).toHaveBeenCalled();
    });

    it.each([
        ['below the window', 5000],
        ['above the window', -500],
        ['partly cut off', window.innerHeight - 50],
    ])('scrolls to a thumbnail that is %s', async (_where, top) => {
        syncVTMock();
        const { thumbBtns, nextBtn, closeBtn, scrolls } = await openFirst();
        placeThumb(thumbBtns[1]!, top);
        nextBtn.click();
        closeBtn.click();
        await flush();
        expect(scrolls[1]).toHaveBeenCalledWith({ block: 'center', behavior: 'instant' });
    });

    it('treats a thumbnail under the fixed nav as out of view', async () => {
        syncVTMock();
        const { thumbBtns, nextBtn, closeBtn, scrolls } = await openFirst();
        thumbBtns[1]!.style.scrollMarginTop = '64px';
        placeThumb(thumbBtns[1]!, 30);
        nextBtn.click();
        closeBtn.click();
        await flush();
        expect(scrolls[1]).toHaveBeenCalled();
    });

    it('leaves the page where it is when the thumbnail is fully in view', async () => {
        syncVTMock();
        const { thumbBtns, nextBtn, closeBtn, scrolls } = await openFirst();
        placeThumb(thumbBtns[1]!, 200);
        nextBtn.click();
        closeBtn.click();
        await flush();
        scrolls.forEach(scroll => expect(scroll).not.toHaveBeenCalled());
    });

    it('drops a photo that is still loading', async () => {
        syncVTMock();
        held.add('/img/b.jpg');
        const { thumbBtns, dialogImg, dialogTitle, nextBtn, closeBtn } = await openFirst();
        nextBtn.click();
        closeBtn.click();
        await settlePhoto(TEST_IMAGES[1]!);
        expect(document.activeElement).toBe(thumbBtns[0]);
        expect(dialogImg.getAttribute('src')).toBe('/img/a.jpg');
        expect(dialogTitle.textContent).toBe('Title A');
    });

    it('ignores navigation once closing has begun', async () => {
        syncVTMock();
        const { thumbBtns, dialogImg, nextBtn, closeBtn } = await openFirst();
        // Real browsers run the callback a moment after startViewTransition is called
        let runCallback!: () => void;
        (document as unknown as VTDocument).startViewTransition = vi.fn((cb: () => void) => {
            runCallback = cb;
            return { finished: new Promise<void>(() => {}) };
        });
        closeBtn.click();
        nextBtn.click();
        runCallback();
        await flush();
        expect(dialogImg.getAttribute('src')).toBe('/img/a.jpg');
        expect(document.activeElement).toBe(thumbBtns[0]);
    });

    it('has already revealed and loaded a thumbnail that was never scrolled into view', async () => {
        syncVTMock();
        const { thumbImgs, nextBtn } = await openFirst();
        thumbImgs[1]!.loading = 'lazy';
        nextBtn.click();
        await flush();
        expect(thumbImgs[1]!.classList.contains('visible')).toBe(true);
        expect(thumbImgs[1]!.loading).toBe('eager');
    });
});

describe('Requirement: Hero photos open the lightbox', () => {
    // The hero shows photo C, then photo A
    function buildGalleryWithHero(): GalleryFixture & { heroBtns: HTMLButtonElement[] } {
        const gallery = buildGallery(TEST_IMAGES);
        const heroEl = document.createElement('div');
        const heroBtns = [TEST_IMAGES[2]!, TEST_IMAGES[0]!].map(img => {
            const btn = document.createElement('button');
            btn.className = 'photo-btn';
            btn.dataset.photo = img.title;
            heroEl.appendChild(btn);
            return btn;
        });
        document.body.replaceChildren(heroEl, gallery.gridEl, gallery.dialog);
        initGallery(gallery.gridEl, gallery.dialog, heroEl);
        return { ...gallery, heroBtns };
    }

    let scrollIntoView: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        scrollIntoView = vi.fn();
        HTMLElement.prototype.scrollIntoView = scrollIntoView as unknown as HTMLElement['scrollIntoView'];
    });

    afterEach(() => {
        document.body.replaceChildren();
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    });

    it('Scenario: A hero photo opens, and next follows the gallery order', async () => {
        const { heroBtns, dialog, dialogTitle, prevBtn } = buildGalleryWithHero();
        heroBtns[0]!.click();
        await flush();
        expect(dialog.showModal).toHaveBeenCalled();
        expect(dialogTitle.textContent).toBe('Title C');
        prevBtn.click();
        await flush();
        expect(dialogTitle.textContent).toBe('Title B');
    });

    it('Scenario: Closing on the same photo returns to the hero without scrolling', async () => {
        const { heroBtns, closeBtn } = buildGalleryWithHero();
        // Partly off screen, which would make a thumbnail scroll into view
        vi.spyOn(heroBtns[0]!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -200, 100, 100));
        heroBtns[0]!.click();
        await flush();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(heroBtns[0]);
        expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('Scenario: The photo grows out of the hero and shrinks back into it', async () => {
        const { heroBtns, thumbBtns, closeBtn } = buildGalleryWithHero();
        const nameOf = (el: HTMLElement): string => el.style.getPropertyValue('view-transition-name');
        const setProperty = vi.spyOn(heroBtns[0]!.style, 'setProperty');
        const thumbSetProperty = vi.spyOn(thumbBtns[2]!.style, 'setProperty');
        syncVTMock();
        heroBtns[0]!.click();
        await flush();
        expect(setProperty).toHaveBeenCalledTimes(1);
        closeBtn.click();
        await flush();
        expect(setProperty).toHaveBeenCalledTimes(2);
        expect(setProperty).toHaveBeenLastCalledWith('view-transition-name', 'active-photo');
        expect(thumbSetProperty).not.toHaveBeenCalled();
        expect(nameOf(heroBtns[0]!)).toBe('');
    });

    it('Scenario: Closing on another photo lands on its thumbnail, even if the hero has it too', async () => {
        const { heroBtns, thumbBtns, nextBtn, closeBtn } = buildGalleryWithHero();
        heroBtns[0]!.click();
        await flush();
        nextBtn.click();
        await flush();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(thumbBtns[0]);
    });

    it('Scenario: Coming back to the opened photo before closing returns to the hero', async () => {
        const { heroBtns, nextBtn, prevBtn, closeBtn } = buildGalleryWithHero();
        heroBtns[0]!.click();
        await flush();
        nextBtn.click();
        await flush();
        prevBtn.click();
        await flush();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(heroBtns[0]);
    });

    it('Scenario: A photo opened from the gallery closes to the gallery, even after one from the hero', async () => {
        const { heroBtns, thumbBtns, closeBtn } = buildGalleryWithHero();
        heroBtns[0]!.click();
        await flush();
        closeBtn.click();
        await flush();
        thumbBtns[2]!.click();
        await flush();
        closeBtn.click();
        await flush();
        expect(document.activeElement).toBe(thumbBtns[2]);
    });

    it('Scenario: The browser closing the lightbox itself still lands on the photo that was on screen', async () => {
        // Browsers do this when Escape is pressed twice while the lightbox is still opening
        const { heroBtns, thumbBtns, dialog, nextBtn } = buildGalleryWithHero();
        heroBtns[0]!.click();
        await flush();
        nextBtn.click();
        await flush();
        dialog.dispatchEvent(new Event('close'));
        expect(document.activeElement).toBe(thumbBtns[0]);
    });

    it('Scenario: The lightbox announces it is opening before the photo has loaded', () => {
        const { heroBtns, dialog } = buildGalleryWithHero();
        held.add(TEST_IMAGES[2]!.display);
        const onOpen = vi.fn();
        dialog.addEventListener('lightboxopen', onOpen);
        heroBtns[0]!.click();
        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(dialog.showModal).not.toHaveBeenCalled();
    });
});

describe('Requirement: Portfolio grid images fade in on scroll', () => {
    let capturedObserverCb: IntersectionObserverCallback;
    const mockUnobserve = vi.fn();

    beforeEach(() => {
        mockUnobserve.mockClear();
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(cb: IntersectionObserverCallback) {
                    capturedObserverCb = cb;
                }
                observe = vi.fn();
                unobserve = mockUnobserve;
                disconnect = vi.fn();
            },
        );
    });

    it('Scenario: Image gains visible class when intersecting', () => {
        const { gridEl, dialog, thumbImgs } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        const entry = { isIntersecting: true, target: thumbImgs[0]! } as unknown as IntersectionObserverEntry;
        capturedObserverCb([entry], {} as IntersectionObserver);
        expect(thumbImgs[0]!.classList.contains('visible')).toBe(true);
    });

    it('Scenario: Observer stops watching after first intersection', () => {
        const { gridEl, dialog, thumbImgs } = buildGallery(TEST_IMAGES);
        initGallery(gridEl, dialog, null);
        const entry = { isIntersecting: true, target: thumbImgs[0]! } as unknown as IntersectionObserverEntry;
        capturedObserverCb([entry], {} as IntersectionObserver);
        expect(mockUnobserve).toHaveBeenCalledWith(thumbImgs[0]!);
    });
});
