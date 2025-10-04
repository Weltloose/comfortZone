function toogleBoard() {
    var savedComments = []
    var len = 0
    if (localStorage.getItem("savedComments") != null) {
        savedComments = JSON.parse(localStorage.savedComments)
        len = savedComments.length
    }
    gotoUrl = "/api/getComment?czcookie=" + localStorage.czcookie + "&saved=" + len;
    $.ajax({
        type: "GET",
        url: gotoUrl,
        data: "",
        dataType: "JSON",
        async: false,
        success: function (result) {
            var recievedComments = result["comments"];
            if (recievedComments != null) {
                savedComments = savedComments.concat(recievedComments);
                localStorage.savedLen = savedComments.length;
                localStorage.savedComments = JSON.stringify(savedComments);
            }
            // console.log(JSON.stringify(savedComments));
            $("#boardModal").text("");
            for (j = savedComments.length - 1; j >= 0; j--) {
                $("#boardModal").append(formatComment(savedComments[j]));
            }
            $("#exampleModalLong").modal();
        }
    })
}
function sendComment() {
    gotoUrl = "/api/comment?czcookie=" + localStorage.czcookie;
    $.ajax({
        type: "POST",
        url: gotoUrl,
        data: { textareaContents: $('#textareaContents').val() },//第一个textareaContents值文本框的Id，用jquery方式的AJAX提交，这个Id必须要
        dataType: "text",
        success: function (data) {
            $("#textareaContents").val("");
            toogleBoard();
        }
    });
}
function formatComment(obj) {
    return obj.createTime + "&nbsp;&nbsp;&nbsp;&nbsp" + obj.username + "</br>&nbsp;&nbsp;&nbsp;&nbsp" + obj.content + "</br>";
}

function uploadPublicPhotoes() {
    $("#addPublicPhotoesFileInput").click();
}

function uploadPrivatePhotoes() {
    $("#addPrivatePhotoesFileInput").click();
}

function uploadPublicVoice() {
    $("#addPublicVoiceFileInput").click();
}

function uploadPublicPhotosToBack(e) {
    var formData = new FormData();
    for (var i = 0; i < e.files.length; i++) {
        formData.append(i, e.files[i]);
    }
    gotoUrl = "/api/uploadPublicPhotoes?czcookie=" + localStorage.czcookie;
    $.ajax({
        type: "post",
        url: gotoUrl,
        processData: false,
        contentType: false,
        data: formData,
        dataType: "json",
        success: function (data) {
            if (data.resp == "success") {
                alert("all public images upload success");
                
                console.log('当前路径:', window.location.pathname);
                // 检查当前是否在gallery页面（更宽松的路径检查）
                if (window.location.pathname.indexOf('gallery') >= 0) {
                    console.log('检测到在gallery页面，准备刷新');
                    // 如果在gallery页面，刷新gallery内容
                    refreshGallery();
                }
            }
            else {
                alert("public images upload failured")
            }
        },
        error: function(xhr, status, error) {
            console.error('上传请求失败:', error);
            alert("public images upload failured");
        }
    });
}

