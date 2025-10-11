#!/bin/bash

# 安装依赖（如果需要）
# brew install imagemagick

PHOTO_DIR="/Users/bytedance/ai_coding/comfortZone/comfortZone/PublicPhotoes"

# 遍历所有图片文件夹
for dir in "$PHOTO_DIR"/*; do
	if [ -d "$dir" ]; then
		dir_name=$(basename "$dir")
		# 检查是否已经有缩略图
		if [ ! -f "$dir"/thumb_${dir_name} ]; then
			# 假设每个文件夹中只有一个图片文件
			for img in "$dir"/*; do
				if [ -f "$img" ]; then
					# 使用ImageMagick生成400px宽的缩略图
					convert "$img" -resize 400x -quality 80 "$dir"/thumb_${dir_name}
					echo "已为 $dir_name 生成缩略图"
					break
				fi
			done
		fi
	fi
done
