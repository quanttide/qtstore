// Package version 是 provider 自身的版本标识，供 /version 与 /healthz 回报。
//
// 版本号只在这里改；仓的发行版本（CHANGELOG）由收口处统一决定，两者不联动。
package version

// Version 是 provider 二进制版本，与 /healthz、/version 的响应一致。
const Version = "0.1.0-alpha.1"
