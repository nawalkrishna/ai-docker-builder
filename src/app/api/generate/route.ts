import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import OpenAI from "openai";
import { DockerIntentSchema } from "@/types/docker";
import { generateDockerfile } from "@/generators/dockerfile";
import { generateDockerComposeYaml } from "@/generators/docker-compose";
import { validateDockerIntent } from "@/validators/security";
import { rateLimiter } from "@/lib/rate-limiter";
import { logger } from "@/lib/logger";
import { parseDeterministicIntent } from "@/lib/deterministic-parser";

const GENERATE_RATE_LIMIT = {
    windowMs: 60 * 1000,
    maxRequests: 5,
};

export async function POST(req: NextRequest) {
    if (!process.env.OPENAI_API_KEY) {
        return NextResponse.json({ error: "OpenAI API key is not configured." }, { status: 500 });
    }

    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });
    const ip = req.headers.get("x-forwarded-for") || "unknown";


    const rl = await rateLimiter.check(ip, GENERATE_RATE_LIMIT);
    if (!rl.success) {
        logger.warn("Rate limit exceeded", { ip, rl });
        return NextResponse.json(
            { error: "Too many requests. Please wait a minute." },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": rl.limit.toString(),
                    "X-RateLimit-Remaining": rl.remaining.toString(),
                    "X-RateLimit-Reset": rl.reset.toString(),
                }
            }
        );
    }

    try {
        const body = await req.json();
        const { prompt } = body;

        if (!prompt || typeof prompt !== "string" || prompt.length > 500) {
            return NextResponse.json({ error: "Invalid prompt. Max length 500 characters." }, { status: 400 });
        }


        let intent = parseDeterministicIntent(prompt);
        let usedAI = false;

        if (!intent) {
            usedAI = true;
            logger.info("Deterministic parsing failed or was skipped. Calling AI.", { ip, prompt });

            const response = await openai.chat.completions.create({
                model: "gpt-4-turbo-preview",
                messages: [
                    {
                        role: "system",
                        content: `You are a SECURITY-FIRST Docker configuration assistant. 
    Convert the user's natural language request into a strict JSON object following the provided schema.

    STRICT RULES:
    1. If the input is garbage, non-technical, or does not clearly describe infrastructure/software services, return {"error": "UNRESOLVABLE_INTENT"}.
    2. NEVER guess or hallucinate services if the intent is unclear.
    3. SECURITY POLICY:
       - DO NOT expose database ports (5432, 3306, 6379, etc.) to the host even if requested.
       - DO NOT run containers as root.
       - If the user explicitly requests an insecure action (e.g. "expose postgres port"), DO NOT apply it. Instead, record it in the "blockedRequests" array.
    4. Runtimes must be: "nodejs", "python", "static".

    Schema Description:
    {
      "services": [
        {
          "name": "string",
          "runtime": "nodejs" | "python" | "static" (optional),
          "image": "string" (optional),
          "ports": ["string"],
          "volumes": ["string"],
          "env": {"key": "string"},
          "depends_on": ["string"],
          "resources": { "cpu": "string", "memory": "string" }
        }
      ],
      "networks": [
        { "name": "string", "internal": "boolean" }
      ],
      "blockedRequests": [
        { "type": "EXPOSE_DATABASE_PORT" | "RUN_AS_ROOT", "val": "string", "reason": "string" }
      ]
    }`,
                    },
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                response_format: { type: "json_object" },
                temperature: 0.1,
            }, {
                timeout: 25000,
            });

            const content = response.choices[0].message.content;
            if (!content) throw new Error("EMPTY_RESPONSE");

            const rawIntent = JSON.parse(content);


            if (rawIntent.error === "UNRESOLVABLE_INTENT") {
                logger.warn("AI signaled unresolvable intent", { ip, prompt });
                return NextResponse.json({
                    error: "Unable to infer infrastructure intent. Please specify a service or runtime (e.g., 'node port 3000')."
                }, { status: 400 });
            }

            const intentResult = DockerIntentSchema.safeParse(rawIntent);

            if (!intentResult.success) {
                logger.error("LLM Schema Validation Failed", { errors: intentResult.error.format(), content });
                return NextResponse.json({
                    error: "AI failed to generate a secure configuration. Try a simpler prompt.",
                    details: intentResult.error.format()
                }, { status: 422 });
            }
            intent = intentResult.data;
        } else {
            logger.info("Deterministic parsing successful.", { ip, prompt });
        }


        const isMeaningfulIntent = intent.services &&
            intent.services.length > 0 &&
            intent.services.some(s => s.runtime || s.image);

        if (!isMeaningfulIntent) {
            logger.warn("Unresolvable intent detected", { ip, prompt, intent });
            return NextResponse.json({
                error: "Unable to infer infrastructure intent."
            }, { status: 400 });
        }


        const dockerfiles = intent.services
            .filter(s => s.runtime && !s.image)
            .map(s => ({
                name: `Dockerfile.${s.name}`,
                content: generateDockerfile(s)
            }));

        const dockerCompose = generateDockerComposeYaml(intent);
        const { warnings, posture } = validateDockerIntent(intent);

        return NextResponse.json({
            intent,
            files: {
                dockerfiles,
                dockerCompose
            },
            warnings,
            posture,
            usedAI
        });

    } catch (error: any) {
        if (error instanceof OpenAI.APIConnectionError || error.code === 'ETIMEDOUT') {
            logger.error("OpenAI Timeout/Connection Error", { ip });
            return NextResponse.json({ error: "The AI service is temporarily unavailable or timed out. Please try again." }, { status: 504 });
        }

        logger.error("Generate API Error", { ip }, error);
        return NextResponse.json({ error: "An internal server error occurred. Please try a simpler input." }, { status: 500 });
    }
}
