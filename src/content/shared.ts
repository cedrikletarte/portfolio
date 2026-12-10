import { z } from 'astro/zod';

/** A content file broke a rule; the message names the file or folder and every problem in it. */
export class ContentError extends Error {
  override name = 'ContentError';
}

/** Text every page shows in its own language: both are required. */
export const localized = z.object({ fr: z.string().min(1), en: z.string().min(1) }).strict();

export type Localized = z.infer<typeof localized>;

/** Zod issues as `<file>: <path>: <message>` lines. */
export const describeIssues = (file: string, error: z.ZodError) =>
  error.issues.map((issue) => `${file}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
