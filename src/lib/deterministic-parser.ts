import { DockerIntent, DockerService, DockerNetwork, BlockedRequest } from "@/types/docker";


export function parseDeterministicIntent(prompt: string): DockerIntent | null {
    const p = prompt.toLowerCase();

    
    const isNaturalLanguage = p.split(' ').length > 8 ||
        /how|please|should|can|i want|help|help me/i.test(p);

    if (isNaturalLanguage) {
        return null; 
    }

    const services: DockerService[] = [];
    const networks: DockerNetwork[] = [];
    const blockedRequests: BlockedRequest[] = [];

    const hasNode = /\bnode|nextjs\b/i.test(p);
    const hasPython = /\bpython|fastapi|flask\b/i.test(p);
    const hasPostgres = /\bpostgres|postgresql\b/i.test(p);
    const hasRedis = /\bredis\b/i.test(p);
    const requestsRoot = /\broot|superuser|run as root\b/i.test(p);

    if (requestsRoot) {
        blockedRequests.push({
            type: "RUN_AS_ROOT",
            val: "root",
            reason: "Containers must not run as root user for security reasons. We enforce non-root execution."
        });
    }

    if (hasNode) {
        services.push({
            name: "web",
            runtime: "nodejs",
            ports: extractPorts(p) || ["3000:3000"],
            volumes: [],
            env: {},
            depends_on: hasPostgres ? ["db"] : (hasRedis ? ["cache"] : []),
        });
    }

    if (hasPython) {
        services.push({
            name: "api",
            runtime: "python",
            ports: extractPorts(p) || ["8000:8000"],
            volumes: [],
            env: {},
            depends_on: hasPostgres ? ["db"] : (hasRedis ? ["cache"] : []),
        });
    }

    if (hasPostgres) {
        networks.push({ name: "db_internal", internal: true });

        
        const dbPorts = extractPorts(p);
        if (dbPorts && dbPorts.length > 0) {
            blockedRequests.push({
                type: "EXPOSE_DATABASE_PORT",
                val: dbPorts[0],
                reason: "Databases must not be publicly exposed for security reasons."
            });
        }

        services.push({
            name: "db",
            image: "postgres:15-alpine",
            ports: [], 
            volumes: ["postgres_data:/var/lib/postgresql/data"],
            env: { POSTGRES_PASSWORD: "secure_password_please_change" },
            depends_on: [],
        });
    }

    if (hasRedis) {
        networks.push({ name: "db_internal", internal: true });
        services.push({
            name: "cache",
            image: "redis:7-alpine",
            ports: [],
            volumes: ["redis_data:/data"],
            env: {},
            depends_on: [],
        });
    }

    if (services.length === 0) return null;

    return {
        services,
        networks: networks.length > 0 ? networks : [{ name: "frontend", internal: false }],
        blockedRequests
    };
}

function extractPorts(p: string): string[] | null {
    const match = p.match(/\bport\s+(\d+)\b/i);
    if (match) {
        const port = match[1];
        return [`${port}:${port}`];
    }
    return null;
}
