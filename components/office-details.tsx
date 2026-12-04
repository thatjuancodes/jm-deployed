"use client";

import { FileText, Mail, MapPin, X } from "lucide-react";
import { LazyMotion, domAnimation, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useLayoutEffect, useRef } from "react";
import { officeSections, officeSpots, profile, type Section } from "./office-content";

export function OfficeDetails({
  section,
  onClose,
}: {
  section: Section | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (section && !dialog.current?.open) {
      dialog.current?.showModal();
    }
  }, [section]);

  return (
    <dialog
      className="details-dialog"
      ref={dialog}
      aria-labelledby="details-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
    >
      {section && (
        <LazyMotion features={domAnimation} strict>
          <m.div
            className="dialog-content"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <button
              className="dialog-close"
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close dialog"
              autoFocus
            >
              <X size={21} aria-hidden="true" />
            </button>
            {section === "resume" ? (
              <Resume />
            ) : section === "contact" ? (
              <Contact />
            ) : (
              <OfficeTopic section={section} />
            )}
          </m.div>
        </LazyMotion>
      )}
    </dialog>
  );
}

function OfficeTopic({ section }: { section: keyof typeof officeSections }) {
  const topic = officeSections[section];
  const spot = officeSpots.find((item) => item.id === section);

  return (
    <>
      <p className="eyebrow">{spot?.label}</p>
      <h2 id="details-title">{topic.title}</h2>
      <p className="dialog-intro">{topic.intro}</p>
      <ul className="detail-list">
        {topic.details.map(({ title, copy }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{copy}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Resume() {
  return (
    <>
      <p className="eyebrow">Résumé</p>
      <h2 id="details-title">{profile.name}</h2>
      <p className="dialog-role">{profile.role}</p>
      <p className="location flex items-center gap-2">
        <MapPin size={16} aria-hidden="true" /> {profile.location}
      </p>
      <p className="dialog-intro">
        I lead engineering teams and translate complex enterprise problems into product decisions and engineering execution.
      </p>
      <h3 className="mt-6 font-semibold">Areas of focus</h3>
      <ul className="resume-focus">
        <li>Engineering leadership and cross-functional delivery</li>
        <li>Product and technical decision-making</li>
        <li>Applied AI and human–agent workflows</li>
      </ul>
      {profile.resumeUrl && (
        <a className="button button-primary dialog-action" href={profile.resumeUrl}>
          <FileText size={17} aria-hidden="true" /> Open full résumé
        </a>
      )}
    </>
  );
}

function Contact() {
  const linkedInSearch = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(profile.name)}`;

  return (
    <>
      <p className="eyebrow">Contact</p>
      <h2 id="details-title">Let’s talk.</h2>
      <p className="dialog-intro">
        If you’re building an enterprise AI product or looking for an engineering lead to help
        bring it into use, I’d like to hear what you’re working on.
      </p>
      <p className="location flex items-center gap-2">
        <MapPin size={16} aria-hidden="true" /> {profile.location}
      </p>
      <div className="dialog-action flex flex-wrap gap-3">
        {profile.email && (
          <a className="button button-primary" href={`mailto:${profile.email}`}>
            <Mail size={17} aria-hidden="true" /> Email me
          </a>
        )}
        <a className="button button-secondary" href={profile.linkedinUrl || linkedInSearch}>
          {profile.linkedinUrl ? "LinkedIn profile" : "Search my name on LinkedIn"}
        </a>
      </div>
    </>
  );
}
