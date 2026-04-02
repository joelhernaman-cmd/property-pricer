"use client";

import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { useMemo, useState } from "react";

type PropertyGalleryProps = {
  title: string;
  fallbackLabel: string;
  images: string[];
};

export function PropertyGallery({
  title,
  fallbackLabel,
  images,
}: PropertyGalleryProps) {
  const galleryImages = useMemo(
    () => images.filter((image) => image.trim().length > 0),
    [images],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = galleryImages[activeIndex] ?? null;
  const hasMultipleImages = galleryImages.length > 1;

  function showPreviousImage() {
    setActiveIndex((currentIndex) =>
      currentIndex === 0 ? galleryImages.length - 1 : currentIndex - 1,
    );
  }

  function showNextImage() {
    setActiveIndex((currentIndex) =>
      currentIndex === galleryImages.length - 1 ? 0 : currentIndex + 1,
    );
  }

  return (
    <section className="space-y-4">
      <div className="surface-card-strong overflow-hidden rounded-[2rem]">
        {activeImage ? (
          <div className="relative h-[19rem] sm:h-[25rem]">
            <div
              aria-label={title}
              className="absolute inset-0 bg-cover bg-center"
              role="img"
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(4, 8, 16, 0.12), rgba(4, 8, 16, 0.64)), url("${activeImage}")`,
              }}
            />
            <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
              <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-white uppercase backdrop-blur-sm">
                Gallery
              </span>
              <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-white/85 uppercase backdrop-blur-sm">
                {galleryImages.length} image
                {galleryImages.length === 1 ? "" : "s"}
              </span>
            </div>

            {hasMultipleImages ? (
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 sm:p-5">
                <button
                  aria-label="Show previous image"
                  className="focus-ring flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/40"
                  onClick={showPreviousImage}
                  type="button"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  aria-label="Show next image"
                  className="focus-ring flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/40"
                  onClick={showNextImage}
                  type="button"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex h-[19rem] items-center justify-center bg-[radial-gradient(circle_at_top,rgba(98,214,255,0.2),transparent_42%),linear-gradient(135deg,#122031_0%,#08111b_100%)] sm:h-[25rem]">
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.4rem] border border-white/10 bg-white/6 text-sky-100">
                <ImageIcon className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
                  Listing gallery
                </p>
                <h2 className="font-display text-4xl font-semibold tracking-[0.16em] text-white">
                  {fallbackLabel}
                </h2>
              </div>
            </div>
          </div>
        )}
      </div>

      {hasMultipleImages ? (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {galleryImages.map((image, index) => (
            <button
              aria-label={`Show image ${index + 1}`}
              className={`focus-ring relative h-20 min-w-28 overflow-hidden rounded-[1.15rem] border transition ${
                index === activeIndex
                  ? "border-sky-300/45"
                  : "border-white/10 hover:border-white/20"
              }`}
              key={`${image}-${index}`}
              onClick={() => {
                setActiveIndex(index);
              }}
              type="button"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(4, 8, 16, 0.04), rgba(4, 8, 16, 0.32)), url("${image}")`,
                }}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
