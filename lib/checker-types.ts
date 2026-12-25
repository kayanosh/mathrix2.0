/** What every checker (lib/checker.ts) is given and gives back. */

export type CheckerInput =
  | { type: "text"; text: string }
  /** A photo, as the data: URL the chat already holds. */
  | { type: "image"; dataUrl: string }
  /** A PDF, base64. */
  | { type: "pdf"; data: string };

export interface CheckerReply {
  text: string;
  model: string;
  usage: { inputTokens: number; outputTokens: number; cachedInputTokens: number };
}

export interface CheckRequest {
  system: string;
  input: CheckerInput[];
  maxTokens?: number;
  /** Ask for the reply as JSON, where the model has a setting for it. */
  json?: boolean;
}
