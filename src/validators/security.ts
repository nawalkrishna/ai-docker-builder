import { DockerIntent } from "@/types/docker";

export interface ValidationWarning {
    level: "warning" | "error" | "info" | "critical" | "high";
    message: string;
}

export interface SecurityPosture {
    score: number; 
    summary: string;
    checksPassed: number;
    totalChecks: number;
}

export function validateDockerIntent(intent: DockerIntent): {
    warnings: ValidationWarning[],
    posture: SecurityPosture
} {
    const warnings: ValidationWarning[] = [];
    let scorePoints = 100;
    let checksPassed = 0;

    const hasBlockedIntents = !!(intent.blockedRequests && intent.blockedRequests.length > 0);
    const totalChecks = 6;

    
    let dbExposed = false;
    intent.services.forEach((service) => {
        const isDbService = /db|postgres|mysql|redis|mongodb/i.test(service.name) ||
            (service.image && /db|postgres|mysql|redis|mongodb/i.test(service.image));

        if (isDbService) {
            const hasBoundPort = service.ports.some(p => {
                const parts = p.split(':');
                return parts.length > 1 && parts[0] !== '127.0.0.1';
            });

            if (hasBoundPort) {
                dbExposed = true;
                warnings.push({
                    level: "critical",
                    message: `CRITICAL: Service "${service.name}" (Database) has an exposed port in the final configuration.`,
                });
            }

            if (!service.volumes || service.volumes.length === 0) {
                warnings.push({
                    level: "warning",
                    message: `Service "${service.name}" is stateful but lacks persistent volumes. Data will be lost.`,
                });
            }
        }

        if (!service.resources || (!service.resources.cpu && !service.resources.memory)) {
            warnings.push({
                level: "high",
                message: `Service "${service.name}" has no resource limits. High risk of noisy-neighbor or OOM issues.`,
            });
        }
    });

    if (!dbExposed) checksPassed++; else scorePoints -= 40;

    
    const usesCustomRoot = intent.services.some(s => s.image && /root/i.test(s.image));
    if (!usesCustomRoot) checksPassed++; else {
        scorePoints -= 30;
        warnings.push({
            level: "critical",
            message: "One or more services are confirmed or likely running as root user."
        });
    }

    
    const isMultiService = intent.services.length > 1;
    const hasBackendService = intent.services.some(s => /db|postgres|mysql|redis|mongodb|api|worker/i.test(s.name));

    if (isMultiService && hasBackendService) {
        const hasIsolatedNetworks = intent.networks.some(n => n.internal);
        if (hasIsolatedNetworks) checksPassed++; else {
            scorePoints -= 15;
            warnings.push({
                level: "high",
                message: "All services share the same network. Consider isolating backend services."
            });
        }
    } else {
        checksPassed++;
    }

    
    const allHaveLimits = intent.services.every(s => s.resources?.cpu && s.resources?.memory);
    if (allHaveLimits) checksPassed++; else {
        scorePoints -= 15;
    }

    
    const dbsHaveVolumes = intent.services.filter(s => /db|postgres|mysql/i.test(s.name)).every(s => s.volumes.length > 0);
    if (dbsHaveVolumes) checksPassed++; else {
        scorePoints -= 10;
    }

    
    if (hasBlockedIntents) {
        intent.blockedRequests!.forEach(req => {
            scorePoints -= 40;
            const message = req.type === 'RUN_AS_ROOT'
                ? "Your request to run the container as root was blocked for security reasons."
                : `CRITICAL POLICY VIOLATION: Your request to expose database port ${req.val} was blocked for security reasons.`;

            warnings.push({
                level: "critical",
                message
            });
        });
    } else {
        checksPassed++;
    }

    if (hasBlockedIntents && scorePoints > 60) {
        scorePoints = 60;
    }

    const postureScore = Math.max(0, scorePoints);
    const posture: SecurityPosture = {
        score: postureScore,
        summary: postureScore > 85 ? "EXCELLENT" : (postureScore > 60 ? "GOOD" : "NEEDS IMPROVEMENT"),
        checksPassed,
        totalChecks
    };

    if (hasBlockedIntents && (posture.summary === "GOOD" || posture.summary === "EXCELLENT")) {
        posture.summary = "NEEDS IMPROVEMENT";
    }

    return { warnings, posture };
}
