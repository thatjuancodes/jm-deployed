"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import type { OfficeSpot, Section } from "./office-content";

type OfficeArtworkProps = {
  image: { src: string; width: number; height: number; alt: string };
  spots: readonly OfficeSpot[];
  onSelect: (id: Section, trigger: HTMLButtonElement) => void;
};

export function OfficeArtwork({ image, spots, onSelect }: OfficeArtworkProps) {
  const aspectRatio = image.width / image.height;
  return (
    <figure
      className="office-stage"
      aria-label="Interactive office"
      style={{ "--office-aspect-ratio": aspectRatio } as CSSProperties}
    >
      <div className="office-scene" style={{ aspectRatio }}>
        <Image
          alt={image.alt}
          className="office-image"
          src={image.src}
          width={image.width}
          height={image.height}
          draggable={false}
          preload
        />
        {spots.map((spot) => {
          const position = {
            left: `${(spot.position.x / image.width) * 100}%`,
            top: `${(spot.position.y / image.height) * 100}%`,
          } satisfies CSSProperties;

          return (
            <button
              key={spot.id}
              type="button"
              className="hotspot"
              id={`spot-${spot.id}`}
              style={position}
              aria-label={`${spot.object} — ${spot.label}`}
              aria-haspopup="dialog"
              onClick={(event) => onSelect(spot.id, event.currentTarget)}
            >
              <span className="hotspot-marker" aria-hidden="true">
                <span />
              </span>
              <span className="hotspot-label" aria-hidden="true">{spot.object}</span>
            </button>
          );
        })}
      </div>
    </figure>
  );
}
