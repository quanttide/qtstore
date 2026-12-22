// qtstore-provider：量潮街遇门店仓的数据面。
//
// 两块：门店只读（读 src/site/data/stores.json，事实源就是站点那份文件），
// 订单只写内存（重启即清空，不落盘、不对账）。
//
// 只依赖 Go 标准库。
//
// 环境变量：
//
//	QTSTORE_PORT        监听端口，缺省 8080
//	QTSTORE_STORES_FILE 门店数据文件，缺省 ../site/data/stores.json（相对进程工作目录，
//	                    即 src/provider 下启动时指向 src/site/data/stores.json）
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/quanttide/qtstore-provider/internal/api"
	"github.com/quanttide/qtstore-provider/internal/order"
	"github.com/quanttide/qtstore-provider/internal/store"
	"github.com/quanttide/qtstore-provider/internal/version"
)

const (
	defaultPort       = "8080"
	defaultStoresFile = "../site/data/stores.json"
)

func main() {
	if err := run(); err != nil {
		log.Fatalf("qtstore-provider: %v", err)
	}
}

func run() error {
	storesFile := envOr("QTSTORE_STORES_FILE", defaultStoresFile)
	catalog, err := store.New(storesFile)
	if err != nil {
		return err
	}

	srv := &http.Server{
		Addr:              listenAddr(),
		Handler:           api.New(catalog, order.NewBook()).Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	errCh := make(chan error, 1)
	go func() {
		log.Printf("qtstore-provider %s listening on %s (stores: %s, %d 家店)",
			version.Version, srv.Addr, storesFile, catalog.Len())
		errCh <- srv.ListenAndServe()
	}()

	select {
	case err := <-errCh:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		log.Printf("qtstore-provider: shutting down")
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		return srv.Shutdown(shutdownCtx)
	}
}

// listenAddr 把 QTSTORE_PORT 拼成监听地址；值里已经带冒号就原样用。
func listenAddr() string {
	port := envOr("QTSTORE_PORT", defaultPort)
	if strings.Contains(port, ":") {
		return port
	}
	return ":" + port
}

func envOr(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
