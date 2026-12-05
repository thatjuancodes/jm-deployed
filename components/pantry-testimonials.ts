type Testimonial = {
  author: string;
  role: string;
  text: string;
};

// Verbatim excerpts from the recommendations marked visible in the supplied export.
export const testimonialPairs = [
  [
    {
      author: "Mark Delos Reyes",
      role: "Engineer Manager at HLTH",
      text: "JM is an exceptional problem-solver with deep technical expertise.",
    },
    {
      author: "Samantha Lawson",
      role: "Product at General Motors Insurance",
      text: "He puts in extra effort to truly understand how each feature or bug affects a customer.",
    },
  ],
  [
    {
      author: "Raymart Balaguer",
      role: "Full Stack Developer",
      text: "He creates a positive work environment where team members feel both supported and challenged to grow.",
    },
    {
      author: "Rio Sevilla",
      role: "Software Engineer",
      text: "I'd say it's quite rare to find a person with JM's level of dedication and positive energy.",
    },
  ],
] as const satisfies readonly (readonly [Testimonial, Testimonial])[];

export type PantryLine = { visitor: number; text: string; testimonial?: Testimonial };
