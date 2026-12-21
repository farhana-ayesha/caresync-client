export interface NavItem {
  label: string;
  href: string;
}

export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/specialists" },
  { label: "Clinics & Departments", href: "/clinics" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-assistant" },
];

export const footerNav: NavItem[] = [
  { label: "Find Specialists", href: "/specialists" },
  { label: "Clinics & Departments", href: "/clinics" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-assistant" },
  { label: "About CareSync", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];
