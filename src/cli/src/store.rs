//! 门店数据（`GET /stores`、`GET /stores/{id}`）的解析与展示。
//!
//! 字段跟 `src/site/data/schema.md` 一致（camelCase），缺省即"待确认"：
//! 文本空着不硬编，三态布尔显示 `待确认`。

use serde::Deserialize;
use serde_json::Value;

/// 门店列表的表头。
const HEADER_NAME: &str = "店名";
const HEADER_HOURS: &str = "营业时间";
/// 文本字段缺省时的显示。
const UNKNOWN: &str = "待确认";

/// 一家店。`id`、`name` 必备，其余按 schema 缺省。
#[derive(Debug, Clone, Default, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Store {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub branch: Option<String>,
    #[serde(default)]
    pub city: Option<String>,
    #[serde(default)]
    pub category: Option<String>,
    #[serde(default)]
    pub zone: Option<String>,
    #[serde(default)]
    pub address: Option<String>,
    #[serde(default)]
    pub hours: Option<String>,
    #[serde(default)]
    pub phone: Option<String>,
    #[serde(default)]
    pub parking: Option<String>,
    #[serde(default)]
    pub transit: Option<String>,
    #[serde(default)]
    pub seating_indoor: Option<String>,
    #[serde(default)]
    pub seating_outdoor: Option<String>,
    #[serde(default)]
    pub capacity_note: Option<String>,
    #[serde(default)]
    pub private_room: Option<bool>,
    #[serde(default)]
    pub best_for: Vec<String>,
    #[serde(default)]
    pub price_range: Option<String>,
    #[serde(default)]
    pub menu_tags: Vec<String>,
    #[serde(default)]
    pub stay_policy: Option<String>,
    #[serde(default)]
    pub invoice: Option<bool>,
    #[serde(default)]
    pub booking_required: Option<bool>,
    #[serde(default)]
    pub deposit: Option<bool>,
    #[serde(default)]
    pub min_spend: Option<bool>,
    #[serde(default)]
    pub pet_allowed: Option<bool>,
    #[serde(default)]
    pub power_outlet: Option<bool>,
    #[serde(default)]
    pub wifi: Option<bool>,
    #[serde(default)]
    pub smoking: Option<bool>,
    #[serde(default)]
    pub notes: Option<String>,
}

/// 解析 `/stores` 原文：接受门店数组，也接受 `{"stores": [...]}` 这类包一层。
pub fn parse_stores(raw: &str) -> Result<Vec<Store>, String> {
    let value: Value =
        serde_json::from_str(raw).map_err(|error| format!("解析失败（{}）", error))?;
    let items: Vec<Value> = match value {
        Value::Array(items) => items,
        Value::Object(object) => object
            .get("stores")
            .or_else(|| object.get("data"))
            .or_else(|| object.get("items"))
            .and_then(Value::as_array)
            .cloned()
            .ok_or_else(|| "既不是门店数组，也没有 stores 字段".to_string())?,
        other => {
            return Err(format!(
                "门店列表应为数组或含 stores 数组的对象，实际是 {}",
                kind_of(&other)
            ))
        }
    };
    items
        .into_iter()
        .map(|item| {
            serde_json::from_value::<Store>(item)
                .map_err(|error| format!("门店字段不符（{}）", error))
        })
        .collect()
}

/// 解析 `/stores/{id}` 原文：接受门店对象，也接受 `{"store": {...}}` 这类包一层。
pub fn parse_store(raw: &str) -> Result<Store, String> {
    let value: Value =
        serde_json::from_str(raw).map_err(|error| format!("解析失败（{}）", error))?;
    let store = match &value {
        Value::Object(object) => object
            .get("store")
            .or_else(|| object.get("data"))
            .filter(|inner| inner.is_object())
            .cloned()
            .unwrap_or(value),
        _ => value,
    };
    serde_json::from_value::<Store>(store).map_err(|error| format!("门店字段不符（{}）", error))
}

