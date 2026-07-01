import { useEffect, useMemo, useRef, useState } from "react";

/**
 * useProgressiveList
 * ----------------------------------------------------------------------------
 * Renders large arrays (today: 760-item catalog; tomorrow: 100,000-product
 * catalog) without mounting every card up front. Starts with `pageSize`
 * items and reveals `pageSize` more whenever a sentinel <div> placed after
 * the grid scrolls into view, via IntersectionObserver — i.e. infinite
 * scroll. This is deliberately *not* a virtualization library: the grid
 * uses CSS `auto-fill` with a variable column count, so true windowing
 * (recycling DOM nodes by row) would require measuring container width and
 * is unnecessary for a grid of cards this size. Progressive reveal gives
 * the same practical win — bounded DOM size — without changing markup,
 * styling, or scroll behavior, so the UI is pixel-identical at any given
 * scroll position to "render everything".
 *
 * Resets back to `pageSize` automatically whenever `items` changes identity
 * (e.g. a new search/filter produced a new array), so filters never get
 * stuck showing a stale, truncated list.
 *
 * Usage:
 *   const { visibleItems, sentinelRef, hasMore } = useProgressiveList(filtered, 60);
 *   ...{visibleItems.map(...)}
 *   {hasMore && <div ref={sentinelRef} />}
 * ----------------------------------------------------------------------------
 */
export function useProgressiveList(items, pageSize = 60) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const sentinelRef = useRef(null);

  // Reset pagination whenever the underlying filtered/sorted array changes.
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [items, pageSize]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(c + pageSize, items.length));
        }
      },
      { rootMargin: "400px 0px" } // start loading before the user hits bottom
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [items.length, pageSize]);

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  );

  return {
    visibleItems,
    sentinelRef,
    hasMore: visibleCount < items.length,
  };
}
