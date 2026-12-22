// Package order 是内存订单表：线程安全、进程内有效、重启即清空。
//
// 它只服务于教学与演示：不落盘、不对账、不接支付。真单据以门店自己的
// 收银系统为准，这里只是「这一趟点了什么」的聚合视图。
package order

import (
	"errors"
	"fmt"
	"sort"
	"sync"
	"time"
)

// Item 是订单里的一行：菜名、份数、单价（元）。
type Item struct {
	Name  string  `json:"name"`
	Qty   int     `json:"qty"`
	Price float64 `json:"price"`
}

// Order 是一条订单。ID 形如 ord-1，进程内单调递增。
type Order struct {
	ID        string    `json:"id"`
	StoreID   string    `json:"storeId"`
	Items     []Item    `json:"items"`
	DineIn    bool      `json:"dineIn"`
	CreatedAt time.Time `json:"createdAt"`
}

// Summary 是一家门店的聚合视图。没有订单时三个值全为空 / 0。
type Summary struct {
	StoreID     string `json:"storeId"`
	Count       int    `json:"count"`
	TopItem     string `json:"topItem"`
	BusiestHour string `json:"busiestHour"`
}

var (
	// ErrStoreRequired 表示下单缺 storeId。
	ErrStoreRequired = errors.New("storeId required")
	// ErrItemsRequired 表示 items 为空。
	ErrItemsRequired = errors.New("items required")
	// ErrInvalidItem 表示某一行没有菜名或份数不是正数。
	ErrInvalidItem = errors.New("each item needs a name and a positive qty")
)

// Book 是订单表本体。并发安全：读写都用同一把锁。
type Book struct {
	mu     sync.RWMutex
	seq    int
	orders []Order
	now    func() time.Time // 测试可替换的时钟
}

// NewBook 建一张空订单表。
func NewBook() *Book {
	return &Book{now: time.Now}
}

// Create 追加一条订单并返回它（含生成的 id 与 createdAt）。
// items 会深拷贝入表，调用方之后改自己的切片不影响已存订单。
func (b *Book) Create(storeID string, items []Item, dineIn bool) (Order, error) {
	if storeID == "" {
		return Order{}, ErrStoreRequired
	}
	if len(items) == 0 {
		return Order{}, ErrItemsRequired
	}
	copied := make([]Item, len(items))
	for i, it := range items {
		if it.Name == "" || it.Qty <= 0 {
			return Order{}, ErrInvalidItem
		}
		copied[i] = it
	}

	b.mu.Lock()
	defer b.mu.Unlock()
	b.seq++
	o := Order{
		ID:        fmt.Sprintf("ord-%d", b.seq),
		StoreID:   storeID,
		Items:     copied,
		DineIn:    dineIn,
		CreatedAt: b.now().Truncate(time.Second),
	}
	b.orders = append(b.orders, o)
	return cloneOrder(o), nil
}

// List 返回订单：storeID 为空时给全量，否则只给该门店。按创建顺序。
func (b *Book) List(storeID string) []Order {
	b.mu.RLock()
	deferred := make([]Order, 0, len(b.orders))
	for _, o := range b.orders {
		if storeID == "" || o.StoreID == storeID {
			deferred = append(deferred, cloneOrder(o))
		}
	}
	b.mu.RUnlock()
	return deferred
}

// Summary 聚合一家门店：共几份（qty 之和）、卖得最多的名、单量最多的整点（HH）。
// 并列时取字典序更小的菜名与更早的钟点，保证同样输入永远同样的输出。
func (b *Book) Summary(storeID string) Summary {
	b.mu.RLock()
	defer b.mu.RUnlock()

	s := Summary{StoreID: storeID}
	totals := map[string]int{}
	hourOrders := [24]int{}
	for _, o := range b.orders {
		if o.StoreID != storeID {
			continue
		}
		hourOrders[o.CreatedAt.Hour()]++
		for _, it := range o.Items {
			s.Count += it.Qty
			totals[it.Name] += it.Qty
		}
	}

	if len(totals) > 0 {
		names := make([]string, 0, len(totals))
		for name := range totals {
			names = append(names, name)
		}
		sort.Slice(names, func(i, j int) bool {
			if totals[names[i]] != totals[names[j]] {
				return totals[names[i]] > totals[names[j]]
			}
			return names[i] < names[j]
		})
		s.TopItem = names[0]
	}

	best := 0
	for h := 0; h < 24; h++ {
		if hourOrders[h] > best {
			best = hourOrders[h]
			s.BusiestHour = fmt.Sprintf("%02d", h)
		}
	}
	return s
}

func cloneOrder(o Order) Order {
	items := make([]Item, len(o.Items))
	copy(items, o.Items)
	o.Items = items
	return o
}
