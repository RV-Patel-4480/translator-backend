import { Request, Response } from "express";
import { client } from "../config/langbly.config";
import { errorResponse, successResponse } from "../utils/response";
import { translateSentenceSchema, translateJSONToJSONSchema } from "../validators/translate.validator";

/**
 * Recursively extracts paths and values from a nested object.
 */
const extractStrings = (obj: any, prefix: string[] = []): { path: string[]; value: string }[] => {
    let strings: { path: string[]; value: string }[] = [];
    for (const key in obj) {
        const path = [...prefix, key];
        if (typeof obj[key] === "object" && obj[key] !== null) {
            strings = [...strings, ...extractStrings(obj[key], path)];
        } else if (typeof obj[key] === "string") {
            strings.push({ path, value: obj[key] });
        }
    }
    return strings;
};

/**
 * Reconstructs a nested object from paths and translated values.
 */
const reconstructObject = (original: any, translations: { path: string[]; value: string }[]) => {
    const result = JSON.parse(JSON.stringify(original));
    translations.forEach(({ path, value }) => {
        let current = result;
        for (let i = 0; i < path.length - 1; i++) {
            current = current[path[i]];
        }
        current[path[path.length - 1]] = value;
    });
    return result;
};

export const translateSentence = async (req: Request, res: Response) => {
    try {
        // Validate request body
        const validatedData = translateSentenceSchema.safeParse(req.body);
        if (!validatedData.success) {
            return errorResponse(res, 10, 400, validatedData.error.format());
        }
        const { text, target, source, context, glossary, formality, instructions } = validatedData.data;


        const finalInstructions = instructions || (formality ? `Use ${formality} tone` : undefined);


        if (Array.isArray(target)) {
            const translationPromises = target.map((targetLang) =>
                client.translate(text as string, {
                    target: targetLang,
                    source,
                    context,
                    glossary,
                    instructions: finalInstructions,
                })
            );

            const results = await Promise.all(translationPromises);


            const formattedResults = results.map((result: any, index) => ({
                target: target[index],
                translatedText: result.text,
                model: result.model
            }));

            return successResponse(res, 100, formattedResults, 200);
        }

        // Single target case
        const result: any = await client.translate(text as string, {
            target: target as string,
            source,
            context,
            glossary,
            instructions: finalInstructions,
        });

        return successResponse(res, 100, {
            target,
            translatedText: result.text,
            model: result.model
        }, 200);
    } catch (error: any) {
        console.error("Translate error:", error);
        return errorResponse(res, 101, 500);
    }
};

export const translateJSONToJSON = async (req: Request, res: Response) => {
    try {
        const validatedData = translateJSONToJSONSchema.safeParse(req.body);
        if (!validatedData.success) {
            return errorResponse(res, 10, 400, validatedData.error.format());
        }

        const { json, target, source, context, glossary, formality, instructions } = validatedData.data;
        const finalInstructions = instructions || (formality ? `Use ${formality} tone` : undefined);


        const extracted = extractStrings(json);
        if (extracted.length === 0) {
            return successResponse(res, 100, { json, target }, 200);
        }

        const valuesToTranslate = extracted.map(e => e.value);

        let translatedValues: string[] = [];

        try {

            client.languages().then(langs => {
                const isGuSupported = langs.some(l => l.code === 'gu');

            }).catch(e => console.error("[Diagnostic] Failed to fetch languages:", e.message));

            const results: any = await client.translate(valuesToTranslate, {
                target,
                source,
                context,
                glossary,
                instructions: finalInstructions,
            });
            translatedValues = results.map((r: any) => r.text);
        } catch (batchError: any) {
            console.error(`[Batch Error] Status: ${batchError.status}, Message: ${batchError.message}`);
            // Fallback: If batch fails with 404, translate one by one
            if (batchError.status === 404) {
                console.warn("Batch translation 404, falling back to individual translations...");
                const individualResults = await Promise.all(
                    valuesToTranslate.map(text =>
                        client.translate(text, {
                            target,
                            source,
                            context,
                            glossary,
                            instructions: finalInstructions,
                        })
                    )
                );
                translatedValues = individualResults.map((r: any) => r.text);
            } else {
                throw batchError;
            }
        }

        // 3. Map translated results back to their paths
        const translatedItems = extracted.map((item, index) => ({
            path: item.path,
            value: translatedValues[index]
        }));

        // 4. Reconstruct the original nested JSON structure
        const translatedJson = reconstructObject(json, translatedItems);

        return successResponse(res, 100, {
            json: translatedJson,
            target
        }, 200);
    } catch (error: any) {
        console.error("Translate JSON error:", error.message, (error as any).status);
        return errorResponse(res, 101, 500);
    }
};



export const translateJSONStream = async (req: Request, res: Response) => {
    try {
        const validatedData = translateJSONToJSONSchema.safeParse(req.body);
        if (!validatedData.success) {
            res.status(400).json(errorResponse(res, 10, 400, validatedData.error.format()));
            return;
        }

        const { json, target, source, context, glossary, formality, instructions } = validatedData.data;
        const finalInstructions = instructions || (formality ? `Use ${formality} tone` : undefined);

        // SSE Headers
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();

        const extracted = extractStrings(json);
        let translatedItems: { path: string[]; value: string }[] = [];


        res.write(`data: ${JSON.stringify({ json })}\n\n`);


        for (let i = 0; i < extracted.length; i++) {
            try {
                const result: any = await client.translate(extracted[i].value, {
                    target,
                    source,
                    context,
                    glossary,
                    instructions: finalInstructions
                });


                translatedItems.push({
                    path: extracted[i].path,
                    value: result.text
                });


                const partialJson = reconstructObject(json, translatedItems);


                res.write(`data: ${JSON.stringify({ json: partialJson })}\n\n`);
            } catch (err: any) {
                console.error(`Stream individual translate error for "${extracted[i].value}":`, err.message);

            }
        }


        const finalJson = reconstructObject(json, translatedItems);
        res.write(`data: ${JSON.stringify({ done: true, json: finalJson })}\n\n`);
        res.end();

    } catch (error) {
        console.error("Stream translation failed:", error);
        res.write(`data: ${JSON.stringify({ error: "Translation failed" })}\n\n`);
        res.end();
    }
};