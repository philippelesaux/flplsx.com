// The lightbox sends 'lightboxopen' when a photo is chosen, and the browser sends 'close' when it closes
export function initHero(root: HTMLElement, lightbox: HTMLElement): () => void {
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.slide'));
    if (slides.length === 0) return () => {};

    const ac = new AbortController();
    const { signal } = ac;
    let current = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    // Slides are stacked, so the hidden ones must not catch clicks or focus meant for the one on show
    function show(index: number): void {
        const previous = slides[current]!;
        const next = slides[index]!;
        const hadFocus = previous.contains(document.activeElement);
        current = index;
        slides.forEach(slide => {
            slide.classList.toggle('active', slide === next);
            slide.toggleAttribute('inert', slide !== next);
        });
        // Otherwise a keyboard user would lose their place on the page at every slide
        if (hadFocus) next.querySelector<HTMLElement>('.photo-btn')?.focus({ preventScroll: true });
    }

    function pause(): void {
        clearInterval(interval);
    }

    function play(): void {
        pause();
        interval = setInterval(() => show((current + 1) % slides.length), 5000);
    }

    show(0);
    if (slides.length < 2) return () => ac.abort();

    lightbox.addEventListener('lightboxopen', pause, { signal });
    lightbox.addEventListener('close', play, { signal });
    play();

    return () => {
        ac.abort();
        pause();
    };
}
