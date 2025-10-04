package model

// 修改导入部分，添加对JPEG和GIF格式的支持
import (
	"fmt"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	"image/png"
	"os"
	"path/filepath"
)

func AddSource() int {
	tmp := GetCurSources()
	addCurSources()
	return tmp
}

// 修改TransferSource函数，添加缩略图生成功能
func TransferSource(sourceFile, destFile, realFile string) {
	file, err := os.Open(sourceFile)
	if err != nil {
		fmt.Println("无法打开源文件:", err)
		return
	}
	defer file.Close()

	img, _, err := image.Decode(file)
	if err != nil {
		fmt.Println("图片解码失败:", err)
		return
	}

	// 确保目标目录存在
	destDir := filepath.Dir(destFile)
	err = os.MkdirAll(destDir, 0755)
	if err != nil {
		fmt.Println("无法创建目标目录:", err)
		return
	}

	// 保存原图（PNG格式）
	savePNGImage(img, destFile)

	// 生成缩略图，尺寸为原图的1/4
	thumbnailDest := destFile + "_thumb"
	generateThumbnail(img, thumbnailDest)

	// 保存图片信息到Redis
	newSource(filepath.Base(destFile), realFile)
}

// 保存PNG格式图片
func savePNGImage(img image.Image, destFile string) {
	f, err := os.Create(destFile)
	if err != nil {
		fmt.Println("无法创建目标文件:", err)
		return
	}
	defer f.Close()

	// 使用PNG格式保存图片
	if err := png.Encode(f, img); err != nil {
		fmt.Println("PNG编码失败:", err)
		return
	}
}

// 生成缩略图
func generateThumbnail(img image.Image, destFile string) {
	// 获取原图尺寸
	bounds := img.Bounds()
	w := bounds.Dx()
	h := bounds.Dy()

	// 计算缩略图尺寸，最大边长为400px
	maxSide := 400
	if w > h {
		if w > maxSide {
			h = h * maxSide / w
			w = maxSide
		}
	} else {
		if h > maxSide {
			w = w * maxSide / h
			h = maxSide
		}
	}

	// 创建目标尺寸的新图像
	dst := image.NewRGBA(image.Rect(0, 0, w, h))

	// 简单的缩略图生成算法
	xRatio := float64(bounds.Dx()) / float64(w)
	yRatio := float64(bounds.Dy()) / float64(h)

	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			srcX := int(float64(x) * xRatio)
			srcY := int(float64(y) * yRatio)
			dst.Set(x, y, img.At(srcX+bounds.Min.X, srcY+bounds.Min.Y))
		}
	}

	// 保存缩略图
	savePNGImage(dst, destFile)
}

// 检查图片是否有透明通道（保留该函数，以备后续可能需要）
func hasTransparency(img image.Image) bool {
	bounds := img.Bounds()
	for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
		for x := bounds.Min.X; x < bounds.Max.X; x++ {
			_, _, _, a := img.At(x, y).RGBA()
			if a != 0xffff {
				return true
			}
		}
	}
	return false
}
