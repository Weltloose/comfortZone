package model

type UserInfo struct {
	ID       int64  `gorm:"AUTO_INCREMENT;primary_key"`
	Username string `gorm:"type:varchar(100); not null; unique"`
	Passwd   string `gorm:"type:varchar(100); not null"`
}

type Comments struct {
	Com []Comment `json:"comments"`
}

type Comment struct {
	CreateTime string `json:"createTime"`
	Username   string `json:"username"`
	Content    string `json:"content"`
}

type PublicPhotoInfo struct {
    IdName       string `json:"idName"`
    ThumbnailUrl string `json:"thumbnailUrl"` // 添加缩略图URL字段
    RealName     string `json:"realName"`
    PostTime     string `json:"postTime"`
    Liked        int    `json:"liked"`
}
