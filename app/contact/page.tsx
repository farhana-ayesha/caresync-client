import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Siren,
} from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { siteConfig } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with the CareSync support team by contact form, email or phone. Find our office location and emergency helpline numbers.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold text-primary">Contact us</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          We are here to help
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Questions about booking, payments or your account? Send us a message
          and our support team will reply by email.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <ContactForm />

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-foreground">Email</p>
                  <a
                    href={`mailto:${siteConfig.supportEmail}`}
                    className="text-muted-foreground hover:text-primary hover:underline"
                  >
                    {siteConfig.supportEmail}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-foreground">Support phone</p>
                  <p className="text-muted-foreground">{siteConfig.supportPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-foreground">Support hours</p>
                  <p className="text-muted-foreground">{siteConfig.supportHours}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-foreground">Office</p>
                  <p className="text-muted-foreground">{siteConfig.officeAddress}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/30 bg-destructive/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Siren className="h-5 w-5 text-destructive" aria-hidden="true" />
                In an emergency, call for help first
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground">
                CareSync is not an emergency service. If you or someone else is
                seriously ill or injured, contact emergency services immediately
                instead of waiting for a reply from us.
              </p>
              <ul className="space-y-2.5">
                {siteConfig.emergencyNumbers.map((item) => (
                  <li
                    key={item.number}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2"
                  >
                    <span>
                      <span className="block font-medium text-foreground">
                        {item.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                    <a
                      href={`tel:${item.number}`}
                      className="shrink-0 rounded-lg bg-destructive px-3 py-1.5 text-sm font-semibold text-destructive-foreground hover:opacity-90"
                    >
                      Call {item.number}
                    </a>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      <section className="mt-10" aria-labelledby="office-map-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="office-map-heading"
              className="text-xl font-semibold text-foreground"
            >
              Visit our office
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {siteConfig.officeAddress}
            </p>
          </div>
          <a
            href={siteConfig.mapLinkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Open in OpenStreetMap
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <iframe
            title="Map showing the CareSync office in Dhanmondi, Dhaka"
            src={siteConfig.mapEmbedUrl}
            loading="lazy"
            className="h-80 w-full sm:h-96"
          />
        </div>
      </section>
    </div>
  );
}
