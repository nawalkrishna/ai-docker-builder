import { DockerIntent } from "@/types/docker";


export function generateDockerComposeYaml(intent: DockerIntent): string {
    let yaml = "version: '3.8'\n\nservices:\n";

    intent.services.forEach((service) => {
        yaml += `  ${service.name}:\n`;
        if (service.image) {
            yaml += `    image: ${service.image}\n`;
        } else if (service.runtime) {
            yaml += `    build:\n`;
            yaml += `      context: .\n`;
            yaml += `      dockerfile: Dockerfile.${service.name}\n`;
        }

        if (service.ports && service.ports.length > 0) {
            yaml += `    ports:\n`;
            service.ports.forEach((port) => {
                yaml += `      - "${port}"\n`;
            });
        }

        if (service.volumes && service.volumes.length > 0) {
            yaml += `    volumes:\n`;
            service.volumes.forEach((vol) => {
                yaml += `      - ${vol}\n`;
            });
        }

        if (service.env && Object.keys(service.env).length > 0) {
            yaml += `    environment:\n`;
            Object.entries(service.env).forEach(([key, value]) => {
                yaml += `      ${key}: ${value}\n`;
            });
        }

        if (service.depends_on && service.depends_on.length > 0) {
            yaml += `    depends_on:\n`;
            service.depends_on.forEach((dep) => {
                yaml += `      - ${dep}\n`;
            });
        }

        if (service.resources) {
            yaml += `    deploy:\n`;
            yaml += `      resources:\n`;
            yaml += `        limits:\n`;
            if (service.resources.cpu) yaml += `          cpus: '${service.resources.cpu}'\n`;
            if (service.resources.memory) yaml += `          memory: ${service.resources.memory}\n`;
        }

        if (intent.networks && intent.networks.length > 0) {
            yaml += `    networks:\n`;
            intent.networks.forEach((net) => {
                yaml += `      - ${net.name}\n`;
            });
        }
        yaml += "\n";
    });

    if (intent.networks && intent.networks.length > 0) {
        yaml += "networks:\n";
        intent.networks.forEach((net) => {
            yaml += `  ${net.name}:\n`;
            if (net.internal) {
                yaml += `    internal: true\n`;
            }
        });
    }

    return yaml;
}
