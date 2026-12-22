package order

import (
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"
)

// fixedClock 让 CreatedAt 可预期。
func fixedClock(t time.Time) func() time.Time {
	return func() time.Time { return t }
}

func at(hour, minute int) time.Time {
	return time.Date(2026, 12, 22, hour, minute, 0, 0, time.Local)
}

func TestCreateAssignsIDAndCreatedAt(t *testing.T) {
	b := NewBook()
	b.now = fixedClock(at(18, 30))

	o, err := b.Create("sofa-coffee", []Item{{Name: "咖啡", Qty: 2, Price: 12}}, true)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if o.ID != "ord-1" {
		t.Fatalf("first id = %q, want ord-1", o.ID)
	}
	if o.StoreID != "sofa-coffee" || !o.DineIn {
		t.Fatalf("fields not carried: %+v", o)
	}
	if !o.CreatedAt.Equal(at(18, 30)) {
		t.Fatalf("createdAt = %v", o.CreatedAt)
	}

	o2, err := b.Create("jin-gallery", []Item{{Name: "气泡饮", Qty: 1, Price: 18}}, false)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	if o2.ID != "ord-2" {
		t.Fatalf("second id = %q, want ord-2", o2.ID)
	}
}

func TestCreateValidates(t *testing.T) {
	b := NewBook()
	cases := []struct {
		name    string
		storeID string
		items   []Item
		want    error
	}{
		{"no store", "", []Item{{Name: "咖啡", Qty: 1, Price: 1}}, ErrStoreRequired},
		{"no items", "s", nil, ErrItemsRequired},
		{"empty items", "s", []Item{}, ErrItemsRequired},
		{"no name", "s", []Item{{Name: "", Qty: 1, Price: 1}}, ErrInvalidItem},
		{"zero qty", "s", []Item{{Name: "咖啡", Qty: 0, Price: 1}}, ErrInvalidItem},
		{"negative qty", "s", []Item{{Name: "咖啡", Qty: -2, Price: 1}}, ErrInvalidItem},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if _, err := b.Create(c.storeID, c.items, false); !errors.Is(err, c.want) {
				t.Fatalf("err = %v, want %v", err, c.want)
			}
		})
	}
	if got := len(b.List("")); got != 0 {
		t.Fatalf("rejected creates should not be stored, got %d orders", got)
	}
}

func TestCreateCopiesItems(t *testing.T) {
	b := NewBook()
	items := []Item{{Name: "咖啡", Qty: 1, Price: 10}}
	o, err := b.Create("s", items, false)
	if err != nil {
		t.Fatalf("Create: %v", err)
	}
	items[0].Qty = 99
	if o.Items[0].Qty != 1 {
		t.Fatalf("stored order shares caller slice: qty = %d", o.Items[0].Qty)
	}
	stored := b.List("s")
	stored[0].Items[0].Name = "改了"
	if again := b.List("s"); again[0].Items[0].Name != "咖啡" {
		t.Fatalf("stored order mutated through List(): %q", again[0].Items[0].Name)
	}
}

func TestListFiltersByStore(t *testing.T) {
	b := NewBook()
	mustCreate(t, b, "sofa-coffee", Item{Name: "咖啡", Qty: 1, Price: 12})
	mustCreate(t, b, "jin-gallery", Item{Name: "气泡饮", Qty: 1, Price: 18})
	mustCreate(t, b, "sofa-coffee", Item{Name: "甜品", Qty: 1, Price: 22})

	if got := len(b.List("")); got != 3 {
		t.Fatalf("all orders = %d, want 3", got)
	}
	sofa := b.List("sofa-coffee")
	if len(sofa) != 2 {
		t.Fatalf("sofa orders = %d, want 2", len(sofa))
	}
	if sofa[0].ID >= sofa[1].ID {
		t.Fatalf("orders should be in creation order: %s then %s", sofa[0].ID, sofa[1].ID)
	}
	if got := len(b.List("no-such-store")); got != 0 {
		t.Fatalf("unknown store orders = %d, want 0", got)
	}
	if got := b.List("no-such-store"); got == nil {
		t.Fatal("List must return an empty slice, not nil (JSON would be null)")
	}
}

func TestSummaryEmpty(t *testing.T) {
	b := NewBook()
	s := b.Summary("sofa-coffee")
	if s.StoreID != "sofa-coffee" || s.Count != 0 || s.TopItem != "" || s.BusiestHour != "" {
		t.Fatalf("empty summary = %+v", s)
	}
}

