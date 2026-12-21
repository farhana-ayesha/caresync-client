export interface Testimonial {
  name: string;
  location: string;
  context: string;
  quote: string;
  rating: number;
}

/** Demo patient stories shown in the home page feedback slider. */
export const testimonials: Testimonial[] = [
  {
    name: "Shamima Nasrin",
    location: "Dhanmondi, Dhaka",
    context: "Cardiology consultation",
    quote:
      "I had been putting off my blood pressure check for months. Booking a cardiology slot took two minutes, the payment confirmation arrived immediately, and the doctor explained my reports patiently.",
    rating: 5,
  },
  {
    name: "Md. Arifur Rahman",
    location: "Agrabad, Chattogram",
    context: "Pediatrics consultation",
    quote:
      "My son had a high fever at night and I was not sure whether we needed a chamber visit. The pediatric slot was available the next morning and the prescription was in my dashboard before we reached home.",
    rating: 5,
  },
  {
    name: "Farzana Akter",
    location: "Uttara, Dhaka",
    context: "Dermatology consultation",
    quote:
      "The profile page clearly showed qualifications, chamber address and fee, so there were no surprises. I could download the receipt and consultation notes whenever my employer asked for them.",
    rating: 5,
  },
  {
    name: "Jahangir Alam",
    location: "Zindabazar, Sylhet",
    context: "Orthopedics consultation",
    quote:
      "The online consultation option saved me a full day of travel. The specialist reviewed my knee X-ray, explained the exercise plan step by step and followed up with written notes.",
    rating: 4,
  },
];
