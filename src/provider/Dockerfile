# qtstore provider：多阶段构建，最终镜像只带二进制与门店数据。
#
# 构建上下文是仓库根（docker build -f src/provider/Dockerfile .）：
# 门店数据的唯一事实源是 src/site/data/stores.json，构建时拷进镜像 /data/stores.json。
# FC 上没有外挂卷，所以数据随镜像走；改了一家店要重发一次镜像。
#
# 无第三方依赖，go.mod 之外没有 go.sum，构建不需要 git。

FROM golang:1.26-alpine AS build

# 版本段来自镜像 tag（CI 由 build-arg 注入）
ARG VERSION=dev

WORKDIR /src

COPY src/provider/go.mod ./
COPY src/provider/ ./

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath \
  -ldflags="-s -w -X github.com/quanttide/qtstore-provider/internal/version.Version=${VERSION}" \
  -o /out/qtstore-server ./cmd/server

FROM alpine:3.20

# tzdata 是 TZ 生效的前提：alpine 默认没有时区库，Go 会退回 UTC，
# 看板的「最忙时段」就会拿 UTC 小时当作本地小时（17 点下的单显示 09）。
RUN apk add --no-cache tzdata \
 && addgroup -S app && adduser -S -G app app

COPY --from=build /out/qtstore-server /usr/local/bin/qtstore-server
COPY src/site/data/stores.json /data/stores.json

USER app

ENV QTSTORE_PORT=8080 \
    QTSTORE_STORES_FILE=/data/stores.json \
    TZ=Asia/Shanghai

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/qtstore-server"]
