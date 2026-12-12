"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/lib/base-path";
import { loadPaperPage } from "@/lib/client/db";
import { pageId, type Paper } from "@/lib/papers/schema";

/**
 * Loads one page's photo: a bundled image for samples, else the stored JPEG
 * as an object URL (freed when the page is no longer shown). Null while loading
 * or when the photo is gone.
 */
export function usePageSrc(paper: Paper, index: number): string | null {
  const [src, setSrc] = useState<{ key: string; url: string } | null>(null);
  const bundled = paper.imageUrl ? withBase(paper.imageUrl) : null;
  const key = pageId(paper.id, index);
  useEffect(() => {
    if (bundled) return;
    let url: string | null = null;
    let cancelled = false;
    void loadPaperPage(key).then((page) => {
      if (cancelled || !page) return;
      url = URL.createObjectURL(page.image);
      setSrc({ key, url });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [bundled, key]);
  return bundled ?? (src?.key === key ? src.url : null);
}

export function PaperImage({ paper, index, className, alt }: { paper: Paper; index: number; className?: string; alt: string }) {
  const src = usePageSrc(paper, index);
  // eslint-disable-next-line @next/next/no-img-element -- a local object URL; next/image cannot optimise it.
  return src ? <img className={className} src={src} alt={alt} /> : <span className={className} aria-hidden="true" />;
}
