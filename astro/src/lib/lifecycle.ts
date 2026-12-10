export type PageSetup = (signal: AbortSignal) => void;

export const onPageReady = (setup: PageSetup): void => {
  let controller = new AbortController();
  setup(controller.signal);

  document.addEventListener('astro:before-swap', () => controller.abort());
  document.addEventListener('astro:after-swap', () => {
    controller = new AbortController();
    setup(controller.signal);
  });
};

export const observeUntilAborted = (observer: IntersectionObserver, signal: AbortSignal): void => {
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
};
