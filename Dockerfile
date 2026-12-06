FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY server.js views.js content.js ./
COPY public ./public
ENV PORT=3000 DATA_DIR=/app/data NODE_ENV=production
RUN mkdir -p /app/data
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node", "--no-warnings", "--experimental-sqlite", "server.js"]
