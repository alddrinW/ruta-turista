'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImageCarouselProps {
  images: string[];
  alt: string;
  heightClass?: string;
}

/**
 * Carrusel de hasta 4 imágenes con transiciones suaves e indicadores de posición.
 */
export function ImageCarousel({
  images,
  alt,
  heightClass = 'h-48',
}: ImageCarouselProps) {
  const list = images.slice(0, 4);
  const [index, setIndex] = useState(0);

  if (list.length === 0) return null;

  const prev = () => setIndex((i) => (i === 0 ? list.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === list.length - 1 ? 0 : i + 1));

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl bg-zinc-100 ${heightClass}`}>
      <AnimatePresence mode="wait">
        <motion.img
          key={list[index]}
          src={list[index]}
          alt={alt}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.4 }}
          transition={{ duration: 0.2 }}
          className="h-full w-full object-cover"
        />
      </AnimatePresence>

      {list.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-sm transition hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-sm transition hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
