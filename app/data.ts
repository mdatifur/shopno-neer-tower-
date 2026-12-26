export const project = {
  name: "Shopno Neer",
  suffix: "Tower",
  area: "Siddirgonj, Narayanganj",
  address:
    "Nimai Kashari Bazar, near Shanarpar, Siddirgonj, Narayanganj 1430, Bangladesh",
  designer: "Engineers Developments & Consultation",
  developer: "",
  developerBio: "",
  phone: "",
  email: "",
  whatsapp: "",
  socials: [] as { label: string; url: string }[],
  coordinates: null as null | [number, number],
  nearby: [] as string[],
  floors: 9,
  beds: 3,
  baths: 3,
  availability: "On enquiry",
  price: "Price on request",
  demo: process.env.NEXT_PUBLIC_MODE !== "production",
  site: process.env.NEXT_PUBLIC_SITE_URL,
  times: ["10:00", "12:00", "15:00", "17:00"],
  tagline: "A quieter way to live, above the city.",
  description:
    "Explore three-bedroom homes at Shopno Neer Tower in Siddirgonj through interactive floor plans and a room-by-room architectural tour.",
};
export const title = project.name + " " + project.suffix;
export const units = [
  {
    label: "Unit 01",
    size: 1108,
    image: "living",
    plan: "one",
    detail:
      "Dining at the heart of the home, with bedrooms on either side and a separate drawing room by the entrance.",
  },
  {
    label: "Unit 02",
    size: 1100,
    image: "dining",
    plan: "two",
    detail:
      "An open drawing and dining area leads to a long foyer, with the main bedroom tucked away at the far end.",
  },
  {
    label: "Unit 03",
    size: 1100,
    image: "primary",
    plan: "three",
    detail:
      "A companion to Unit 02 across the foyer, with a bedroom beside the drawing room and a veranda off the main suite.",
  },
];
export const rooms = [
  [
    "living",
    "Drawing room",
    "Low seating gathers around a timber table by the window.",
  ],
  [
    "dining",
    "Dining room",
    "A shared table between the kitchen and the drawing room.",
  ],
  [
    "kitchen",
    "Kitchen",
    "Compact counters keep preparation and washing within reach.",
  ],
  ["primary", "Primary bedroom", "A quiet retreat with a private veranda."],
  ["guest", "Second bedroom", "A flexible space for family or guests."],
  ["bath", "Bathroom", "Warm stone and timber soften the wash area."],
  ["balcony", "Veranda", "A planted edge between the bedroom and the city."],
  [
    "third",
    "Third bedroom",
    "A timber headboard and soft green linen frame the bed.",
  ],
];
export const amenities = [
  [
    "roof",
    "Roof garden",
    "The rooftop drawing sets aside space for planting and seating.",
    "Concept view",
  ],
  [
    "balcony",
    "Private verandas",
    "The plans extend the bedrooms outdoors with individual verandas.",
    "Concept view",
  ],
  [
    "parking",
    "Ground floor parking",
    "The entrance plan groups parking around the lift and stair lobby.",
    "Design drawing",
  ],
  [
    "terrace",
    "Community space",
    "A room beside the lift opens onto the proposed rooftop play area.",
    "Design drawing",
  ],
];
export const gallery = [
  ["tower", "Exterior", "Client elevation render"],
  ["dusk", "Exterior", "Twilight concept"],
  ...rooms.map(([id, label]) => [id, "Interiors", label + " concept"]),
  ["roof", "Interiors", "Roof garden concept"],
  ...units.map((u) => [u.plan, "Plans", u.label + " drawing"]),
  ["typical", "Plans", "Typical floor"],
  ["parking", "Plans", "Ground floor"],
  ["terrace", "Plans", "Rooftop"],
];
export const links = [
  "Overview",
  "Residences",
  "Amenities",
  "Gallery",
  "Location",
];
export const policies = {
  Privacy:
    "In demo mode, your browser sends the form to this site for validation only. Contact details are discarded immediately. A temporary anonymous request identifier helps prevent duplicate submissions.",
  Terms:
    "This design preview is for information only. It does not offer a sale, a reservation or a confirmed appointment. Confirm plans, area and terms with the project team before making a decision.",
  Visualizations:
    "The twilight exterior, furnished interiors, roof garden and interactive model are illustrative. Layouts interpret preliminary drawings. Finishes, dimensions, floor assignments and views are subject to confirmation.",
};
