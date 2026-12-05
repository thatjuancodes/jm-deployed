export const officeImage = {
  src: "/images/fde-office.webp",
  width: 1448,
  height: 1086,
  alt: "An isometric office with a three-monitor workstation, a planning board, and a wide window overlooking Madrid at night",
};

export const officePoster = {
  src: "/images/fde-office-meeting-table-poster.webp",
  width: 1440,
  height: 900,
  alt: "A sunlit 3D office with a tiled kitchenette on the left, two people at the meeting table, and JM at his computer in the right-hand office",
};

export const profile = {
  name: "Juan Miguel Alvarez",
  role: "Forward Deployed AI Engineering Lead",
  location: "Madrid, Spain · Working globally",
  resumeUrl: process.env.NEXT_PUBLIC_RESUME_URL?.trim(),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim(),
  linkedinUrl: process.env.NEXT_PUBLIC_LINKEDIN_URL?.trim(),
};

export const officeSpots = [
  {
    id: "experience",
    object: "Workstation",
    label: "Experience",
    position: { x: 857, y: 465 },
  },
  {
    id: "approach",
    object: "Planning board",
    label: "My approach",
    position: { x: 374, y: 284 },
  },
  {
    id: "agents",
    object: "Robot figurines",
    label: "AI orchestration",
    position: { x: 1123, y: 581 },
  },
  {
    id: "contact",
    object: "City window",
    label: "Contact",
    position: { x: 1081, y: 273 },
  },
] as const;

export type OfficeSpot = (typeof officeSpots)[number];
export type Section = OfficeSpot["id"] | "resume";

export const officeSections = {
  experience: {
    title: "From business problem to working product.",
    intro:
      "I lead engineering teams and manage complex enterprise products. My role is to turn a business problem into a delivery plan the team can execute and stakeholders can evaluate.",
    details: [
      {
        title: "Lead the engineering team",
        copy: "Clarify ownership, make technical trade-offs explicit, and give engineers the context they need to make good decisions.",
      },
      {
        title: "Manage across products",
        copy: "Prioritize competing work by customer impact, delivery risk, and dependencies across teams.",
      },
      {
        title: "Deliver against an outcome",
        copy: "Agree on what should change for the customer, then use that outcome to guide what ships and what needs another iteration.",
      },
    ],
  },
  approach: {
    title: "Make the important decisions visible.",
    intro:
      "I start by understanding the people doing the work, the decisions they need to make, and the constraints that will shape the product.",
    details: [
      {
        title: "Frame the problem",
        copy: "Map the workflow with the people who use it. Identify where it breaks down and agree on how to tell if it improved.",
      },
      {
        title: "Test a real workflow",
        copy: "Put a small end-to-end slice in front of users early. Use real feedback to test assumptions before committing to a wider rollout.",
      },
      {
        title: "Decide and communicate",
        copy: "Record the options, the risks, and the reasons for the decision so the team can act on it and revisit it when the evidence changes.",
      },
    ],
  },
  agents: {
    title: "Give AI agents bounded work.",
    intro:
      "I use AI agents to extend the team’s capacity. Engineers define the work, review the output, and own the decisions that affect users.",
    details: [
      {
        title: "Define the task and the checks",
        copy: "Give each agent a clear task, the context it needs, and acceptance criteria the team can verify.",
      },
      {
        title: "Review consequential changes",
        copy: "Keep accountable people in the loop for product decisions, architecture trade-offs, and changes with real user impact.",
      },
      {
        title: "Evaluate the workflow",
        copy: "Look at output quality, review effort, and what users gained before deciding where to use agents again.",
      },
    ],
  },
} as const;
