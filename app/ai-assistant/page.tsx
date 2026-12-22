import type { Metadata } from "next";
import { AiAssistantChat } from "@/components/ai/ai-assistant-chat";

export const metadata: Metadata = {
  title: "AI Health Assistant",
  description:
    "Describe your symptoms to the CareSync AI Health Assistant for general health guidance, warning signs to watch for, a suggested department and verified specialists you can book. Not a diagnosis; for emergencies call 999.",
};

export default function AiAssistantPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 max-w-2xl">
        <p className="text-sm font-semibold text-primary">
          AI Health Assistant
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Describe your symptoms, find the right care
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Share what you are feeling and get general guidance, warning signs to
          watch for, a suggested department and verified specialists you can
          book with CareSync.
        </p>
      </div>

      <AiAssistantChat />
    </div>
  );
}
