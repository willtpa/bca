FROM node:18.11.0-alpine
RUN adduser -D -u 502 -g 'TripleA' triplea
WORKDIR /home/triplea
COPY . .
RUN npm install
RUN npm audit fix
CMD pm2-runtime pm2.config.js