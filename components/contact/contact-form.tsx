"use client";

import { CircleCheck, LoaderCircle, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { contactApi } from "@/lib/catalog-api";
import { getFormErrorDetails } from "@/lib/form-errors";
import type { ContactTicketReceipt } from "@/types/catalog";

interface ContactFields {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const EMPTY_FIELDS: ContactFields = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function validate(fields: ContactFields): Record<string, string> {
  const errors: Record<string, string> = {};
  if (fields.name.trim().length < 2) {
    errors.name = "Please enter your full name (at least 2 characters).";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (fields.subject.trim().length < 3) {
    errors.subject = "Subject must be at least 3 characters.";
  }
  if (fields.message.trim().length < 10) {
    errors.message = "Message must be at least 10 characters.";
  }
  return errors;
}

/** Contact form that creates a support ticket on the backend. */
export function ContactForm() {
  const [fields, setFields] = useState<ContactFields>(EMPTY_FIELDS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ContactTicketReceipt | null>(null);

  function updateField(key: keyof ContactFields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validate(fields);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await contactApi.submit({
        name: fields.name.trim(),
        email: fields.email.trim(),
        subject: fields.subject.trim(),
        message: fields.message.trim(),
      });
      setReceipt(result);
      setFields(EMPTY_FIELDS);
      toast.success("Message sent", {
        description: `Your reference is ${result.reference}.`,
      });
    } catch (error) {
      const details = getFormErrorDetails(error);
      setErrors(details.fieldErrors);
      setFormError(details.message);
      toast.error(details.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-foreground">
            Thanks — your message is with our team
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            We have created a support ticket and will reply by email. Keep your
            reference number handy if you need to follow up.
          </p>
          <div className="mt-5 rounded-lg border border-border bg-muted/50 px-5 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Ticket reference
            </p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-foreground">
              {receipt.reference}
            </p>
          </div>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => setReceipt(null)}
          >
            Send another message
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Send us a message</CardTitle>
        <CardDescription>
          Fill in the form and our support team will get back to you by email.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-name">Full name</Label>
              <Input
                id="contact-name"
                value={fields.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="e.g. Rafiq Ahmed"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
              />
              <FieldError message={errors.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-email">Email address</Label>
              <Input
                id="contact-email"
                type="email"
                value={fields.email}
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
              <FieldError message={errors.email} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-subject">Subject</Label>
            <Input
              id="contact-subject"
              value={fields.subject}
              onChange={(event) => updateField("subject", event.target.value)}
              placeholder="How can we help?"
              aria-invalid={Boolean(errors.subject)}
            />
            <FieldError message={errors.subject} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-message">Message</Label>
            <Textarea
              id="contact-message"
              rows={6}
              value={fields.message}
              onChange={(event) => updateField("message", event.target.value)}
              placeholder="Tell us a little about your question or issue."
              aria-invalid={Boolean(errors.message)}
            />
            <FieldError message={errors.message} />
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {submitting ? "Sending..." : "Send message"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
