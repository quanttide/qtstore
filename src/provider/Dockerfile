# qtstore provider：多阶段构建，最终镜像只带二进制。
#
# 门店数据不带进镜像——事实源是仓里的 src/site/data/stores.json，
# 运行时把它挂到 QTSTORE_STORES_FILE（镜像默认 /data/stores.json）。
#
# 无第三方依赖，go.mod 之外没有 go.sum，构建不需要 git。

FROM golang:1.26-alpine AS build

WORKDIR /src

COPY go.mod ./
COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/qtstore-server ./cmd/server

FROM alpine:3.20

RUN addgroup -S app && adduser -S -G app app

COPY --from=build /out/qtstore-server /usr/local/bin/qtstore-server

USER app

ENV QTSTORE_PORT=8080 \
    QTSTORE_STORES_FILE=/data/stores.json

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/qtstore-server"]
