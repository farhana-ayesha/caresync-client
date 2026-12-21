export interface WorkflowStep {
  title: string;
  summary: string;
  detail: string;
  icon: "search" | "calendar" | "payment" | "video";
}

/** The four-step CareSync workflow shown on the home and "How It Works" pages. */
export const workflowSteps: WorkflowStep[] = [
  {
    title: "Find Doctor",
    summary:
      "Search verified specialists by department, condition, city or consultation fee.",
    detail:
      "Browse detailed profiles with qualifications, experience, chamber location and honest patient reviews. Every doctor is reviewed by our admin team before appearing in the catalog.",
    icon: "search",
  },
  {
    title: "Pick Slot",
    summary:
      "Choose an in-person or online consultation time that suits your day.",
    detail:
      "Each doctor publishes their chamber hours in advance. Available slots update in real time and a selected slot is held for you while you finish payment, so two patients can never book the same time.",
    icon: "calendar",
  },
  {
    title: "Instant Payment",
    summary:
      "Pay securely through SSLCommerz and receive an instant confirmation.",
    detail:
      "Card, mobile wallet and bank payments are processed by SSLCommerz. Your appointment is confirmed the moment the payment is verified on our server, and a downloadable PDF receipt is saved to your account.",
    icon: "payment",
  },
  {
    title: "Get Consultation",
    summary:
      "Visit the chamber or join online, then receive digital prescriptions and notes.",
    detail:
      "After your consultation, the doctor records attendance, writes a digital prescription and attaches consultation notes that you can download whenever you need them.",
    icon: "video",
  },
];
