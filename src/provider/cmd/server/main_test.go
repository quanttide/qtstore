package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/quanttide/qtstore-provider/internal/api"
	"github.com/quanttide/qtstore-provider/internal/order"
	"github.com/quanttide/qtstore-provider/internal/store"
	"github.com/quanttide/qtstore-provider/internal/version"
)

// storesPath 指向站点那份真实门店数据：src/provider/cmd/server → src/site/data。
func storesPath() string {
	return filepath.Join("..", "..", "..", "site", "data", "stores.json")
}

// startProvider 用真 stores.json 起一个进程内服务，返回 base URL 与门店条数。
func startProvider(t *testing.T) (base string, stores int) {
	t.Helper()

	raw, err := os.ReadFile(storesPath())
	if err != nil {
		t.Fatalf("read %s: %v", storesPath(), err)
	}
	var fileStores []store.Store
	if err := json.Unmarshal(raw, &fileStores); err != nil {
		t.Fatalf("parse %s: %v", storesPath(), err)
	}
	cat, err := store.Load(raw, storesPath())
	if err != nil {
		t.Fatalf("load catalog: %v", err)
	}

	srv := httptest.NewServer(api.New(cat, order.NewBook()).Handler())
	t.Cleanup(srv.Close)
	return srv.URL, len(fileStores)
}

func get(t *testing.T, url string, out any) int {
	t.Helper()
	resp, err := http.Get(url)
	if err != nil {
		t.Fatalf("GET %s: %v", url, err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	if out != nil {
		if err := json.Unmarshal(raw, out); err != nil {
			t.Fatalf("decode %s: %v (%s)", url, err, raw)
		}
	}
	return resp.StatusCode
}

func postJSON(t *testing.T, url string, body any, out any) int {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshal body: %v", err)
	}
	resp, err := http.Post(url, "application/json", bytes.NewReader(raw))
	if err != nil {
		t.Fatalf("POST %s: %v", url, err)
	}
	defer resp.Body.Close()
	respRaw, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read body: %v", err)
	}
	if out != nil {
		if err := json.Unmarshal(respRaw, out); err != nil {
			t.Fatalf("decode %s: %v (%s)", url, err, respRaw)
		}
	}
	return resp.StatusCode
}

