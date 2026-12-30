# Builds the interface and the API, and runs both from one small image.

FROM node:26.15.1-alpine AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM golang:1.27.5-alpine AS backend
WORKDIR /src
COPY backend/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /server .

# Empty base: no shell or packages, only the program and the files it serves.
FROM scratch
COPY --from=backend /server /server
COPY --from=frontend /src/dist /static
ENV STATIC_DIR=/static
# Any number except 0 runs without root.
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/server"]
