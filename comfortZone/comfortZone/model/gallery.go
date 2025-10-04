package model

import (
	"fmt"
	"io/ioutil"
	"sort"
	"strconv"
)

type TotPublicPhotoesInfo struct {
	Data []PublicPhotoInfo `json:"data"`
}

func GetPublicPhotoesInfo() TotPublicPhotoesInfo {
	publicPhotoesFiles := getPublicPhotoesFiles()
	fmt.Println("publicPhotoesFiles: ", publicPhotoesFiles)
	opt := TotPublicPhotoesInfo{}
	for _, file := range publicPhotoesFiles {
		opt.Data = append(opt.Data, readSource("static/PublicPhotoes/"+file))
	}
	return opt
}

type IntSlice []int

func (s IntSlice) Len() int {
	return len(s)
}
func (s IntSlice) Swap(i, j int) {
	s[i], s[j] = s[j], s[i]
}
func (s IntSlice) Less(i, j int) bool {
	return s[i] > s[j]
}

func getPublicPhotoesFiles() []string {
	files, _ := ioutil.ReadDir("static/PublicPhotoes")
	opt := make([]string, 0, len(files))
	tmp := make([]int, 0, len(files))
	fmt.Println("files: ", files)
	for _, file := range files {
		tint, _ := strconv.Atoi(file.Name())
		if tint == 0 {
			continue
		}
		tmp = append(tmp, tint)
	}
	sort.Sort(IntSlice(tmp))
	fmt.Println("tmp: ", tmp)
	for _, val := range tmp {
		opt = append(opt, strconv.Itoa(val))
	}
	fmt.Println("opt: ", opt)
	return opt
}