func TestEndToEnd(t *testing.T) {
	base, fileCount := startProvider(t)
	if fileCount == 0 {
		t.Fatal("stores.json is empty; nothing to serve")
	}

	t.Run("healthz", func(t *testing.T) {
		var got struct {
			Status  string `json:"status"`
			Version string `json:"version"`
		}
		if code := get(t, base+"/healthz", &got); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if got.Status != "ok" || got.Version != version.Version {
			t.Fatalf("healthz = %+v, want ok / %s", got, version.Version)
		}
	})

	t.Run("version", func(t *testing.T) {
		var got struct {
			Version string `json:"version"`
		}
		if code := get(t, base+"/version", &got); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if got.Version != version.Version {
			t.Fatalf("version = %q, want %q", got.Version, version.Version)
		}
	})

	t.Run("stores count matches file", func(t *testing.T) {
		var got struct {
			Stores []map[string]any `json:"stores"`
		}
		if code := get(t, base+"/stores", &got); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if len(got.Stores) != fileCount {
			t.Fatalf("/stores returned %d 家, file has %d", len(got.Stores), fileCount)
		}
		// 字段原样下发：原文的 id / name / address 都在。
		for _, s := range got.Stores {
			if s["id"] == "" || s["id"] == nil {
				t.Fatalf("store without id: %v", s)
			}
			if _, ok := s["name"]; !ok {
				t.Fatalf("store %v has no name field", s["id"])
			}
			if _, ok := s["address"]; !ok {
				t.Fatalf("store %v has no address field", s["id"])
			}
		}
	})

	t.Run("order then summary", func(t *testing.T) {
		var created struct {
			Order struct {
				ID        string `json:"id"`
				StoreID   string `json:"storeId"`
				DineIn    bool   `json:"dineIn"`
				CreatedAt string `json:"createdAt"`
				Items     []struct {
					Name  string  `json:"name"`
					Qty   int     `json:"qty"`
					Price float64 `json:"price"`
				} `json:"items"`
			} `json:"order"`
		}
		body := map[string]any{
			"storeId": "sofa-coffee",
			"items": []map[string]any{
				{"name": "咖啡", "qty": 2, "price": 12},
				{"name": "手作甜品", "qty": 1, "price": 25},
			},
			"dineIn": true,
		}
		if code := postJSON(t, base+"/orders", body, &created); code != http.StatusCreated {
			t.Fatalf("status = %d, want 201", code)
		}
		if created.Order.ID != "ord-1" {
			t.Fatalf("order id = %q, want ord-1", created.Order.ID)
		}
		if created.Order.StoreID != "sofa-coffee" || !created.Order.DineIn {
			t.Fatalf("order fields not echoed: %+v", created.Order)
		}
		if len(created.Order.Items) != 2 {
			t.Fatalf("items = %d, want 2", len(created.Order.Items))
		}
		createdAt, err := time.Parse(time.RFC3339, created.Order.CreatedAt)
		if err != nil {
			t.Fatalf("createdAt %q is not RFC3339: %v", created.Order.CreatedAt, err)
		}

		var listed struct {
			Orders []struct {
				ID string `json:"id"`
			} `json:"orders"`
		}
		if code := get(t, base+"/orders?storeId=sofa-coffee", &listed); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if len(listed.Orders) != 1 || listed.Orders[0].ID != "ord-1" {
			t.Fatalf("orders = %+v", listed.Orders)
		}

		var summary struct {
			StoreID     string `json:"storeId"`
			Count       int    `json:"count"`
			TopItem     string `json:"topItem"`
			BusiestHour string `json:"busiestHour"`
		}
		if code := get(t, base+"/orders/summary?storeId=sofa-coffee", &summary); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if summary.StoreID != "sofa-coffee" {
			t.Fatalf("summary storeId = %q", summary.StoreID)
		}
		if summary.Count != 3 { // 2 + 1
			t.Fatalf("summary count = %d, want 3", summary.Count)
		}
		if summary.TopItem != "咖啡" {
			t.Fatalf("summary topItem = %q, want 咖啡", summary.TopItem)
		}
		if want := fmt.Sprintf("%02d", createdAt.Hour()); summary.BusiestHour != want {
			t.Fatalf("summary busiestHour = %q, want %q", summary.BusiestHour, want)
		}
	})

	t.Run("store detail and 404", func(t *testing.T) {
		first := struct {
			Stores []struct {
				ID string `json:"id"`
			} `json:"stores"`
		}{}
		_ = get(t, base+"/stores", &first)
		if len(first.Stores) == 0 {
			t.Fatal("no stores to look up")
		}
		id := first.Stores[0].ID

		var detail struct {
			ID   string `json:"id"`
			Name string `json:"name"`
		}
		if code := get(t, base+"/stores/"+id, &detail); code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if detail.ID != id || detail.Name == "" {
			t.Fatalf("detail = %+v, want id %q with a name", detail, id)
		}

		var apiErr struct {
			Error string `json:"error"`
		}
		if code := get(t, base+"/stores/no-such-store", &apiErr); code != http.StatusNotFound {
			t.Fatalf("status = %d, want 404", code)
		}
		if apiErr.Error == "" {
			t.Fatal("404 body should carry an error message")
		}
	})

	t.Run("bad order bodies", func(t *testing.T) {
		var apiErr struct {
			Error string `json:"error"`
		}
		code := postJSON(t, base+"/orders", map[string]any{
			"items": []map[string]any{{"name": "咖啡", "qty": 1, "price": 12}},
		}, &apiErr)
		if code != http.StatusBadRequest || apiErr.Error == "" {
			t.Fatalf("missing storeId: status %d err %q", code, apiErr.Error)
		}

		code = postJSON(t, base+"/orders", map[string]any{
			"storeId": "sofa-coffee",
			"items":   []map[string]any{},
		}, &apiErr)
		if code != http.StatusBadRequest || apiErr.Error == "" {
			t.Fatalf("empty items: status %d err %q", code, apiErr.Error)
		}
	})

	t.Run("summary of store without orders", func(t *testing.T) {
		var summary struct {
			StoreID     string `json:"storeId"`
			Count       int    `json:"count"`
			TopItem     string `json:"topItem"`
			BusiestHour string `json:"busiestHour"`
		}
		code := get(t, base+"/orders/summary?storeId=no-orders-here", &summary)
		if code != http.StatusOK {
			t.Fatalf("status = %d", code)
		}
		if summary.Count != 0 || summary.TopItem != "" || summary.BusiestHour != "" {
			t.Fatalf("empty summary = %+v", summary)
		}
	})
}
