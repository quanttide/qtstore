//! 端到端：起一个本地假接口，跑二进制，验人话输出与退出码。
//! 不依赖真服务；每个用例自带一份路由。

use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;
use std::process::Command;
use std::thread;

const STORES_JSON: &str = r#"[
  {"id":"sofa-coffee","name":"SOFA COFFEE","hours":"10:30–次日 01:00","city":"滁州"},
  {"id":"jin-gallery","name":"槿·画廊·咖啡","city":"滁州"}
]"#;

const STORE_JSON: &str = r#"{
  "id":"sofa-coffee",
  "name":"SOFA COFFEE",
  "branch":"悦达889店",
  "address":"琅琊区育新东路158号",
  "hours":"10:30–次日 01:00",
  "bestFor":["单人久坐","轻办公"],
  "wifi":true,
  "smoking":false
}"#;

fn qtstore() -> Command {
    Command::new(env!("CARGO_BIN_EXE_qtstore"))
}

/// 起一个假接口：按给定路由逐条应答，返回基址。
fn start_mock(routes: Vec<(&'static str, u16, &'static str)>) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    thread::spawn(move || {
        for (path, status, body) in routes {
            let Ok((mut stream, _)) = listener.accept() else {
                return;
            };
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut request_line = String::new();
            let _ = reader.read_line(&mut request_line);
            let requested = request_line.split_whitespace().nth(1).unwrap_or("");
            let reason = match status {
                200 => "OK",
                404 => "Not Found",
                500 => "Internal Server Error",
                _ => "Unknown",
            };
            let response = if requested == path {
                format!(
                    "HTTP/1.1 {status} {reason}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                    body.len()
                )
            } else {
                "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                    .to_string()
            };
            let _ = stream.write_all(response.as_bytes());
        }
    });
    format!("http://127.0.0.1:{port}")
}

fn run(base: &str, args: &[&str]) -> std::process::Output {
    qtstore()
        .args(args)
        .args(["--base-url", base])
        .env_remove("QTSTORE_API_BASE_URL")
        .output()
        .unwrap()
}

#[test]
fn health_prints_ok_and_version() {
    let base = start_mock(vec![(
        "/healthz",
        200,
        r#"{"status":"ok","version":"0.2.2"}"#,
    )]);
    let output = run(&base, &["health"]);
    assert!(
        output.status.success(),
        "stderr: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(String::from_utf8_lossy(&output.stdout).trim(), "ok 0.2.2");
}

#[test]
fn store_list_prints_names_and_hours_without_raw_json() {
    let base = start_mock(vec![("/stores", 200, STORES_JSON)]);
    let output = run(&base, &["store", "list"]);
    assert!(
        output.status.success(),
        "stderr: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    let stdout = String::from_utf8_lossy(&output.stdout);
    assert!(stdout.contains("店名"), "{}", stdout);
    assert!(stdout.contains("SOFA COFFEE"), "{}", stdout);
    assert!(stdout.contains("10:30–次日 01:00"), "{}", stdout);
    assert!(stdout.contains("槿·画廊·咖啡"), "{}", stdout);
    assert!(stdout.contains("待确认"), "没写营业时间的那家应显示待确认");
    assert!(stdout.contains("共 2 家"), "{}", stdout);
    assert!(!stdout.contains('{'), "不该打印原始 JSON: {}", stdout);
}

#[test]
fn store_get_prints_human_detail() {
    let base = start_mock(vec![("/stores/sofa-coffee", 200, STORE_JSON)]);
    let output = run(&base, &["store", "get", "sofa-coffee"]);
    assert!(
        output.status.success(),
        "stderr: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    let stdout = String::from_utf8_lossy(&output.stdout);
    assert!(stdout.starts_with("SOFA COFFEE · 悦达889店"), "{}", stdout);
    assert!(stdout.contains("地址"), "{}", stdout);
    assert!(stdout.contains("WiFi 有"), "{}", stdout);
    assert!(!stdout.contains('{'), "不该打印原始 JSON: {}", stdout);
}

#[test]
fn store_get_404_says_no_such_store_and_exits_three() {
    let base = start_mock(vec![("/stores/nope", 404, r#"{"error":"not found"}"#)]);
    let output = run(&base, &["store", "get", "nope"]);
    assert_eq!(output.status.code(), Some(3), "404 应以退出码 3 收尾");
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(stderr.contains("没这家店"), "{}", stderr);
}

#[test]
fn non_json_body_is_reported_as_such() {
    let base = start_mock(vec![("/healthz", 200, "<html>gateway</html>")]);
    let output = run(&base, &["health"]);
    assert_eq!(output.status.code(), Some(2), "返回体不是 JSON 应退出 2");
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(stderr.contains("不是预期的 JSON"), "{}", stderr);
}

#[test]
fn unreachable_service_is_reported_as_such() {
    // 占个端口再放掉，拿到一个没人听的地址。
    let port = {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        listener.local_addr().unwrap().port()
    };
    let output = run(&format!("http://127.0.0.1:{port}"), &["health"]);
    assert_eq!(output.status.code(), Some(2), "连不上应退出 2");
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(stderr.contains("连不上"), "{}", stderr);
}
