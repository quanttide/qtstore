// Package store 把门店数据文件（src/site/data/stores.json）读进内存，对外只读。
//
// 事实源只有一个：src/site/data/stores.json。本包不做写入、不缓存到磁盘；
// 字段名与 JSON 标签和 schema.md 完全一致，可选字段缺省即省略（对应站点的「待确认」）。
// 布尔字段用 *bool：nil 表示未核实，true / false 表示已核实。
package store

import (
	"encoding/json"
	"fmt"
	"os"
)

// Store 是一家门店，字段顺序与 schema.md 的表格一致。
type Store struct {
	ID              string   `json:"id"`
	Name            string   `json:"name"`
	Branch          string   `json:"branch,omitempty"`
	City            string   `json:"city"`
	Category        string   `json:"category"`
	Zone            string   `json:"zone"`
	Address         string   `json:"address"`
	Hours           string   `json:"hours,omitempty"`
	Phone           string   `json:"phone,omitempty"`
	Parking         string   `json:"parking,omitempty"`
	Transit         string   `json:"transit,omitempty"`
	SeatingIndoor   string   `json:"seatingIndoor,omitempty"`
	SeatingOutdoor  string   `json:"seatingOutdoor,omitempty"`
	CapacityNote    string   `json:"capacityNote,omitempty"`
	PrivateRoom     *bool    `json:"privateRoom,omitempty"`
	BestFor         []string `json:"bestFor,omitempty"`
	PriceRange      string   `json:"priceRange,omitempty"`
	MenuTags        []string `json:"menuTags,omitempty"`
	StayPolicy      string   `json:"stayPolicy,omitempty"`
	Invoice         *bool    `json:"invoice,omitempty"`
	BookingRequired *bool    `json:"bookingRequired,omitempty"`
	Deposit         *bool    `json:"deposit,omitempty"`
	MinSpend        *bool    `json:"minSpend,omitempty"`
	PetAllowed      *bool    `json:"petAllowed,omitempty"`
	PowerOutlet     *bool    `json:"powerOutlet,omitempty"`
	WiFi            *bool    `json:"wifi,omitempty"`
	Smoking         *bool    `json:"smoking,omitempty"`
	Notes           string   `json:"notes,omitempty"`
}

// Catalog 是门店只读集合：启动时一次读入，之后不再回读文件。
type Catalog struct {
	stores []Store
	index  map[string]int
}

// New 读取一份门店数据文件。文件缺失、JSON 非法、id 缺失或重复都返回错误，
// 让服务在启动时就失败，而不是带着半份数据上线。
func New(path string) (*Catalog, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read stores file: %w", err)
	}
	return Load(raw, path)
}

// Load 从内存里的 JSON 字节建目录，便于测试与内嵌数据。
func Load(raw []byte, source string) (*Catalog, error) {
	var stores []Store
	if err := json.Unmarshal(raw, &stores); err != nil {
		return nil, fmt.Errorf("parse stores file %s: %w", source, err)
	}
	index := make(map[string]int, len(stores))
	for i, s := range stores {
		if s.ID == "" {
			return nil, fmt.Errorf("%s: store #%d has no id", source, i)
		}
		if _, dup := index[s.ID]; dup {
			return nil, fmt.Errorf("%s: duplicate store id %q", source, s.ID)
		}
		index[s.ID] = i
	}
	return &Catalog{stores: stores, index: index}, nil
}

// List 返回全部门店。调用方只读，不要改返回的元素。
func (c *Catalog) List() []Store {
	out := make([]Store, len(c.stores))
	copy(out, c.stores)
	return out
}

// Len 是门店条数。
func (c *Catalog) Len() int {
	return len(c.stores)
}

// Get 按 id 取一家门店，第二个返回值表示是否存在。
func (c *Catalog) Get(id string) (Store, bool) {
	i, ok := c.index[id]
	if !ok {
		return Store{}, false
	}
	return c.stores[i], true
}
