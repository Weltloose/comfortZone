package main

import (
	"fmt"
	"log"
	"os"

	"github.com/Weltloose/comfortZone/router"
)

func main() {
	log.SetOutput(os.Stdout)
	log.SetFlags(log.LstdFlags | log.Lshortfile)

	// 直接打印到标准输出
	fmt.Println("=== 应用启动 ===")
	log.Println("日志测试：应用启动")
	server := router.GetServer()
	server.Run()
}
