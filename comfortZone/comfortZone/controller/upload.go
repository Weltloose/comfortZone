package controller

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/Weltloose/comfortZone/model"
)

// 简化日志函数，使用最直接的方式输出到标准输出
func logInfo(message string) {
	timestamp := time.Now().Format("2006-01-02 15:04:05")
	// 直接使用fmt包输出，这是最可靠的方式让Docker捕获日志
	fmt.Printf("[业务日志] [%s] %s\n", timestamp, message)
}

func UploadPublicPhotoes(w http.ResponseWriter, r *http.Request) {
	logInfo("开始处理图片上传请求")
	respSuccess, _ := json.Marshal(struct {
		Resp string `json:"resp"`
	}{"success"})
	respFailed, _ := json.Marshal(struct {
		Resp string `json:"resp"`
	}{"failed"})

	// 检查认证状态
	if !checkAuthed(r) {
		logInfo("图片上传请求认证失败")
		w.Write(respFailed)
		return
	}

	// 解析表单
	err := r.ParseMultipartForm(1024)
	if err != nil {
		logInfo(fmt.Sprintf("解析表单失败: %v", err))
		w.Write(respFailed)
		return
	}

	logInfo(fmt.Sprintf("接收到的文件数量: %d", len(r.MultipartForm.File)))

	var tmpsSrc []string
	var realNames []string
	var destSrc []string

	for i := 0; i < len(r.MultipartForm.File); i++ {
		key := strconv.Itoa(i)
		fileHeader := r.MultipartForm.File[key][0]
		logInfo(fmt.Sprintf("处理文件 %d: %s", i, fileHeader.Filename))

		file, err := fileHeader.Open()
		if err != nil {
			logInfo(fmt.Sprintf("打开文件失败: %v", err))
			w.Write(respFailed)
			return
		}
		defer file.Close()

		data, err := ioutil.ReadAll(file)
		if err != nil {
			logInfo(fmt.Sprintf("读取文件内容失败: %v", err))
			w.Write(respFailed)
			return
		}

		filePath := getTmpPath(fileHeader.Filename)
		realName := fileHeader.Filename
		toPath := getPublicPhotoesPath(filePath[strings.LastIndex(filePath, "/")+1:])

		logInfo(fmt.Sprintf("临时文件路径: %s, 目标路径: %s", filePath, toPath))

		err = ioutil.WriteFile(filePath, data, 0644)
		if err != nil {
			logInfo(fmt.Sprintf("写入临时文件失败: %v", err))
			w.Write(respFailed)
			return
		}

		tmpsSrc = append(tmpsSrc, filePath)
		realNames = append(realNames, realName)
		destSrc = append(destSrc, toPath)
	}

	for i := 0; i < len(tmpsSrc); i++ {
		logInfo(fmt.Sprintf("开始处理文件转移: %s -> %s", tmpsSrc[i], destSrc[i]))
		model.TransferSource(tmpsSrc[i], destSrc[i], realNames[i])
	}

	logInfo("图片上传请求处理成功")
	w.Write(respSuccess)
}

func UploadPublicVoice(w http.ResponseWriter, r *http.Request) {
	respSuccess, _ := json.Marshal(struct {
		Resp string `json:"resp"`
	}{
		"success",
	})
	respFailed, _ := json.Marshal(struct {
		Resp string `json:"resp"`
	}{
		"failed",
	})
	if !checkAuthed(r) {
		fmt.Fprintln(w, respFailed)
		return
	}
	r.ParseMultipartForm(1024)
	fmt.Println(r.MultipartForm.File, len(r.MultipartForm.File))
	var tmpsSrc []string
	var realNames []string
	var destSrc []string
	for i := 0; i < len(r.MultipartForm.File); i++ {
		key := strconv.Itoa(i)
		fileHeader := r.MultipartForm.File[key][0]
		file, err := fileHeader.Open()
		if err != nil {
			fmt.Fprintln(w, respFailed)
			return
		}
		data, err := ioutil.ReadAll(file)
		if err != nil {
			fmt.Fprintln(w, respFailed)
			return
		}
		filePath := getTmpPath(fileHeader.Filename)
		realName := fileHeader.Filename
		toPath := getPublicVoicePath(filePath[strings.LastIndex(filePath, "/")+1:])
		err = ioutil.WriteFile(filePath, data, 0644)
		if err != nil {
			fmt.Fprintln(w, respFailed)
			return
		}
		tmpsSrc = append(tmpsSrc, filePath)
		realNames = append(realNames, realName)
		destSrc = append(destSrc, toPath)
	}
	for i := 0; i < len(tmpsSrc); i++ {
		model.TransferSource(tmpsSrc[i], destSrc[i], realNames[i])
	}

	fmt.Fprintln(w, string(respSuccess))
}

func getTmpPath(fileName string) string {
	i := model.AddSource()
	file := strconv.Itoa(i)
	return "static/tmp/" + file
}

func getPublicPhotoesPath(fileName string) string {
	return "static/PublicPhotoes/" + fileName
}

func getPublicVoicePath(fileName string) string {
	return "static/PublicVoice/" + fileName
}
