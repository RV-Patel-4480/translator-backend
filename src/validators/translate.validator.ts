import { z } from "zod";

export const translateSentenceSchema = z.object({
    text: z.string().min(1, "Text is required").max(1000, "Text cannot exceed 1000 characters"),
    target: z.union([z.string(), z.array(z.string())]),
    source: z.string().min(1, "Source is required").max(10, "Source code too long").optional(),
    context: z.string().max(500).optional(),
    instructions: z.string().max(500).optional(),
    glossary: z.array(z.object({ source: z.string(), target: z.string() })).optional(),
    formality: z.string().optional(),
});

export const translateJSONToJSONSchema = z.object({
    json: z.record(z.string(), z.any()).refine(val => Object.keys(val).length > 0, "JSON object cannot be empty"),
    target: z.string().min(1, "Target language is required"),
    source: z.string().optional(),
    context: z.string().optional(),
    instructions: z.string().optional(),
    glossary: z.array(z.object({ source: z.string(), target: z.string() })).optional(),
    formality: z.string().optional(),
});
