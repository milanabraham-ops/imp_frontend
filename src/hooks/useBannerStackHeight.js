import { useEffect } from 'react'

// Measures the real rendered height of the fixed top-banner-stack (which can be 0, 1, or 2 banners
// tall, and can wrap onto a second line on a narrow viewport) and publishes it as a CSS variable on
// the document root. .top-banner-stack is position:fixed so it stays visible while the page
// scrolls, but body's own padding-top (see index.css) needs to track its height exactly, or it
// either overlaps page content (padding too small) or leaves a dead gap (padding too large).
export function useBannerStackHeight(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return

    const apply = () => {
      document.documentElement.style.setProperty('--banner-stack-height', `${el.offsetHeight}px`)
    }

    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
}