/// `JSON` 值的类别，只用于出错时的人话。
fn kind_of(value: &Value) -> &'static str {
    match value {
        Value::Null => "null",
        Value::Bool(_) => "布尔值",
        Value::Number(_) => "数字",
        Value::String(_) => "字符串",
        Value::Array(_) => "数组",
        Value::Object(_) => "对象",
    }
}

/// 列表：两列短表格（店名、营业时间），末尾带总数。
pub fn render_list(stores: &[Store]) -> String {
    if stores.is_empty() {
        return "还没有收录任何门店。\n".to_string();
    }
    let name_width = stores
        .iter()
        .map(|store| display_width(&store.name))
        .chain(std::iter::once(display_width(HEADER_NAME)))
        .max()
        .unwrap_or(0);
    let mut out = String::new();
    push_row(&mut out, HEADER_NAME, HEADER_HOURS, name_width);
    for store in stores {
        push_row(
            &mut out,
            &store.name,
            text_or_unknown(&store.hours),
            name_width,
        );
    }
    out.push_str(&format!("\n共 {} 家\n", stores.len()));
    out
}

/// 详情：标题、一行定位、逐项字段，空着的文本不印，布尔按三态印。
pub fn render_detail(store: &Store) -> String {
    let mut out = String::new();
    let name = store.name.trim();
    match store
        .branch
        .as_deref()
        .filter(|branch| !branch.trim().is_empty())
    {
        Some(branch) => out.push_str(&format!("{} · {}\n", name, branch.trim())),
        None => out.push_str(&format!("{}\n", name)),
    }
    let subtitle = [
        store.category.as_deref(),
        store.city.as_deref(),
        store.zone.as_deref(),
    ]
    .into_iter()
    .flatten()
    .filter(|part| !part.trim().is_empty())
    .collect::<Vec<_>>()
    .join(" · ");
    if !subtitle.is_empty() {
        out.push_str(&subtitle);
        out.push('\n');
    }
    out.push('\n');

    push_field(&mut out, "地址", store.address.as_deref());
    push_field(&mut out, "营业", store.hours.as_deref());
    push_field(&mut out, "电话", store.phone.as_deref());
    push_field(&mut out, "人均", store.price_range.as_deref());
    push_field(&mut out, "交通", store.transit.as_deref());
    push_field(&mut out, "停车", store.parking.as_deref());

    let seating = [
        store
            .seating_indoor
            .as_deref()
            .filter(|value| !value.trim().is_empty())
            .map(|value| format!("店内 {}", value)),
        store
            .seating_outdoor
            .as_deref()
            .filter(|value| !value.trim().is_empty())
            .map(|value| format!("户外 {}", value)),
    ]
    .into_iter()
    .flatten()
    .collect::<Vec<_>>()
    .join(" · ");
    push_field(&mut out, "座位", Some(seating.as_str()));
    push_field(&mut out, "容量", store.capacity_note.as_deref());

    push_field(&mut out, "适合", Some(store.best_for.join("、").as_str()));
    push_field(&mut out, "标签", Some(store.menu_tags.join("、").as_str()));
    push_field(&mut out, "停留", store.stay_policy.as_deref());

    let facilities = [
        format!("包间 {}", flag(store.private_room)),
        format!("预订 {}", booking(store.booking_required)),
        format!("押金 {}", flag(store.deposit)),
        format!("低消 {}", flag(store.min_spend)),
        format!("宠物 {}", flag(store.pet_allowed)),
        format!("电源 {}", flag(store.power_outlet)),
        format!("WiFi {}", flag(store.wifi)),
        format!("发票 {}", flag(store.invoice)),
        format!("吸烟 {}", smoking(store.smoking)),
    ]
    .join(" · ");
    push_field(&mut out, "设施", Some(facilities.as_str()));
    push_field(&mut out, "备注", store.notes.as_deref());
    out
}

