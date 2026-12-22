import { apiFetch } from "@/lib/api";
import type { AiAssistantResult, AiChatMessage, AiStatus } from "@/types/ai";

export const aiApi = {
  /** Returns whether the assistant is configured on the server plus its disclaimer. */
  status: async (): Promise<AiStatus> => {
    const response = await apiFetch<AiStatus>("/ai/status");
    return response.data;
  },
  /** Sends the whole conversation so far (last message must be from the user). */
  chat: async (messages: AiChatMessage[]): Promise<AiAssistantResult> => {
    const response = await apiFetch<AiAssistantResult>("/ai/chat", {
      method: "POST",
      body: { messages },
    });
    return response.data;
  },
};
