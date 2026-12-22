//! 量潮街遇门店命令行工具：`health`、`store list`、`store get`。
//!
//! 输出面向人读（短表格、一句人话的错误），不打印原始 JSON。
//! 错误消息拼在 `api::ApiError`，退出码语义单点在 `core::exit`。

use clap::{Parser, Subcommand};

mod api;
mod core;
mod health;
mod store;

use core::exit;

#[derive(Parser)]
#[command(name = "qtstore", about = "量潮街遇门店命令行工具", version)]
struct Cli {
    /// 接口基址（缺省读 QTSTORE_API_BASE_URL，默认 http://localhost:8080）
    #[arg(long, global = true, value_name = "URL")]
    base_url: Option<String>,
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// 接口活没活：GET /healthz，打印 ok 与版本
    Health,
    /// 门店：列表与单店详情
    Store {
        #[command(subcommand)]
        action: StoreAction,
    },
}

#[derive(Subcommand)]
enum StoreAction {
    /// 列出所有门店（店名与营业时间）
    List,
    /// 看一家店的详情
    Get {
        /// 门店 id（如 sofa-coffee）
        id: String,
    },
}

/// 命令错误：一句人话 + 退出码（命令不自带字面量）。
struct CmdError {
    message: String,
    code: i32,
}

impl CmdError {
    fn usage(message: String) -> Self {
        Self {
            message,
            code: exit::USAGE,
        }
    }

    fn not_found(message: String) -> Self {
        Self {
            message,
            code: exit::NOT_FOUND,
        }
    }
}

fn cmd_error(error: api::ApiError) -> CmdError {
    if matches!(&error, api::ApiError::Http { status: 404, .. }) {
        CmdError::not_found(error.to_string())
    } else {
        CmdError::usage(error.to_string())
    }
}

fn run_health(base: &str) -> Result<(), CmdError> {
    let url = api::url(base, "/healthz");
    let raw = api::get(&url).map_err(cmd_error)?;
    let health =
        health::parse(&raw).map_err(|reason| cmd_error(api::ApiError::NotJson { url, reason }))?;
    println!("{}", health.render());
    Ok(())
}

fn run_store_list(base: &str) -> Result<(), CmdError> {
    let url = api::url(base, "/stores");
    let raw = api::get(&url).map_err(cmd_error)?;
    let stores = store::parse_stores(&raw)
        .map_err(|reason| cmd_error(api::ApiError::NotJson { url, reason }))?;
    print!("{}", store::render_list(&stores));
    Ok(())
}

fn run_store_get(base: &str, id: &str) -> Result<(), CmdError> {
    let url = api::url(base, &format!("/stores/{id}"));
    let raw = match api::get(&url) {
        Ok(raw) => raw,
        Err(api::ApiError::Http { status: 404, .. }) => {
            return Err(CmdError::not_found(format!("没这家店：{id}")))
        }
        Err(error) => return Err(cmd_error(error)),
    };
    let store = store::parse_store(&raw)
        .map_err(|reason| cmd_error(api::ApiError::NotJson { url, reason }))?;
    print!("{}", store::render_detail(&store));
    Ok(())
}

fn run(cli: Cli) -> Result<(), CmdError> {
    let base = api::base_url(cli.base_url);
    match cli.command {
        Commands::Health => run_health(&base),
        Commands::Store { action } => match action {
            StoreAction::List => run_store_list(&base),
            StoreAction::Get { id } => run_store_get(&base, &id),
        },
    }
}

fn main() {
    let cli = Cli::parse();
    let code = match run(cli) {
        Ok(()) => exit::OK,
        Err(error) => {
            eprintln!("错误: {}", error.message);
            error.code
        }
    };
    if code != exit::OK {
        std::process::exit(code);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn usage_and_not_found_have_distinct_codes() {
        assert_eq!(CmdError::usage("x".into()).code, exit::USAGE);
        assert_eq!(
            CmdError::not_found("没这家店：x".into()).code,
            exit::NOT_FOUND
        );
        assert_ne!(
            CmdError::usage(String::new()).code,
            CmdError::not_found(String::new()).code
        );
    }

    #[test]
    fn http_404_maps_to_not_found_and_others_to_usage() {
        let error = api::ApiError::Http {
            url: "http://x/stores/none".into(),
            status: 404,
        };
        assert_eq!(cmd_error(error).code, exit::NOT_FOUND);

        let error = api::ApiError::Http {
            url: "http://x/stores".into(),
            status: 500,
        };
        assert_eq!(cmd_error(error).code, exit::USAGE);

        let error = api::ApiError::NotJson {
            url: "http://x/stores".into(),
            reason: "解析失败".into(),
        };
        assert_eq!(cmd_error(error).code, exit::USAGE);
    }
}
