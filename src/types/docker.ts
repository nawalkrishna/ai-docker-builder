import { z } from "zod";

export const ServiceRuntimeSchema = z.enum(["nodejs", "python", "static", "custom"]);

export const DockerServiceSchema = z.object({
    name: z.string().describe("The name of the service (e.g., 'web', 'db', 'api')"),
    runtime: ServiceRuntimeSchema.optional().describe("Predefined runtime for Dockerfile generation"),
    image: z.string().optional().describe("External image to use if no runtime is specified"),
    ports: z.array(z.string()).default([]).describe("Ports to expose (e.g., ['8000:8000'])"),
    volumes: z.array(z.string()).default([]).describe("Volume mounts (e.g., ['postgres_data:/var/lib/postgresql/data'])"),
    env: z.record(z.string(), z.string()).default({}).describe("Environment variables"),
    depends_on: z.array(z.string()).default([]).describe("Service dependencies"),
    resources: z.object({
        cpu: z.string().optional().describe("CPU limit (e.g., '0.5')"),
        memory: z.string().optional().describe("Memory limit (e.g., '512M')"),
    }).optional(),
});

export const DockerNetworkSchema = z.object({
    name: z.string().describe("The name of the network"),
    internal: z.boolean().default(false).describe("Whether the network is internal (private)"),
});

export const BlockedRequestSchema = z.object({
    type: z.string(),
    val: z.union([z.string(), z.number()]),
    reason: z.string()
});

export const DockerIntentSchema = z.object({
    services: z.array(DockerServiceSchema),
    networks: z.array(DockerNetworkSchema),
    blockedRequests: z.array(BlockedRequestSchema).optional().default([])
});

export type DockerService = z.infer<typeof DockerServiceSchema>;
export type DockerNetwork = z.infer<typeof DockerNetworkSchema>;
export type DockerIntent = z.infer<typeof DockerIntentSchema>;
export type BlockedRequest = z.infer<typeof BlockedRequestSchema>;
export type ServiceRuntime = z.infer<typeof ServiceRuntimeSchema>;
