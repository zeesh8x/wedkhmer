FROM node:22-alpine
WORKDIR /srv/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY shared/ /srv/shared/
COPY frontend/ .
RUN npm run build
ENV NODE_ENV=production
USER node
CMD ["npm", "start"]
