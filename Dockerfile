FROM node:22-slim

WORKDIR /app

# Install dependencies using package.json (no package-lock.json in workspace)
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy project source and build the production client bundle
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