/// 一个「标签  值」行；值为空就不印。
fn push_field(out: &mut String, label: &str, value: Option<&str>) {
    let Some(value) = value.map(str::trim).filter(|value| !value.is_empty()) else {
        return;
    };
    out.push_str(label);
    out.push_str("  ");
    out.push_str(value);
    out.push('\n');
}

/// 表格一行：左列按显示宽度补齐，右列贴后。
fn push_row(out: &mut String, left: &str, right: &str, left_width: usize) {
    out.push_str(left);
    let padding = left_width.saturating_sub(display_width(left)) + 2;
    out.push_str(&" ".repeat(padding));
    out.push_str(right);
    out.push('\n');
}

/// 文本字段：空着就当"待确认"，不硬编。
fn text_or_unknown(value: &Option<String>) -> &str {
    match value {
        Some(text) if !text.trim().is_empty() => text,
        _ => UNKNOWN,
    }
}

/// 三态布尔：有 / 无 / 待确认。
fn flag(value: Option<bool>) -> &'static str {
    match value {
        Some(true) => "有",
        Some(false) => "无",
        None => UNKNOWN,
    }
}

/// 预订：需预订 / 不用预订 / 待确认。
fn booking(value: Option<bool>) -> &'static str {
    match value {
        Some(true) => "需预订",
        Some(false) => "不用预订",
        None => UNKNOWN,
    }
}

/// 吸烟：允许 / 不允许 / 待确认。
fn smoking(value: Option<bool>) -> &'static str {
    match value {
        Some(true) => "允许",
        Some(false) => "不允许",
        None => UNKNOWN,
    }
}

/// 终端显示宽度：CJK 与全角按两格算，用来对齐涉中文的表格。
pub fn display_width(text: &str) -> usize {
    text.chars().map(|ch| if is_wide(ch) { 2 } else { 1 }).sum()
}

