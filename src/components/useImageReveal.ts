import { useState } from 'react';

// The fade classes live on the <img> and flip once onLoad settles. A cached
// image can paint before React attaches a listener, so the state is synced again
// through the ref after mount. Width/height stay on every image, so the fade
// never causes a layout shift.
export function useImageReveal() {
  const [loaded, setLoaded] = useState(false);

  const bind = (node: HTMLImageElement | null) => {
    if (!node || loaded) return;
    if (node.complete && node.naturalWidth > 0) setLoaded(true);
  };

  return {
    loaded,
    onLoad: () => setLoaded(true),
    imgClassName: `reveal-img${loaded ? ' is-ready' : ''}`,
    bind,
  };
}
