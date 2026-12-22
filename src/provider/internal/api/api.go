// Package api 用标准库 http.ServeMux（Go 1.22+ 路径模式）拼出 provider 的全部路由：
// 门店只读、订单写入、聚合摘要、健康检查。
//
// 错误体统一是 {"error":"…"}；成功体都带一个具名字段（stores / order / orders / summary）
// 或就是裸值（健康检查、版本）。
package api

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"

	"github.com/quanttide/qtstore-provider/internal/order"
	"github.com/quanttide/qtstore-provider/internal/store"
	"github.com/quanttide/qtstore-provider/internal/version"
)

// maxBodyBytes 是下单请求体上限：一桌菜撑不到 1 MiB。
const maxBodyBytes = 1 << 20

// Server 持有只读门店目录与内存订单表。
type Server struct {
	stores *store.Catalog
	orders *order.Book
}

// New 组装一个 Server。
func New(stores *store.Catalog, orders *order.Book) *Server {
	return &Server{stores: stores, orders: orders}
}

// Handler 返回带全部路由的 http.Handler。
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.healthz)
	mux.HandleFunc("GET /version", s.version)
	mux.HandleFunc("GET /stores", s.listStores)
	mux.HandleFunc("GET /stores/{id}", s.getStore)
	mux.HandleFunc("POST /orders", s.createOrder)
	mux.HandleFunc("GET /orders", s.listOrders)
	mux.HandleFunc("GET /orders/summary", s.orderSummary)
	return mux
}

// GET /healthz → {"status":"ok","version":…}
func (s *Server) healthz(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"version": version.Version,
	})
}

// GET /version → {"version":…}
func (s *Server) version(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"version": version.Version})
}

// GET /stores → {"stores":[…]}，字段与 stores.json 原文一致。
func (s *Server) listStores(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"stores": s.stores.List()})
}

// GET /stores/{id} → 门店本身；不存在回 404。
func (s *Server) getStore(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	st, ok := s.stores.Get(id)
	if !ok {
		writeError(w, http.StatusNotFound, "store not found")
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// createOrderRequest 是 POST /orders 的请求体。
type createOrderRequest struct {
	StoreID string       `json:"storeId"`
	Items   []order.Item `json:"items"`
	DineIn  bool         `json:"dineIn"`
}

// POST /orders → 201 {"order":{…,"id":"ord-1","createdAt":"RFC3339"}}
func (s *Server) createOrder(w http.ResponseWriter, r *http.Request) {
	body := http.MaxBytesReader(w, r.Body, maxBodyBytes)
	defer body.Close()

	var req createOrderRequest
	dec := json.NewDecoder(body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid body")
		return
	}

	created, err := s.orders.Create(req.StoreID, req.Items, req.DineIn)
	if err != nil {
		switch {
		case errors.Is(err, order.ErrStoreRequired), errors.Is(err, order.ErrItemsRequired):
			writeError(w, http.StatusBadRequest, err.Error())
		case errors.Is(err, order.ErrInvalidItem):
			writeError(w, http.StatusBadRequest, err.Error())
		default:
			log.Printf("api: create order: %v", err)
			writeError(w, http.StatusInternalServerError, "order not saved")
		}
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"order": created})
}

// GET /orders?storeId=… → {"orders":[…]}；不带 storeId 给全量。
func (s *Server) listOrders(w http.ResponseWriter, r *http.Request) {
	storeID := r.URL.Query().Get("storeId")
	writeJSON(w, http.StatusOK, map[string]any{"orders": s.orders.List(storeID)})
}

// GET /orders/summary?storeId=… → 该店聚合；缺 storeId 回 400。
func (s *Server) orderSummary(w http.ResponseWriter, r *http.Request) {
	storeID := r.URL.Query().Get("storeId")
	if storeID == "" {
		writeError(w, http.StatusBadRequest, "storeId required")
		return
	}
	writeJSON(w, http.StatusOK, s.orders.Summary(storeID))
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("api: encode response: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}