fn is_wide(ch: char) -> bool {
    matches!(
        ch,
        '\u{1100}'..='\u{115F}'
            | '\u{2E80}'..='\u{A4CF}'
            | '\u{AC00}'..='\u{D7A3}'
            | '\u{F900}'..='\u{FAFF}'
            | '\u{FE10}'..='\u{FE19}'
            | '\u{FE30}'..='\u{FE6F}'
            | '\u{FF00}'..='\u{FF60}'
            | '\u{FFE0}'..='\u{FFE6}'
            | '\u{1F300}'..='\u{1F64F}'
            | '\u{1F900}'..='\u{1F9FF}'
            | '\u{20000}'..='\u{2FFFD}'
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 固定的门店载荷：一家字段齐，一家只有最少字段。
    const STORES_JSON: &str = r#"[
  {
    "id": "sofa-coffee",
    "name": "SOFA COFFEE",
    "branch": "悦达889店",
    "city": "滁州",
    "category": "咖啡馆",
    "zone": "老城 · 南湖片区",
    "address": "琅琊区育新东路158号",
    "hours": "10:30–次日 01:00",
    "phone": "138 5500 5031",
    "bestFor": ["单人久坐", "轻办公"],
    "priceRange": "人均约 36 元",
    "menuTags": ["咖啡", "手作甜品"],
    "privateRoom": false,
    "wifi": true,
    "smoking": false
  },
  {
    "id": "jin-gallery",
    "name": "槿·画廊·咖啡",
    "city": "滁州",
    "category": "咖啡馆"
  }
]"#;

    fn stores() -> Vec<Store> {
        parse_stores(STORES_JSON).unwrap()
    }

    #[test]
    fn parses_plain_array() {
        let stores = stores();
        assert_eq!(stores.len(), 2);
        assert_eq!(stores[0].id, "sofa-coffee");
        assert_eq!(stores[1].hours, None);
        assert_eq!(stores[0].best_for, vec!["单人久坐", "轻办公"]);
    }

    #[test]
    fn parses_wrapped_array() {
        let raw = format!(r#"{{"stores": {}}}"#, STORES_JSON);
        let stores = parse_stores(&raw).unwrap();
        assert_eq!(stores.len(), 2);
    }

    #[test]
    fn rejects_non_list_body_with_reason() {
        let error = parse_stores(r#"{"message":"oops"}"#).unwrap_err();
        assert!(error.contains("stores 字段"), "{}", error);
    }

    #[test]
    fn parses_single_store_plain_and_wrapped() {
        let store =
            parse_store(r#"{"id":"sofa-coffee","name":"SOFA COFFEE","hours":"10:30–次日 01:00"}"#)
                .unwrap();
        assert_eq!(store.name, "SOFA COFFEE");

        let wrapped =
            parse_store(r#"{"store":{"id":"sofa-coffee","name":"SOFA COFFEE"}}"#).unwrap();
        assert_eq!(wrapped.id, "sofa-coffee");
    }

    #[test]
    fn rejects_store_without_name() {
        let error = parse_store(r#"{"id":"sofa-coffee"}"#).unwrap_err();
        assert!(error.contains("门店字段不符"), "{}", error);
    }

    #[test]
    fn list_table_has_header_names_and_hours() {
        let rendered = render_list(&stores());
        let lines: Vec<&str> = rendered.lines().collect();
        assert!(lines[0].starts_with(HEADER_NAME), "{}", lines[0]);
        assert!(lines[0].contains(HEADER_HOURS), "{}", lines[0]);
        assert!(lines[1].starts_with("SOFA COFFEE"), "{}", lines[1]);
        assert!(lines[1].ends_with("10:30–次日 01:00"), "{}", lines[1]);
        assert!(lines[2].starts_with("槿·画廊·咖啡"), "{}", lines[2]);
        assert!(lines[2].contains(UNKNOWN), "{}", lines[2]);
        assert!(rendered.ends_with("共 2 家\n"), "{}", rendered);
    }

    #[test]
    fn list_aligns_cjk_names_by_display_width() {
        // 「槿·画廊·咖啡」宽 12（中文 10 + 两个中点），右列从第 14 格起，与英文名对齐。
        let rendered = render_list(&stores());
        let column_of = |needle: &str| {
            rendered
                .lines()
                .find(|line| line.contains(needle))
                .map(|line| display_width(&line[..line.find(needle).unwrap()]))
                .unwrap()
        };
        assert_eq!(column_of("10:30"), 14);
        assert_eq!(column_of(UNKNOWN), 14);
    }

    #[test]
    fn empty_list_says_so() {
        assert_eq!(render_list(&[]), "还没有收录任何门店。\n");
    }

    #[test]
    fn detail_shows_title_and_known_fields() {
        let rendered = render_detail(&stores()[0]);
        let lines: Vec<&str> = rendered.lines().collect();
        assert_eq!(lines[0], "SOFA COFFEE · 悦达889店");
        assert_eq!(lines[1], "咖啡馆 · 滁州 · 老城 · 南湖片区");
        assert!(
            rendered.contains("地址  琅琊区育新东路158号"),
            "{}",
            rendered
        );
        assert!(rendered.contains("适合  单人久坐、轻办公"), "{}", rendered);
        assert!(rendered.contains("WiFi 有"), "{}", rendered);
        assert!(rendered.contains("包间 无"), "{}", rendered);
        assert!(rendered.contains("吸烟 不允许"), "{}", rendered);
        assert!(!rendered.contains("备注"), "空字段不该印");
    }

    #[test]
    fn detail_marks_unverified_as_unknown() {
        let rendered = render_detail(&stores()[1]);
        assert_eq!(rendered.lines().next().unwrap(), "槿·画廊·咖啡");
        assert!(rendered.contains("预订 待确认"), "{}", rendered);
        assert!(!rendered.contains("地址  "), "空着的地址不该印");
    }

    #[test]
    fn display_width_counts_cjk_double() {
        assert_eq!(display_width("SOFA COFFEE"), 11);
        assert_eq!(display_width("槿·画廊·咖啡"), 12);
        assert_eq!(display_width("店名"), 4);
    }
}
