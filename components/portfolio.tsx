"use client";

import { Bot, Crosshair, FileText, MapPin, Monitor, PanelsTopLeft, Presentation } from "lucide-react";
import { useRef, useState } from "react";
import { OfficeArtwork } from "./office-artwork";
import { officeImage, officeSpots, profile, type Section } from "./office-content";
import { OfficeDetails } from "./office-details";

const spotIcons = {
  experience: Monitor,
  approach: Presentation,
  agents: Bot,
  contact: PanelsTopLeft,
};

const navigation = [
  { id: "experience", label: "Experience" },
  { id: "approach", label: "My approach" },
  { id: "resume", label: "Résumé" },
  { id: "contact", label: "Contact" },
] as const;

export function Portfolio() {
  const [section, setSection] = useState<Section | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const office = useRef<HTMLDivElement>(null);

  function openSection(id: Section, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setSection(id);
  }

  function closeSection() {
    setSection(null);
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }

  function exploreOffice() {
    const scene = office.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scene?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "nearest" });
    scene?.querySelector("button")?.focus({ preventScroll: true });
  }

  return (
    <div className="shell" id="top">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="masthead">
        <a className="brand" href="#top" aria-label="JMA. — The FDE Office home">
          <span className="wordmark">JMA<span>.</span></span>
          <span className="brand-title">The FDE Office</span>
        </a>
        <nav className="header-nav" aria-label="Main navigation">
          {navigation.map(({ id, label }) => (
            <button
              key={id}
              className={id === "contact" ? "nav-contact" : undefined}
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => openSection(id, event.currentTarget)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="main-content" id="main">
        <div className="hero">
          <section className="intro" aria-labelledby="welcome">
            <p className="eyebrow flex items-center gap-3">
              <span className="accent-rule" aria-hidden="true" />
              {profile.role}
            </p>
            <h1 id="welcome">Welcome to <span>my office.</span></h1>
            <p className="byline">I’m {profile.name}.</p>
            <p className="intro-copy">
              Explore how I lead engineering teams, orchestrate intelligence and turn complex
              business challenges into working products.
            </p>
            <p className="location flex items-center gap-2">
              <MapPin size={16} aria-hidden="true" />
              {profile.location}
            </p>
            <div className="hero-actions flex flex-wrap items-center gap-3">
              <button className="button button-primary" type="button" onClick={exploreOffice}>
                <Crosshair size={18} aria-hidden="true" />
                Explore the office
              </button>
              <button
                className="button button-secondary"
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => openSection("resume", event.currentTarget)}
              >
                <FileText size={17} aria-hidden="true" />
                View résumé
              </button>
            </div>
          </section>

          <div className="office" ref={office}>
            <OfficeArtwork image={officeImage} spots={officeSpots} onSelect={openSection} />
            <p className="scene-hint"><Crosshair size={15} aria-hidden="true" /> Select an object to explore</p>
          </div>
        </div>

        <nav className="directory" aria-label="Office directory">
          {officeSpots.map(({ id, label, object }) => {
            const Icon = spotIcons[id];

            return (
              <button
                className="directory-item"
                key={id}
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => openSection(id, event.currentTarget)}
              >
                <span className="directory-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
                <span className="directory-copy">
                  <span>{label}</span>
                  <span className="directory-object">{object}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </main>

      <OfficeDetails section={section} onClose={closeSection} />
    </div>
  );
}
