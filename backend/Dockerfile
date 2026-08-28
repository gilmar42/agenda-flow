# Build stage
FROM node:20-alpine AS build

WORKDIR /app

ARG DATABASE_URL="mysql://root:password@localhost:3306/agendaflow"
ENV DATABASE_URL=$DATABASE_URL

COPY package*.json ./
RUN npm ci

COPY . .

# Generate Prisma client
RUN npx prisma generate

RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma

EXPOSE 3001

CMD ["sh", "-c", "until ./node_modules/.bin/prisma db push --skip-generate; do echo 'Aguardando MySQL para sincronizar o schema...'; sleep 5; done; node dist/src/main"]
