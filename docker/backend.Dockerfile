# syntax=docker/dockerfile:1

###########
# builder #
###########

FROM golang:trixie AS builder

LABEL maintainer="Eylexander <me@eylexander.fr>"

ENV MONGODB_URI=mongodb://database:27017/portfolio

WORKDIR /go/src/

COPY go.mod go.sum ./
RUN go mod download

COPY . .

## Build server
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o portfolio-server ./src/cmd/main.go

################
# target image #
################

FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/app

COPY --from=builder /go/src/portfolio-server /opt/app/portfolio-server

EXPOSE 8000/tcp

ENTRYPOINT [ "/opt/app/portfolio-server" ]