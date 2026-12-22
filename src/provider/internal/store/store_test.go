package store

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

const sample = `[
  {
    "id": "sofa-coffee",
    "name": "SOFA COFFEE",
    "branch": "悦达889店",
    "city": "滁州",
    "category": "咖啡馆",
    "zone": "老城 · 南湖片区",
    "address": "琅琊区育新东路158号",
    "hours": "10:30–次日 01:00",
    "menuTags": ["咖啡", "手作甜品"],
    "bestFor": ["单人久坐"],
    "privateRoom": false,
    "wifi": true
  },
  {
    "id": "jin-gallery",
    "name": "槿·画廊·咖啡",
    "city": "滁州",
    "category": "画廊咖啡",
    "zone": "南谯 · 同乐街道",
    "address": "南谯区同乐街道琴轩东路 S108 号",
    "notes": "周末沙龙需提前预约"
  }
]`

func TestLoadFromFile(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "stores.json")
	if err := os.WriteFile(path, []byte(sample), 0o644); err != nil {
		t.Fatalf("write fixture: %v", err)
	}

	cat, err := New(path)
	if err != nil {
		t.Fatalf("New: %v", err)
	}
	if got, want := cat.Len(), 2; got != want {
		t.Fatalf("Len = %d, want %d", got, want)
	}
	list := cat.List()
	if len(list) != 2 {
		t.Fatalf("List has %d stores, want 2", len(list))
	}
}

func TestLoadKeepsFieldNamesAndOmittedFields(t *testing.T) {
	cat, err := Load([]byte(sample), "inline")
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	sofa, ok := cat.Get("sofa-coffee")
	if !ok {
		t.Fatal("sofa-coffee not found")
	}
	if sofa.Name != "SOFA COFFEE" || sofa.Branch != "悦达889店" || sofa.Hours != "10:30–次日 01:00" {
		t.Fatalf("unexpected fields: %+v", sofa)
	}
	if sofa.WiFi == nil || !*sofa.WiFi {
		t.Fatalf("wifi should be present and true, got %v", sofa.WiFi)
	}
	if sofa.PrivateRoom == nil || *sofa.PrivateRoom {
		t.Fatalf("privateRoom should be present and false, got %v", sofa.PrivateRoom)
	}
	// 未核实的字段必须保持缺省（nil / 空），序列化后不出现。
	if sofa.Phone != "" || sofa.Parking != "" || sofa.PetAllowed != nil {
		t.Fatalf("unverified fields should stay empty, got phone=%q parking=%q pet=%v",
			sofa.Phone, sofa.Parking, sofa.PetAllowed)
	}

	raw, err := json.Marshal(sofa)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	var m map[string]any
	if err := json.Unmarshal(raw, &m); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if _, exists := m["phone"]; exists {
		t.Fatalf("empty optional field leaked into JSON: %s", raw)
	}
	if _, exists := m["hours"]; !exists {
		t.Fatalf("hours should be present: %s", raw)
	}

	jin, ok := cat.Get("jin-gallery")
	if !ok {
		t.Fatal("jin-gallery not found")
	}
	if jin.Branch != "" || jin.Hours != "" {
		t.Fatalf("jin-gallery has no branch/hours in fixture, got %q / %q", jin.Branch, jin.Hours)
	}
	if jin.Notes != "周末沙龙需提前预约" {
		t.Fatalf("notes = %q", jin.Notes)
	}
}

func TestGetMissing(t *testing.T) {
	cat, err := Load([]byte(sample), "inline")
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if st, ok := cat.Get("no-such-store"); ok || st.ID != "" {
		t.Fatalf("Get on unknown id = %+v, %v; want zero value, false", st, ok)
	}
}

func TestListReturnsCopy(t *testing.T) {
	cat, err := Load([]byte(sample), "inline")
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	list := cat.List()
	list[0].Name = "改了"
	if again, _ := cat.Get("sofa-coffee"); again.Name != "SOFA COFFEE" {
		t.Fatalf("Catalog state mutated through List(): %q", again.Name)
	}
}

func TestLoadRejectsBadInput(t *testing.T) {
	cases := map[string]string{
		"broken json":  `[{"id":`,
		"missing id":   `[{"name":"无 id"}]`,
		"duplicate id": `[{"id":"a","name":"A"},{"id":"a","name":"B"}]`,
	}
	for name, raw := range cases {
		t.Run(name, func(t *testing.T) {
			if _, err := Load([]byte(raw), "inline"); err == nil {
				t.Fatalf("Load(%s) should fail", name)
			}
		})
	}
}

func TestNewMissingFile(t *testing.T) {
	if _, err := New(filepath.Join(t.TempDir(), "nope.json")); err == nil {
		t.Fatal("New on missing file should fail")
	}
}