func TestSummaryCountTopItemBusiestHour(t *testing.T) {
	b := NewBook()
	b.now = fixedClock(at(10, 5))
	mustCreate(t, b, "sofa-coffee",
		Item{Name: "咖啡", Qty: 2, Price: 12},
		Item{Name: "甜品", Qty: 1, Price: 25},
	)
	b.now = fixedClock(at(10, 40))
	mustCreate(t, b, "sofa-coffee", Item{Name: "咖啡", Qty: 1, Price: 12})
	// 另一家店的订单不该进这家店的聚合。
	b.now = fixedClock(at(19, 10))
	mustCreate(t, b, "jin-gallery", Item{Name: "气泡饮", Qty: 9, Price: 18})
	b.now = fixedClock(at(19, 20))
	mustCreate(t, b, "sofa-coffee", Item{Name: "甜品", Qty: 1, Price: 25})

	s := b.Summary("sofa-coffee")
	if s.Count != 5 { // 2+1+1+1
		t.Fatalf("count = %d, want 5", s.Count)
	}
	if s.TopItem != "咖啡" { // 3 份 vs 甜品 2 份
		t.Fatalf("topItem = %q, want 咖啡", s.TopItem)
	}
	if s.BusiestHour != "10" { // 10 点两单，19 点一单
		t.Fatalf("busiestHour = %q, want 10", s.BusiestHour)
	}
}

func TestSummaryTopItemTieBreaksByName(t *testing.T) {
	b := NewBook()
	mustCreate(t, b, "s", Item{Name: "Bread", Qty: 2, Price: 1})
	mustCreate(t, b, "s", Item{Name: "Apple", Qty: 2, Price: 1})
	if got := b.Summary("s").TopItem; got != "Apple" {
		t.Fatalf("tie should pick the smaller name, got %q", got)
	}
}

func TestSummaryBusiestHourTieBreaksByEarlyHour(t *testing.T) {
	b := NewBook()
	b.now = fixedClock(at(19, 0))
	mustCreate(t, b, "s", Item{Name: "咖啡", Qty: 1, Price: 1})
	b.now = fixedClock(at(9, 0))
	mustCreate(t, b, "s", Item{Name: "咖啡", Qty: 1, Price: 1})
	if got := b.Summary("s").BusiestHour; got != "09" {
		t.Fatalf("tie should pick the early hour, got %q", got)
	}
}

func TestConcurrentCreates(t *testing.T) {
	b := NewBook()
	const workers, each = 8, 25

	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func(w int) {
			defer wg.Done()
			for i := 0; i < each; i++ {
				if _, err := b.Create("s", []Item{{Name: "咖啡", Qty: 1, Price: 12}}, false); err != nil {
					t.Errorf("create: %v", err)
					return
				}
			}
		}(w)
	}
	wg.Wait()

	orders := b.List("s")
	if len(orders) != workers*each {
		t.Fatalf("orders = %d, want %d", len(orders), workers*each)
	}
	ids := map[string]bool{}
	for _, o := range orders {
		if ids[o.ID] {
			t.Fatalf("duplicate order id %q", o.ID)
		}
		ids[o.ID] = true
	}
	if s := b.Summary("s"); s.Count != workers*each {
		t.Fatalf("summary count = %d, want %d", s.Count, workers*each)
	}
}

func TestSummaryStoreIDSeparatesBooks(t *testing.T) {
	b := NewBook()
	mustCreate(t, b, "a", Item{Name: "咖啡", Qty: 3, Price: 1})
	mustCreate(t, b, "b", Item{Name: "茶", Qty: 2, Price: 1})
	sa, sb := b.Summary("a"), b.Summary("b")
	if sa.Count != 3 || sa.TopItem != "咖啡" {
		t.Fatalf("a = %+v", sa)
	}
	if sb.Count != 2 || sb.TopItem != "茶" {
		t.Fatalf("b = %+v", sb)
	}
}

func mustCreate(t *testing.T, b *Book, storeID string, items ...Item) Order {
	t.Helper()
	o, err := b.Create(storeID, items, false)
	if err != nil {
		t.Fatalf("Create(%s): %v", storeID, err)
	}
	return o
}

// 确认 ord-n 序号连续，供上层按 id 排序或展示用。
func TestOrderIDsAreSequential(t *testing.T) {
	b := NewBook()
	for i := 1; i <= 3; i++ {
		if got := mustCreate(t, b, "s", Item{Name: "咖啡", Qty: 1, Price: 1}).ID; got != fmt.Sprintf("ord-%d", i) {
			t.Fatalf("id #%d = %q", i, got)
		}
	}
}
