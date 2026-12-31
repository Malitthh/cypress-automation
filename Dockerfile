# The tag must match the Cypress version in package.json: this image brings that Cypress, Chrome and Node.js.
FROM cypress/included:16.7.0

WORKDIR /e2e
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ENTRYPOINT ["npx", "cypress", "run"]
CMD ["--browser", "chrome"]
