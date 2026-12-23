FROM node:16-alpine
RUN adduser -D pageshotman && mkdir /app && chown pageshotman:pageshotman /app \
    && apk add --no-cache fontconfig font-noto-cjk && fc-cache -f
USER pageshotman

ENV NODE_ENV="production"

WORKDIR /app

# add npm package
COPY package.json /app/package.json
RUN cd /app && npm i --production \
    && chmod +x /app/node_modules/puppeteer/.local-chromium/linux-1002410/chrome-linux/chrome

USER root
RUN cp /app/node_modules/puppeteer/.local-chromium/linux-1002410/chrome-linux/chrome_sandbox /usr/local/sbin/chrome-devel-sandbox \
    && chown root:root /usr/local/sbin/chrome-devel-sandbox \
    && chmod 4755 /usr/local/sbin/chrome-devel-sandbox
ENV CHROME_DEVEL_SANDBOX=/usr/local/sbin/chrome-devel-sandbox
USER pageshotman

# copy code
COPY --chown=pageshotman:pageshotman . /app

EXPOSE 5000

ENTRYPOINT ["node", "/app/bin/docker-entrypoint.js"]
CMD ["npm", "run", "start"]

