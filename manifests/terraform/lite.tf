# =============================================================================
# lite 端静态托管桶 + CDN + DNS（lite.store.quanttide.com）
#
# 链路：OSS 静态网站桶（私有）→ CDN 加速 + 私有回源鉴权 → CNAME（云解析）→ 浏览器
#
# 说明：
#   - 产物是 `src/lite` 的 vite 构建（`dist/`），部署流水线见
#     `.github/workflows/deploy-lite.yml`（`lite/*` tag 触发）。
#   - SPA 回退：桶的 error_document 也指 index.html——前端路由（/store/:id、/board）
#     这类路径回源时 404，OSS 用 index.html 兜底，浏览器再执行前端路由。
#   - 私有回源鉴权与证书口径同 cdn.tf：账号级 RAM 角色 + 域名级 l2_oss_key 开关；
#     证书用 *.quanttide.com 泛域名证书，terraform 不管理证书内容。
# =============================================================================

resource "alicloud_oss_bucket" "lite" {
  bucket        = "qtstore-lite"
  storage_class = "Standard"

  website {
    index_document = "index.html"
    # SPA 回退：前端路由的任意路径都回 index.html
    error_document = "index.html"
  }

  tags = {
    App = "qtstore-lite"
    Env = "production"
  }
}

resource "alicloud_cdn_domain_new" "lite" {
  domain_name = "lite.store.quanttide.com"
  cdn_type    = "web"
  scope       = "global"

  sources {
    content  = format("%s.%s", alicloud_oss_bucket.lite.bucket, alicloud_oss_bucket.lite.extranet_endpoint)
    type     = "oss"
    port     = 80
    priority = 20
  }
}

# 私有 Bucket 回源开关（同 site：private_oss_auth=on）
resource "alicloud_cdn_domain_config" "lite_private_back" {
  domain_name   = alicloud_cdn_domain_new.lite.domain_name
  function_name = "l2_oss_key"
  function_args {
    arg_name  = "private_oss_auth"
    arg_value = "on"
  }
}

# 根路径改写为 /index.html（私有回源与 OSS 静态托管默认首页冲突的同一个绕法）
resource "alicloud_cdn_domain_config" "lite_root_rewrite" {
  domain_name   = alicloud_cdn_domain_new.lite.domain_name
  function_name = "back_to_origin_url_rewrite"
  function_args {
    arg_name  = "source_url"
    arg_value = "^/$"
  }
  function_args {
    arg_name  = "target_url"
    arg_value = "/index.html"
  }
  function_args {
    arg_name  = "flag"
    arg_value = "break"
  }
}

# 强制 HTTPS
resource "alicloud_cdn_domain_config" "lite_https_force" {
  domain_name   = alicloud_cdn_domain_new.lite.domain_name
  function_name = "https_force"
  function_args {
    arg_name  = "enable"
    arg_value = "on"
  }
}

# DNS：lite.store.quanttide.com → CDN CNAME
resource "alicloud_alidns_record" "lite" {
  domain_name = "quanttide.com"
  rr          = "lite.store"
  type        = "CNAME"
  value       = alicloud_cdn_domain_new.lite.cname
  ttl         = 600
}
