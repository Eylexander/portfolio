# syntax=docker/dockerfile:1

#############
# build-env #
#############

FROM cosmtrek/air:v1.64.5

ENV MONGODB_URI=mongodb://database:27017/portfolio
# air image ships Go 1.25; go.mod needs 1.26. ponytail: drop once air's image catches up.
ENV GOTOOLCHAIN=auto

RUN apt-get update \
  && apt-get install openssh-client -y

WORKDIR /go/src/

COPY . .

EXPOSE 8000/tcp

ENTRYPOINT ["air", "-c", "/go/src/.air.toml"]