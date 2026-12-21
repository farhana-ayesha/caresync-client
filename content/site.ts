export const siteConfig = {
  name: "CareSync",
  tagline: "Telehealth & Specialist Care Booking",
  supportEmail: "support@caresync.com",
  supportPhone: "+880 9612-345678",
  supportHours: "Saturday to Thursday, 9:00 AM – 9:00 PM",
  officeAddress: "House 27, Road 12, Dhanmondi R/A, Dhaka 1209, Bangladesh",
  mapEmbedUrl:
    "https://www.openstreetmap.org/export/embed.html?bbox=90.3650%2C23.7300%2C90.4150%2C23.7700&layer=mapnik&marker=23.7461%2C90.3763",
  mapLinkUrl: "https://www.openstreetmap.org/?mlat=23.7461&mlon=90.3763#map=15/23.7461/90.3763",
  emergencyNumbers: [
    {
      label: "National Emergency Service",
      number: "999",
      description: "Police, fire and ambulance dispatch anywhere in Bangladesh.",
    },
    {
      label: "Ambulance Service",
      number: "16263",
      description: "Government ambulance helpline for urgent patient transport.",
    },
  ],
};

export interface AdvisoryMember {
  name: string;
  role: string;
  credentials: string;
  focus: string;
}

export const advisoryTeam: AdvisoryMember[] = [
  {
    name: "Prof. Dr. Mahmudul Haque",
    role: "Clinical Advisor — Cardiology",
    credentials: "MBBS, FCPS (Cardiology), FESC",
    focus:
      "Reviews cardiology standards, referral pathways and emergency escalation guidance for the platform.",
  },
  {
    name: "Dr. Shahnaz Parveen",
    role: "Clinical Advisor — Pediatrics",
    credentials: "MBBS, FCPS (Pediatrics)",
    focus:
      "Advises on child health information, vaccination guidance and safe triage for pediatric symptoms.",
  },
  {
    name: "Dr. Imtiaz Uddin Mahmud",
    role: "Clinical Advisor — Neurology",
    credentials: "MBBS, MD (Neurology)",
    focus:
      "Supports evidence-based neurological triage content and reviews red-flag symptom rules.",
  },
  {
    name: "Dr. Tasnim Jahan",
    role: "Advisor — Clinical Quality & Safety",
    credentials: "MBBS, MPH (Epidemiology)",
    focus:
      "Leads clinical governance reviews, patient feedback evaluation and quality improvement benchmarks.",
  },
];

export interface PartnerCenter {
  name: string;
  city: string;
  specialties: string[];
}

export const partnerCenters: PartnerCenter[] = [
  {
    name: "Labaid Cardiac Center, Dhanmondi",
    city: "Dhaka",
    specialties: ["Cardiology", "General Medicine"],
  },
  {
    name: "Ibn Sina Diagnostic Center, Banani",
    city: "Dhaka",
    specialties: ["Neurology", "Orthopedics"],
  },
  {
    name: "Chattogram Children's Clinic, Agrabad",
    city: "Chattogram",
    specialties: ["Pediatrics", "Dermatology"],
  },
  {
    name: "Sylhet Bone & Joint Center, Zindabazar",
    city: "Sylhet",
    specialties: ["Orthopedics", "Neurology"],
  },
];

export interface ClinicalStandard {
  title: string;
  description: string;
  icon: "verification" | "privacy" | "evidence" | "pricing" | "emergency";
}

export const clinicalStandards: ClinicalStandard[] = [
  {
    title: "Verified credentials before listing",
    description:
      "Every specialist submits their medical license number, qualifications and chamber details. Profiles stay hidden from the public catalog until an admin approves the application.",
    icon: "verification",
  },
  {
    title: "Privacy by design",
    description:
      "Clinical records are visible only to the patient and the treating doctor. Administrators can access clinical information solely through a logged, time-limited exceptional process with a second admin's approval.",
    icon: "privacy",
  },
  {
    title: "Evidence-based information",
    description:
      "Department descriptions, triage content and the AI Health Assistant are aligned with standard clinical guidance and always include clear safety disclaimers.",
    icon: "evidence",
  },
  {
    title: "Transparent pricing",
    description:
      "Each doctor publishes a fixed consultation fee on their profile. Patients review the full fee before booking and receive a PDF receipt for every successful payment.",
    icon: "pricing",
  },
  {
    title: "Emergency escalation",
    description:
      "CareSync is not an emergency service. Our AI assistant and pages direct anyone describing emergency symptoms to call 999 or go to the nearest emergency department immediately.",
    icon: "emergency",
  },
];