// 新增刷新gallery函数
function refreshGallery() {
    console.log('开始刷新gallery内容');
    
    // 清空现有内容
    $("#galleryContent").empty();
    $("#galleryModalContent").empty();
    
    // 重新执行图片加载逻辑
    // 使用try-catch处理localStorage可能的异常
    let gotoUrl;
    try {
        gotoUrl = "/api/getPublicPhotoesInfo?czcookie=" + localStorage.czcookie;
    } catch (e) {
        console.error('无法获取cookie:', e);
        gotoUrl = "/api/getPublicPhotoesInfo";
    }
    
    $.ajax({
        type: "GET",
        url: gotoUrl,
        data: "",
        dataType: "JSON",
        async: true,
        success: function (result) {
            const photoesNum = result.data.length;
            // 清空并重新填充全局数组
            window.galleryPhotos = [];
            
            for (let i = 0; i < photoesNum; i++) {
                // 保存图片信息到全局数组
                window.galleryPhotos[i] = result.data[i];
                
                // 使用lazyload插件实现缩略图懒加载
                const placeholderImg = 'static/img/placeholder.png';
                
                // 添加缩略图
                $("#galleryContent").append(' <div class="col-lg-3 col-md-4 col-6">\n' +
                ' <div href="#lb-gallery3-t" data-slide-to="' + i + '" data-toggle="modal" class="d-block mb-4 h-100 gallery-item">\n' +
                ' <img class="img-fluid lazyload" data-original="' + result.data[i].thumbnailUrl + '"\n' +
                ' src="' + placeholderImg + '" alt="Gallery image " style="border: none !important; background: transparent !important; position: relative; z-index: 1;"\n' +
                ' onError="this.src=\'static/img/placeholder.png\'"><\/div>\n' +
                ' <\/div>');
                
                // 创建模态框结构
                if (i == 0) {
                    $("#galleryModalContent").append('<div class="carousel-item active text-center">' +
                    '<div class="loader"></div>' +
                    '<img data-src="' + result.data[i].idName + '" alt="" class="carouselImg" style="display:none">' +
                    '<\/div>');
                } else {
                    $("#galleryModalContent").append('<div class="carousel-item text-center">' +
                    '<div class="loader"></div>' +
                    '<img data-src="' + result.data[i].idName + '" alt="" class="carouselImg" style="display:none">' +
                    '<\/div>');
                }
            }
            
            // 添加CSS覆盖原来的hover效果，解决背景虚化问题
            // 先移除已有的样式，避免重复添加
            const existingStyles = document.querySelectorAll('style[data-gallery-fix]');
            existingStyles.forEach(style => style.remove());
            
            const style = document.createElement('style');
            style.setAttribute('data-gallery-fix', 'true');
            style.textContent = `
                .mbr-gallery .mbr-gallery-item > div:hover::before {
                    display: none;
                }
                .mbr-gallery .mbr-gallery-item > div {
                    background: transparent !important;
                }
                .mbr-gallery .mbr-gallery-item img {
                    opacity: 1 !important;
                }
            `;
            document.head.appendChild(style);
            
            // 使用暴露的全局函数进行初始化
            if (window.galleryInit && typeof window.galleryInit.initLazyLoad === 'function') {
                window.galleryInit.initLazyLoad();
            } else {
                // 如果没有全局函数，则直接使用插件
                $('.lazyload').lazyload({
                    threshold: 200,
                    effect: 'fadeIn',
                    appear: function() {
                        $(this).css('opacity', '1');
                    },
                    load: function() {
                        $(this).css('opacity', '1');
                    }
                });
                
                // 触发滚动事件以开始懒加载
                setTimeout(function() {
                    $(window).trigger('scroll');
                }, 100);
            }
            
            // 重新初始化滚动预加载
            if (window.galleryInit && typeof window.galleryInit.initScrollPreload === 'function') {
                window.galleryInit.initScrollPreload();
            }
            
            // 重新初始化模态框事件
            if (window.galleryInit && typeof window.galleryInit.initModalEvents === 'function') {
                window.galleryInit.initModalEvents();
            }
            
            console.log('gallery内容刷新完成');
        },
        error: function(xhr, status, error) {
            console.error('刷新图片失败:', error);
            $("#galleryContent").html('<div class="alert alert-danger text-center w-100">刷新图片失败，请稍后重试<\/div>');
        }
    });
}

function uploadPublicVoiceToBack(e) {
    var formData = new FormData();
    for (var i = 0; i < e.files.length; i++) {
        formData.append(i, e.files[i]);
    }
    gotoUrl = "/api/uploadPublicVoice?czcookie=" + localStorage.czcookie;
    $.ajax({
        type: "post",
        url: gotoUrl,
        processData: false,
        contentType: false,
        data: formData,
        dataType: "json",
        success: function (data) {
            if (data.resp == "success") {
                alert("all public voice upload success")
            }
            else {
                alert("public voice upload failured")
            }
        }
    });
}
function gallery() {
    gotoUrl = "/gallery?czcookie=" + localStorage.czcookie;
    window.location.href = gotoUrl;
}

function index() {
    gotoUrl = "/index?czcookie=" + localStorage.czcookie;
    window.location.href = gotoUrl;
}

function passwordp() {
    gotoUrl = "/password?czcookie=" + localStorage.czcookie;
    window.location.href = gotoUrl;
}