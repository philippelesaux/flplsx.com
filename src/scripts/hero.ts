export function initHero(root: HTMLElement): () => void {
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.slide'));
    if (slides.length === 0) return () => {};

    let current = 0;
    slides[0]!.classList.add('active');
    if (slides.length < 2) return () => {};

    const interval = setInterval(() => {
        slides[current]!.classList.remove('active');
        current = (current + 1) % slides.length;
        slides[current]!.classList.add('active');
    }, 5000);

    return () => clearInterval(interval);
}
