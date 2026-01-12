import { DockerService } from "@/types/docker";

export interface DockerfileTemplate {
  runtime: string;
  generate(service: DockerService): string;
}

const nodejsTemplate: DockerfileTemplate = {
  runtime: "nodejs",
  generate: (service) => {
    return `FROM node:20-slim AS base
ENV NODE_ENV=production
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci --only=production

FROM base AS runner
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

COPY --from=deps /app/node_modules ./node_modules
COPY . .

${service.ports.length > 0 ? `EXPOSE ${service.ports.map(p => p.split(':')[1] || p).join(' ')}` : ''}

CMD ["npm", "start"]`;
  }
};

const pythonTemplate: DockerfileTemplate = {
  runtime: "python",
  generate: (service) => {
    return `FROM python:3.11-slim AS builder
WORKDIR /app
COPY requirements.txt .
RUN pip install --user --no-cache-dir -r requirements.txt

FROM python:3.11-slim AS runner
WORKDIR /app
RUN useradd -m appuser
USER appuser

COPY --from=builder /root/.local /home/appuser/.local
COPY . .

ENV PATH=/home/appuser/.local/bin:$PATH

${service.ports.length > 0 ? `EXPOSE ${service.ports.map(p => p.split(':')[1] || p).join(' ')}` : ''}

CMD ["python", "main.py"]`;
  }
};

const staticTemplate: DockerfileTemplate = {
  runtime: "static",
  generate: (service) => {
    return `FROM nginx:alpine
COPY . /usr/share/nginx/html
${service.ports.length > 0 ? `EXPOSE ${service.ports.map(p => p.split(':')[1] || p).join(' ')}` : ''}
CMD ["nginx", "-g", "daemon off;"]`;
  }
};

const templates: Record<string, DockerfileTemplate> = {
  nodejs: nodejsTemplate,
  python: pythonTemplate,
  static: staticTemplate,
};

export function generateDockerfile(service: DockerService): string {
  if (service.image || !service.runtime) {
    return `# No Dockerfile generated for service "${service.name}" as it uses an external image: ${service.image || 'N/A'}`;
  }

  const template = templates[service.runtime];
  if (!template) {
    return `# Service "${service.name}" uses an unsupported runtime: ${service.runtime}`;
  }

  return template.generate(service);
}
