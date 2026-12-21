interface GalleryImage {
    src: string;
    alt: string;
    title: string;
    location: string;
}

type VTDocument = Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

function setVTName(el: HTMLElement, name: string): void {
    if (name) {
        el.style.setProperty('view-transition-name', name);
    } else {
        el.style.removeProperty('view-transition-name');
    }
}

function hasFailed(photo: HTMLImageElement): boolean {
    return photo.complete && photo.naturalWidth === 0;
}

async function settled(photo: HTMLImageElement, signal: AbortSignal): Promise<void> {
    await new Promise<void>(resolve => {
        photo.addEventListener('load', () => resolve(), { signal, once: true });
        photo.addEventListener('error', () => resolve(), { signal, once: true });
    });
}

// Returns a function that starts loading a photo, or hands back the one already loading or loaded.
// Holding on to loaded photos keeps them cached, so the lightbox can swap them in instantly.
function createPhotoLoader(): (src: string) => HTMLImageElement {
    const photos = new Map<string, HTMLImageElement>();

    return (src) => {
        const existing = photos.get(src);
        if (existing && !hasFailed(existing)) return existing;
        const photo = new Image();
        photo.src = src;
        photos.set(src, photo);
        return photo;
    };
}

export function initGallery(
    gridEl: HTMLElement,
    dialog: HTMLDialogElement,
    heroEl: HTMLElement | null,
): () => void {
    const dialogImg = dialog.querySelector<HTMLImageElement>('.dialog-img')!;
    const dialogFallback = dialog.querySelector<HTMLElement>('.dialog-fallback')!;
    const dialogTitle = dialog.querySelector<HTMLElement>('.dialog-title')!;
    const dialogLocation = dialog.querySelector<HTMLElement>('.dialog-location')!;
    const buttons = Array.from(gridEl.querySelectorAll<HTMLButtonElement>('.thumb-btn'));
    const thumbImgs = buttons.map(btn => btn.querySelector<HTMLImageElement>('.thumb-img')!);
    const heroBtns = Array.from(heroEl?.querySelectorAll<HTMLButtonElement>('.photo-btn') ?? []);
    const doc = document as VTDocument;
    const ac = new AbortController();
    const { signal } = ac;

    const images: GalleryImage[] = buttons.map(btn => ({
        src: btn.dataset.display ?? '',
        alt: btn.dataset.alt ?? '',
        title: btn.dataset.title ?? '',
        location: btn.dataset.location ?? '',
    }));

    const loadPhoto = createPhotoLoader();

    let opened: { from: HTMLElement; index: number } | null = null;
    let currentIndex = 0;
    let requestedIndex = 0;
    let transitioning = false;
    let closing = false;

    function wrap(index: number): number {
        return (index + images.length) % images.length;
    }

    // Closing usually shrinks the photo into its thumbnail, which may never have been scrolled into view
    function revealThumb(index: number): void {
        const thumb = thumbImgs[index]!;
        thumb.loading = 'eager';
        thumb.classList.add('visible');
    }

    // Back to where the photo was opened from, or to its thumbnail after moving to another photo
    function closingTarget(): HTMLElement {
        return opened?.index === currentIndex ? opened.from : buttons[currentIndex]!;
    }

    function returnTo(btn: HTMLElement): void {
        if (heroEl?.contains(btn)) {
            btn.focus({ preventScroll: true });
            return;
        }
        const { top, bottom } = btn.getBoundingClientRect();
        const navClearance = parseFloat(getComputedStyle(btn).scrollMarginTop) || 0;
        if (top < navClearance || bottom > window.innerHeight) {
            btn.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        btn.focus({ preventScroll: true });
    }

    // Only call this with a photo that has loaded or failed, so it never sits under the wrong caption
    function show(index: number, photo: HTMLImageElement): void {
        const img = images[index]!;
        const failed = hasFailed(photo);
        currentIndex = index;
        if (failed) {
            dialogImg.removeAttribute('src');
        } else {
            dialogImg.src = img.src;
        }
        dialogImg.alt = img.alt;
        dialogImg.hidden = failed;
        dialogFallback.textContent = img.alt;
        dialogFallback.hidden = !failed;
        dialogTitle.textContent = img.title;
        dialogLocation.textContent = img.location;

        revealThumb(index);
        loadPhoto(images[wrap(index + 1)]!.src);
        loadPhoto(images[wrap(index - 1)]!.src);
    }

    async function showWhenReady(index: number): Promise<void> {
        requestedIndex = index;
        const photo = loadPhoto(images[index]!.src);
        if (!photo.complete) await settled(photo, signal);
        // Another photo may have been asked for while this one was loading
        if (requestedIndex === index) show(index, photo);
    }

    async function openDialog(index: number, from: HTMLElement): Promise<void> {
        if (transitioning) return;
        transitioning = true;
        opened = { from, index };
        dialog.dispatchEvent(new Event('lightboxopen'));
        buttons.forEach(btn => setVTName(btn, ''));
        setVTName(dialogImg, '');
        await showWhenReady(index);

        if (doc.startViewTransition) {
            setVTName(from, 'active-photo');
            await doc.startViewTransition(() => {
                setVTName(from, '');
                dialog.showModal();
                setVTName(dialogImg, 'active-photo');
            }).finished;
            setVTName(dialogImg, '');
            transitioning = false;
        } else {
            dialog.showModal();
            transitioning = false;
        }
    }

    async function closeDialog(): Promise<void> {
        if (transitioning) return;
        closing = true;
        requestedIndex = currentIndex;
        const target = closingTarget();
        if (doc.startViewTransition) {
            transitioning = true;
            setVTName(dialogImg, 'active-photo');
            await doc.startViewTransition(() => {
                setVTName(dialogImg, '');
                setVTName(target, 'active-photo');
                dialog.close();
                returnTo(target);
            }).finished;
            setVTName(target, '');
            transitioning = false;
        } else {
            dialog.close();
            returnTo(target);
        }
        closing = false;
    }

    function navigate(delta: number): void {
        if (!closing) showWhenReady(wrap(requestedIndex + delta));
    }

    buttons.forEach((btn, i) => {
        btn.addEventListener('click', () => openDialog(i, btn), { signal });
    });

    heroBtns.forEach(btn => {
        const index = buttons.findIndex(thumb => thumb.dataset.photo === btn.dataset.photo);
        if (index !== -1) btn.addEventListener('click', () => openDialog(index, btn), { signal });
    });

    dialog.querySelector('[data-close]')!.addEventListener('click', closeDialog, { signal });
    dialog.querySelector('[data-prev]')!.addEventListener('click', () => navigate(-1), { signal });
    dialog.querySelector('[data-next]')!.addEventListener('click', () => navigate(1), { signal });

    dialog.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft') navigate(-1);
        if (e.key === 'ArrowRight') navigate(1);
    }, { signal });

    let touchStartX = 0;
    let touchStartY = 0;

    dialog.addEventListener('touchstart', (e: TouchEvent) => {
        touchStartX = e.touches[0]!.clientX;
        touchStartY = e.touches[0]!.clientY;
    }, { signal, passive: true });

    dialog.addEventListener('touchend', (e: TouchEvent) => {
        const dx = e.changedTouches[0]!.clientX - touchStartX;
        const dy = e.changedTouches[0]!.clientY - touchStartY;
        if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return;
        navigate(dx > 0 ? -1 : 1);
    }, { signal, passive: true });

    dialog.addEventListener('click', (e: MouseEvent) => {
        if (e.target === dialog) closeDialog();
    }, { signal });

    dialogImg.addEventListener('click', (e: MouseEvent) => {
        const { naturalWidth, naturalHeight } = dialogImg;
        if (!naturalWidth || !naturalHeight) {
            closeDialog();
            return;
        }
        const rect = dialogImg.getBoundingClientRect();
        const naturalRatio = naturalWidth / naturalHeight;
        const elemRatio = rect.width / rect.height;
        let renderedW: number, renderedH: number;
        if (naturalRatio > elemRatio) {
            renderedW = rect.width;
            renderedH = rect.width / naturalRatio;
        } else {
            renderedW = rect.height * naturalRatio;
            renderedH = rect.height;
        }
        const ox = (rect.width - renderedW) / 2;
        const oy = (rect.height - renderedH) / 2;
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        if (cx < ox || cx > ox + renderedW || cy < oy || cy > oy + renderedH) {
            closeDialog();
        }
    }, { signal });

    dialog.addEventListener('cancel', (e: Event) => {
        e.preventDefault();
        closeDialog();
    }, { signal });

    // Pressing Escape twice while the lightbox is opening makes the browser close it without closeDialog
    dialog.addEventListener('close', () => {
        const target = closingTarget();
        if (!target.matches(':focus')) returnTo(target);
    }, { signal });

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const img = entry.target as HTMLImageElement;
                    img.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.1 },
    );

    thumbImgs.forEach(img => observer.observe(img));

    return () => {
        ac.abort();
        observer.disconnect();
    };
}
