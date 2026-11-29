FROM node:20-alpine
WORKDIR /app
COPY . .
ENV PORT=8080 DATA_FILE=/data/db.json
RUN mkdir -p /data && chown node:node /data
VOLUME /data
EXPOSE 8080
USER node
CMD ["node", "server/server.js"]
