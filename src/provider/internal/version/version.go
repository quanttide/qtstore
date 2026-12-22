// Package version 保存构建版本号。
//
// 本地构建默认 dev；发布构建由 Dockerfile 用 -ldflags 注入，取值就是镜像 tag 的版本段
// （provider/v0.1.0-alpha.3 → 0.1.0-alpha.3），所以 /healthz 与 /version 的版本号
// 永远跟 tag 对得上，不用手工改这个文件。
package version

// Version 是当前构建的版本号。
var Version = "dev"
